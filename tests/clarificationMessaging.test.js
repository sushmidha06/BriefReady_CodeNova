import { describe, it, expect, beforeEach } from 'vitest';
import http from 'http';
import { createPinia, setActivePinia } from 'pinia';
import { createApp } from '../server/index.js';
import { analyzeWithRules } from '../shared/analyzer.js';
import {
  extractReplyUpdates,
  generateClarificationMessage,
  groupClarificationQuestions
} from '../shared/clarificationMessaging.js';
import { useBriefStore } from '../src/stores/briefStore.js';

function requestJson(server, method, path, body) {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    const payload = body ? JSON.stringify(body) : '';
    const headers = { 'Content-Type': 'application/json' };
    if (payload) headers['Content-Length'] = Buffer.byteLength(payload);

    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: addr.port,
        path,
        method,
        headers
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

describe('Client Clarification Messaging Engine', () => {
  it('groups open missing and unclear questions into one polite message per channel', () => {
    const analysis = analyzeWithRules('Build a modern website quickly with user login.');
    const groups = groupClarificationQuestions(analysis);
    expect(groups.length).toBeGreaterThanOrEqual(2);

    const emailDraft = generateClarificationMessage({
      analysis,
      channel: 'email',
      tone: 'friendly',
      clientName: 'Alex'
    });
    expect(emailDraft.subject).toContain('Quick clarification');
    expect(emailDraft.message).toContain('Hi Alex');
    expect(emailDraft.openCount).toBeGreaterThan(0);

    const waDraft = generateClarificationMessage({
      analysis,
      channel: 'whatsapp',
      tone: 'concise',
      length: 'short',
      clientName: 'Alex'
    });
    expect(waDraft.message).toContain('*');
    expect(waDraft.includedQuestionIds.length).toBeLessThanOrEqual(emailDraft.includedQuestionIds.length);
  });

  it('extracts grounded answers and new deliverables from a reply while leaving unanswered/TBD items open', () => {
    const analysis = analyzeWithRules('Build a modern website quickly with user login.');
    const reply = [
      'Our budget is $4,500 USD and we need launch by June 15.',
      'Please build it using Next.js and add Stripe payment checkout.',
      'We are not sure about content yet and hosting is TBD.'
    ].join('\n');

    const extracted = extractReplyUpdates({ replyText: reply, analysis });
    expect(extracted.matchedAnswers.length).toBeGreaterThanOrEqual(2);
    expect(extracted.detectedDeadline).toMatch(/June 15/i);
    expect(extracted.newDeliverables.some((d) => /Stripe|Payment/i.test(d.title))).toBe(true);
    expect(extracted.stillUnansweredQuestions.length).toBeGreaterThanOrEqual(1);

    // Non-committal statements must NOT resolve anything
    const tbdOnly = extractReplyUpdates({
      replyText: 'Not sure about budget yet. Hosting is TBD.',
      analysis
    });
    expect(tbdOnly.matchedAnswers).toHaveLength(0);
  });

  it('applies extracted reply updates in briefStore and recalculates readiness score', () => {
    setActivePinia(createPinia());
    const store = useBriefStore();
    store.analysis = analyzeWithRules('Build a modern website quickly with user login.');
    const beforeScore = store.readinessScore;
    const beforeOpen = store.pendingQuestions.length;

    const extracted = extractReplyUpdates({
      replyText: 'Budget is $5,000 USD, launch by July 20, and please add Stripe checkout.',
      analysis: store.analysis
    });
    const res = store.applyClientReplyUpdates({
      matchedAnswers: extracted.matchedAnswers,
      newDeliverables: extracted.newDeliverables
    });

    expect(res.appliedCount).toBeGreaterThanOrEqual(2);
    expect(res.newScore).toBeGreaterThan(beforeScore);
    expect(store.pendingQuestions.length).toBeLessThan(beforeOpen);
    expect(store.analysis.brief.deliverables.some((d) => /Stripe|Payment/i.test(d.title))).toBe(true);
  });
});

describe('Clarification Dispatch API Safety & Confirmation', () => {
  it('enforces explicit confirmation and real connection before sending messages', async () => {
    const app = createApp();
    const server = await new Promise((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });

    try {
      const analysis = analyzeWithRules('Build a modern website quickly.');

      const draftRes = await requestJson(server, 'POST', '/api/integrations/clarification-draft', {
        analysis,
        channel: 'email',
        tone: 'formal',
        clientName: 'Priya'
      });
      expect(draftRes.status).toBe(200);
      expect(draftRes.body.message).toContain('Hello Priya');

      const replyRes = await requestJson(server, 'POST', '/api/integrations/clarification-reply', {
        analysis,
        replyText: 'Budget is $3,000 and deadline is August 10.'
      });
      expect(replyRes.status).toBe(200);
      expect(replyRes.body.matchedAnswers.length).toBeGreaterThanOrEqual(2);

      // Must reject send without explicit freelancer approval
      const unapproved = await requestJson(server, 'POST', '/api/integrations/send-message', {
        appId: 'gmail',
        approved: false,
        target: 'client@acme.com',
        subject: 'Clarification',
        message: 'Hello'
      });
      expect(unapproved.status).toBe(400);

      // Must refuse to pretend sending when Slack/Gmail/Discord is disconnected
      const disconnectedSend = await requestJson(server, 'POST', '/api/integrations/send-message', {
        appId: 'slack',
        approved: true,
        target: 'C12345',
        message: 'Quick question'
      });
      expect(disconnectedSend.status).toBe(400);
      expect(disconnectedSend.body.error).toMatch(/not connected/i);

      const channelsRes = await requestJson(server, 'GET', '/api/integrations/channels?appId=discord');
      expect(channelsRes.status).toBe(400);
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
