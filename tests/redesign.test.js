import { describe, it, expect, beforeEach } from 'vitest';
import http from 'http';
import { createPinia, setActivePinia } from 'pinia';
import { createApp } from '../server/index.js';
import {
  MULTIMODAL_LIMITS,
  parseEmlText,
  extractDocumentContent,
  transcribeAudioBuffer
} from '../shared/multimodal.js';
import { INTEGRATION_CATALOG } from '../shared/integrationsRegistry.js';
import { useWorkspaceStore } from '../src/stores/workspaceStore.js';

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

describe('Multimodal Extraction & Validation', () => {
  it('cleans .eml headers and strips HTML body tags', () => {
    const rawEml = [
      'From: Alice <alice@acme.io>',
      'Subject: Website redesign & Stripe billing',
      'MIME-Version: 1.0',
      '',
      '<div>Please build a <strong>booking portal</strong> by May 30.</div>'
    ].join('\n');

    const cleaned = parseEmlText(rawEml);
    expect(cleaned).toContain('From: Alice <alice@acme.io>');
    expect(cleaned).toContain('Subject: Website redesign & Stripe billing');
    expect(cleaned).toContain('Please build a booking portal by May 30.');
    expect(cleaned).not.toContain('<strong>');
  });

  it('extracts TXT and EML documents and enforces format and size limits', async () => {
    const txtBase64 = Buffer.from('Client needs OAuth login and invoice PDF export.', 'utf-8').toString('base64');
    const txtRes = await extractDocumentContent({
      filename: 'client-notes.txt',
      mimeType: 'text/plain',
      base64Content: txtBase64
    });
    expect(txtRes.format).toBe('txt');
    expect(txtRes.text).toContain('OAuth login');
    expect(txtRes.needsOcrFallback).toBe(false);

    const emlBase64 = Buffer.from('Subject: Scope\n\nAdd mobile dashboard.', 'utf-8').toString('base64');
    const emlRes = await extractDocumentContent({
      filename: 'thread.eml',
      base64Content: emlBase64
    });
    expect(emlRes.format).toBe('eml');
    expect(emlRes.text).toContain('Add mobile dashboard.');

    await expect(
      extractDocumentContent({
        filename: 'malware.exe',
        mimeType: 'application/octet-stream',
        base64Content: txtBase64
      })
    ).rejects.toThrow(/Unsupported document format/i);

    const oversized = Buffer.alloc(MULTIMODAL_LIMITS.maxDocBytes + 1024, 65).toString('base64');
    await expect(
      extractDocumentContent({
        filename: 'huge.txt',
        mimeType: 'text/plain',
        base64Content: oversized
      })
    ).rejects.toThrow(/exceeds 4\.5 MB limit/i);
  });

  it('refuses to fabricate audio transcription when speech-to-text keys are unconfigured', async () => {
    const origOpenAi = process.env.OPENAI_API_KEY;
    const origGroq = process.env.GROQ_API_KEY;
    delete process.env.OPENAI_API_KEY;
    delete process.env.GROQ_API_KEY;

    try {
      await expect(
        transcribeAudioBuffer({
          filename: 'voice-note.mp3',
          mimeType: 'audio/mpeg',
          base64Content: Buffer.from('fake-audio').toString('base64')
        })
      ).rejects.toMatchObject({
        statusCode: 503
      });
    } finally {
      if (origOpenAi !== undefined) process.env.OPENAI_API_KEY = origOpenAi;
      if (origGroq !== undefined) process.env.GROQ_API_KEY = origGroq;
    }
  });
});

