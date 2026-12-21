import { describe, it, expect, afterEach, vi } from 'vitest';
import {
  assertSecurityConfig,
  beginOAuthState,
  consumeOAuthState,
  encryptTokenPayload,
  getGoogleAuthUrl
} from '../shared/oauthProviders.js';
import { enforceRateLimit } from '../server/rateLimit.js';
import emailHandler from '../api/email.js';
import healthHandler from '../api/health.js';
import toolsHandler from '../api/tools.js';

function mockRes() {
  const headers = {};
  const res = {
    statusCode: 200,
    body: null,
    setHeader: (k, v) => ((headers[k.toLowerCase()] = v), res),
    getHeader: (k) => headers[k.toLowerCase()],
    status: (c) => ((res.statusCode = c), res),
    json: (b) => ((res.body = b), res),
    send: (b) => ((res.body = b), res),
    end: () => res
  };
  return res;
}
const reqFrom = (ip, extra = {}) => ({ method: 'POST', headers: {}, socket: { remoteAddress: ip }, query: {}, body: {}, ...extra });
const cookieHeaderFrom = (res) =>
  [].concat(res.getHeader('set-cookie') || []).map((c) => c.split(';')[0]).join('; ');

afterEach(() => vi.unstubAllEnvs());

describe('encryption key requirement', () => {
  it('refuses to encrypt or start in production without TOKEN_ENCRYPTION_KEY', () => {
    vi.stubEnv('VERCEL', '1');
    vi.stubEnv('TOKEN_ENCRYPTION_KEY', '');
    expect(() => encryptTokenPayload({ a: 1 })).toThrow(/TOKEN_ENCRYPTION_KEY/);
    expect(() => assertSecurityConfig()).toThrow(/TOKEN_ENCRYPTION_KEY/);
  });

  it('works in production when a key is set', () => {
    vi.stubEnv('VERCEL', '1');
    vi.stubEnv('TOKEN_ENCRYPTION_KEY', 'a-long-random-test-secret');
    expect(() => assertSecurityConfig()).not.toThrow();
    expect(typeof encryptTokenPayload({ a: 1 })).toBe('string');
  });
});

describe('OAuth state (CSRF protection)', () => {
  it('puts state in the auth URL and accepts only the matching, provider-bound value', () => {
    vi.stubEnv('GOOGLE_CLIENT_ID', 'test-client');
    const res = mockRes();
    const state = beginOAuthState(res, 'google');
    expect(getGoogleAuthUrl('http://localhost:3001', state)).toContain(`state=${state}`);

    const cookie = cookieHeaderFrom(res);
    const ok = consumeOAuthState({ headers: { cookie } }, mockRes(), 'google', state);
    expect(ok).toBe(true);
    expect(consumeOAuthState({ headers: { cookie } }, mockRes(), 'google', 'forged-state')).toBe(false);
    expect(consumeOAuthState({ headers: { cookie } }, mockRes(), 'microsoft', state)).toBe(false);
    expect(consumeOAuthState({ headers: {} }, mockRes(), 'google', state)).toBe(false);
  });

  it('callback rejects a missing/forged state and unknown providers', async () => {
    const res = mockRes();
    await emailHandler(reqFrom('cb-1', { method: 'GET', query: { oauthProvider: 'google', oauthAction: 'callback', code: 'abc', state: 'forged' } }), res);
    expect(res.statusCode).toBe(400);

    const res2 = mockRes();
    await emailHandler(reqFrom('cb-2', { method: 'GET', query: { oauthProvider: '__proto__', oauthAction: 'disconnect' } }), res2);
    expect(res2.statusCode).toBe(400);
  });

  it('issues a state cookie when the auth URL is requested', async () => {
    vi.stubEnv('GOOGLE_CLIENT_ID', 'test-client');
    const res = mockRes();
    await emailHandler(reqFrom('url-1', { method: 'GET', query: { oauthProvider: 'google', oauthAction: 'url' } }), res);
    expect(res.statusCode).toBe(200);
    expect(res.body.url).toMatch(/[?&]state=/);
    expect(cookieHeaderFrom(res)).toContain('br_oauth_state=');
  });
});

describe('rate limiting', () => {
  it('counts each scope once per request and blocks past the limit', async () => {
    const opts = { scope: 'unit', maxRequests: 2, windowMs: 60_000 };
    const ip = `rl-${Math.random()}`;
    const req1 = reqFrom(ip);
    expect(await enforceRateLimit(req1, mockRes(), opts)).toBe(true);
    expect(await enforceRateLimit(req1, mockRes(), opts)).toBe(true); // same request: not double counted
    expect(await enforceRateLimit(reqFrom(ip), mockRes(), opts)).toBe(true);
    const blocked = mockRes();
    expect(await enforceRateLimit(reqFrom(ip), blocked, opts)).toBe(false);
    expect(blocked.statusCode).toBe(429);
  });

  it('throttles login attempts per IP (brute-force protection) on the auth endpoint', async () => {
    const ip = `auth-${Math.random()}`;
    let last;
    for (let i = 0; i < 11; i++) {
      last = mockRes();
      await healthHandler(reqFrom(ip, { query: { authAction: 'login' }, body: { email: 'x@example.com', password: 'wrong' } }), last);
    }
    expect(last.statusCode).toBe(429);
  });

  it('merged tools endpoint serves scope-change, readiness and dependencies, and rejects unknown tools', async () => {
    const call = async (tool, body) => {
      const res = mockRes();
      await toolsHandler(reqFrom(`tools-${Math.random()}`, { query: { tool }, body }), res);
      return res;
    };
    const scope = await call('scope-change', { originalRequest: 'Build a website with login.', updatedRequest: 'Build a website with login and Stripe payment.' });
    expect(scope.statusCode).toBe(200);
    expect(scope.body.items.some((i) => i.changeType === 'Added')).toBe(true);
    const ready = await call('readiness', { confirmedCount: 2, unclearItems: [], missingItems: [], conflictsCount: 0, warningsCount: 0 });
    expect(ready.body.status).toBe('Ready to Quote');
    const deps = await call('dependencies', { requestText: 'We will supply our logo before launch.' });
    expect(deps.body.dependencies.length).toBeGreaterThanOrEqual(1);
    expect((await call('nope', {})).statusCode).toBe(404);
    expect((await call('readiness', { confirmedCount: 'x' })).statusCode).toBe(400);
  });
});
