import { describe, it, expect } from 'vitest';
import http from 'http';
import { createApp } from '../server/index.js';
import { analyzeWithRules } from '../shared/analyzer.js';
import { analyzeEmailWithAgent, categorizeEmail, searchEmailsNaturalLanguage } from '../shared/emailAgent.js';
import { analyzeProjectHealth, createProjectFromBrief } from '../shared/projectAgent.js';
import { detectConflictsAndOverload, scheduleProjectTasks, suggestMeetingSlots } from '../shared/calendarAgent.js';
import { generateMeetingAgenda, summarizeMeetingNotes } from '../shared/meetingAgent.js';
import { chunkDocument, searchKnowledgeRAG } from '../shared/ragEngine.js';

function reqJson(server, method, path, body) {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    const payload = body ? JSON.stringify(body) : '';
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: addr.port,
        path,
        method,
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload)
        }
      },
      (res) => {
        let data = '';
        res.on('data', (c) => { data += c; });
        res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(data) }));
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

describe('Multi-Agent Productivity Platform Modules', () => {
  it('Email Agent extracts scope changes, suggested tasks, deadline risks, and reply draft', async () => {
    const email = {
      id: 'em-1',
      from: 'client@acme.com',
      subject: 'Update on website',
      body: 'Can you complete the website by Friday and add a payment page?'
    };
    const cat = categorizeEmail(email, [{ id: 'p1', name: 'Acme Website', client: 'Acme' }]);
    expect(cat.urgency).toBe('high');
    expect(cat.type).toBe('Scope Change');

    const intel = await analyzeEmailWithAgent(email, {
      project: { id: 'p1', name: 'Acme Website', originalRequestText: 'Build a website with login.' }
    });
    expect(intel.scopeChange.items.some((i) => i.changeType === 'Added')).toBe(true);
    expect(intel.suggestedTasks.length).toBeGreaterThanOrEqual(1);
    expect(intel.deadlineRisks.length).toBeGreaterThanOrEqual(1);
    expect(intel.awaitingApproval).toBe(true);
    expect(intel.draftReply).toContain('Hi client');

    const found = searchEmailsNaturalLanguage([email], 'payment friday');
    expect(found).toHaveLength(1);
  });

  it('Project Agent converts BriefReady analysis into project, tasks, subtasks, and health report', () => {
    const analysis = analyzeWithRules('Build a modern website quickly with login and payment.');
    const { project, tasks } = createProjectFromBrief({
      analysis,
      requestText: 'Build a modern website quickly with login and payment.',
      clientName: 'Acme Corp'
    });
    expect(tasks.length).toBeGreaterThanOrEqual(3);
    expect(tasks[0].subtasks.length).toBeGreaterThanOrEqual(2);

    tasks[0].status = 'Blocked';
    const health = analyzeProjectHealth(project, tasks);
    expect(health.blockedCount).toBe(1);
    expect(health.progressReport).toContain('# Progress Report');
    expect(health.nextActions.some((a) => a.includes('Unblock'))).toBe(true);
  });

  it('Calendar Agent detects conflicts, overloaded days, free slots, and schedules tasks', () => {
    const events = [
      { id: '1', title: 'Standup', start: '2027-01-05T10:00:00Z', end: '2027-01-05T11:00:00Z' },
      { id: '2', title: 'Design Review', start: '2027-01-05T10:30:00Z', end: '2027-01-05T15:30:00Z' }
    ];
    const check = detectConflictsAndOverload(events);
    expect(check.hasConflicts).toBe(true);
    expect(check.overloadedDays.length).toBe(1);

    const slots = suggestMeetingSlots(events, { durationMinutes: 30, daysAhead: 3 });
    expect(slots.length).toBeGreaterThan(0);

    const proposals = scheduleProjectTasks({
      project: { id: 'p1' },
      tasks: [{ id: 't1', projectId: 'p1', title: 'Build API', status: 'To Do', dueDate: '2027-01-10' }],
      existingEvents: events
    });
    expect(proposals[0].requiresConfirmation).toBe(true);
  });

  it('Meeting Assistant generates agendas and extracts decisions, tasks, and follow-up email', async () => {
    const agenda = generateMeetingAgenda({
      project: { name: 'Acme Portal', client: 'Acme' },
      tasks: [{ title: 'Setup Stripe', status: 'Blocked' }],
      unresolvedQuestions: ['Which hosting provider?']
    });
    expect(agenda.markdown).toContain('Setup Stripe');

    const mtg = await summarizeMeetingNotes({
      title: 'Kickoff',
      notesText: 'We agreed to use Stripe.\nAction: Build login flow by 2027-02-01.\nOpen question: Who supplies logo?'
    });
    expect(mtg.decisions.length).toBeGreaterThanOrEqual(1);
    expect(mtg.actionItems.length).toBeGreaterThanOrEqual(1);
    expect(mtg.unresolvedQuestions.length).toBeGreaterThanOrEqual(1);
    expect(mtg.followUpEmail).toContain('Subject:');
  });

  it('Document & Knowledge Agent chunks text and retrieves ranked RAG passages', async () => {
    const chunks = [
      ...chunkDocument({
        docId: 'd1',
        title: 'Payment Spec.txt',
        text: 'Stripe subscriptions must support monthly and annual billing with webhook signature verification.'
      }),
      ...chunkDocument({
        docId: 'd2',
        title: 'Design Notes.txt',
        text: 'Primary palette uses Midnight Black #030407 and Acid Lime #D4FF24.'
      })
    ];
    const res = await searchKnowledgeRAG(chunks, 'webhook verification Stripe billing');
    expect(res.results.length).toBeGreaterThanOrEqual(1);
    expect(res.results[0].title).toBe('Payment Spec.txt');
  });

  it('serves all new Express API endpoints (/api/email, /api/projects, /api/calendar, /api/meetings, /api/documents)', async () => {
    const app = createApp();
    const server = await new Promise((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });

    try {
      const emailStatus = await reqJson(server, 'GET', '/api/email?action=status');
      expect(emailStatus.status).toBe(200);

      const emailAnalyze = await reqJson(server, 'POST', '/api/email', {
        action: 'analyze',
        email: { from: 'c@a.com', subject: 'Change', body: 'Can you complete the website by Friday and add a payment page?' }
      });
      expect(emailAnalyze.status).toBe(200);
      expect(emailAnalyze.body.suggestedTasks.length).toBeGreaterThanOrEqual(1);

      const mtgRes = await reqJson(server, 'POST', '/api/meetings', {
        action: 'summarize',
        title: 'Sync',
        notesText: 'We agreed to deploy on Vercel. Action: Finalize UI by Friday.'
      });
      expect(mtgRes.status).toBe(200);
      expect(mtgRes.body.decisions.length).toBeGreaterThanOrEqual(1);

      const docUp = await reqJson(server, 'POST', '/api/documents', {
        action: 'upload',
        filename: 'brief.txt',
        rawText: 'The platform requires OAuth login and PostgreSQL backups.'
      });
      expect(docUp.status).toBe(201);

      const docSearch = await reqJson(server, 'POST', '/api/documents', {
        action: 'search',
        chunks: docUp.body.chunks,
        query: 'PostgreSQL backups'
      });
      expect(docSearch.status).toBe(200);
      expect(docSearch.body.results.length).toBe(1);

      const calConfirm = await reqJson(server, 'POST', '/api/calendar', {
        action: 'confirm-event',
        confirmed: true,
        event: { title: 'Demo Call', start: '2027-02-01T10:00:00Z' }
      });
      expect(calConfirm.status).toBe(201);
      expect(calConfirm.body.prefillUrl).toContain('calendar.google.com');
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