describe('Integration Catalog & Workspace Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('exposes all 17 expected freelancer apps with honest disconnected defaults', () => {
    expect(INTEGRATION_CATALOG).toHaveLength(17);
    const ids = INTEGRATION_CATALOG.map((app) => app.id);
    for (const expected of [
      'gmail',
      'outlook',
      'google_calendar',
      'google_drive',
      'github',
      'slack',
      'discord',
      'notion',
      'trello',
      'microsoft_teams',
      'zoom',
      'dropbox',
      'figma',
      'jira',
      'asana',
      'linear',
      'clickup'
    ]) {
      expect(ids).toContain(expected);
    }
  });

  it('manages sidebar collapse, navigation module, briefs library, clients, and automations', () => {
    const ws = useWorkspaceStore();
    expect(ws.sidebarCollapsed).toBe(false);
    ws.toggleSidebar();
    expect(ws.sidebarCollapsed).toBe(true);

    ws.setModule('clients');
    expect(ws.activeModule).toBe('clients');

    const briefEntry = ws.saveBriefToLibrary({
      analysis: {
        brief: { projectTitle: 'Acme Portal', summary: 'Booking portal' },
        confirmed: [{ point: 'Login', quote: 'Need login' }]
      },
      requestText: 'Need login for Acme Portal',
      clientName: 'Acme Corp'
    });

    expect(briefEntry.title).toBe('Acme Portal');
    expect(ws.briefs.length).toBe(1);
    expect(ws.clients.some((c) => c.name === 'Acme Corp')).toBe(true);
    expect(ws.activityLog.length).toBeGreaterThanOrEqual(2);

    const firstAuto = ws.automations[0];
    const prevEnabled = firstAuto.enabled;
    ws.toggleAutomation(firstAuto.id);
    expect(firstAuto.enabled).toBe(!prevEnabled);
  });
});

describe('Redesign Express API Endpoints', () => {
  it('serves /api/multimodal, /api/integrations/catalog, /api/integrations/connect, and /api/compare', async () => {
    const origOpenAi = process.env.OPENAI_API_KEY;
    const origGroq = process.env.GROQ_API_KEY;
    delete process.env.OPENAI_API_KEY;
    delete process.env.GROQ_API_KEY;

    const app = createApp();
    const server = await new Promise((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });

    try {
      const multiMeta = await requestJson(server, 'GET', '/api/multimodal');
      expect(multiMeta.status).toBe(200);
      expect(multiMeta.body.limits.maxDocBytes).toBe(MULTIMODAL_LIMITS.maxDocBytes);

      const docOk = await requestJson(server, 'POST', '/api/multimodal', {
        mode: 'document',
        filename: 'brief.txt',
        mimeType: 'text/plain',
        base64Content: Buffer.from('Build a client portal with SSO.', 'utf-8').toString('base64')
      });
      expect(docOk.status).toBe(200);
      expect(docOk.body.text).toContain('Build a client portal with SSO.');

      const docBad = await requestJson(server, 'POST', '/api/multimodal', {
        mode: 'document',
        filename: 'archive.zip',
        mimeType: 'application/zip',
        base64Content: Buffer.from('PK').toString('base64')
      });
      expect(docBad.status).toBe(400);

      const audioUnconfigured = await requestJson(server, 'POST', '/api/multimodal', {
        mode: 'audio',
        filename: 'voice.mp3',
        mimeType: 'audio/mpeg',
        base64Content: Buffer.from('audio-bytes').toString('base64')
      });
      expect(audioUnconfigured.status).toBe(503);
      expect(audioUnconfigured.body.error).toMatch(/Speech-to-text service is not configured/i);

      const catalogRes = await requestJson(server, 'GET', '/api/integrations/catalog');
      expect(catalogRes.status).toBe(200);
      expect(catalogRes.body.apps).toHaveLength(17);
      expect(catalogRes.body.apps.every((a) => a.connected === false)).toBe(true);

      const invalidConnect = await requestJson(server, 'POST', '/api/integrations/connect', {
        appId: 'slack',
        token: 'xoxb-invalid-token'
      });
      expect(invalidConnect.status).toBe(401);

      const compareRes = await requestJson(server, 'POST', '/api/compare', {
        originalRequest: 'Build a landing page.',
        updatedRequest: 'Build a landing page and Stripe checkout.'
      });
      expect(compareRes.status).toBe(200);
      expect(compareRes.body.summary).toBeDefined();
    } finally {
      if (origOpenAi !== undefined) process.env.OPENAI_API_KEY = origOpenAi;
      if (origGroq !== undefined) process.env.GROQ_API_KEY = origGroq;
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
