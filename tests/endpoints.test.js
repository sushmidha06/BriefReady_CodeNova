import { describe, it, expect } from 'vitest';
import { createApp } from '../server/index.js';
import http from 'http';

function requestJson(server, method, path, body) {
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

describe('BriefReady REST API Endpoints', () => {
  it('serves /api/analyse, /api/scope-change, /api/readiness, and /api/dependencies', async () => {
    const app = createApp();
    const server = await new Promise((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });

    try {
      const analyseRes = await requestJson(server, 'POST', '/api/analyse', {
        requestText: 'Build a modern website quickly with login and payment.'
      });
      expect(analyseRes.status).toBe(200);
      expect(analyseRes.body.confirmed.length).toBeGreaterThanOrEqual(3);
      expect(analyseRes.body.quoteGuard.rejectedCount).toBe(0);

      // Honeypot check blocks bots
      const botRes = await requestJson(server, 'POST', '/api/analyse', {
        requestText: 'Build a website with login',
        honeypot: 'spam-bot'
      });
      expect(botRes.status).toBe(400);

      const scopeRes = await requestJson(server, 'POST', '/api/scope-change', {
        originalRequest: 'Build a website with login.',
        updatedRequest: 'Build a website with login and Stripe payment.'
      });
      expect(scopeRes.status).toBe(200);
      expect(scopeRes.body.items.some((i) => i.changeType === 'Added')).toBe(true);

      const compareRes = await requestJson(server, 'POST', '/api/compare', {
        originalRequest: 'Build a website with login.',
        updatedRequest: 'Build a website with login and booking calendar.'
      });
      expect(compareRes.status).toBe(200);
      expect(compareRes.body.changeRequestNote).toContain('Added:');

      const readinessRes = await requestJson(server, 'POST', '/api/readiness', {
        confirmedCount: 2,
        unclearItems: [],
        missingItems: [],
        conflictsCount: 0,
        warningsCount: 0
      });
      expect(readinessRes.status).toBe(200);
      expect(readinessRes.body.status).toBe('Ready to Quote');

      const depRes = await requestJson(server, 'POST', '/api/dependencies', {
        requestText: 'We will supply our logo and Stripe payment keys before launch.'
      });
      expect(depRes.status).toBe(200);
      expect(depRes.body.dependencies.length).toBeGreaterThanOrEqual(1);

      const chatAnalyseRes = await requestJson(server, 'POST', '/api/chat', {
        message: 'Analyse: Build a modern website quickly with login and payment.'
      });
      expect(chatAnalyseRes.status).toBe(200);
      expect(chatAnalyseRes.body.intent).toBe('analyse_request');
      expect(chatAnalyseRes.body.analysis.confirmed.length).toBeGreaterThanOrEqual(3);

      const chatEmailRes = await requestJson(server, 'POST', '/api/chat', {
        message: 'Draft client reply email',
        currentRequestText: 'Build a modern website quickly with login and payment.'
      });
      expect(chatEmailRes.status).toBe(200);
      expect(chatEmailRes.body.intent).toBe('draft_email');
      expect(chatEmailRes.body.draftText).toContain('Subject:');
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
