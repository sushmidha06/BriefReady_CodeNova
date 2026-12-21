import { describe, it, expect } from 'vitest';
import http from 'http';
import { createApp } from '../server/index.js';
import { hashPassword, verifyPassword } from '../shared/auth.js';

function requestHttp(server, method, path, body, cookieHeader = '') {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    const payload = body ? JSON.stringify(body) : '';
    const headers = { 'Content-Type': 'application/json' };
    if (payload) headers['Content-Length'] = Buffer.byteLength(payload);
    if (cookieHeader) headers.Cookie = cookieHeader;

    const req = http.request(
      { hostname: '127.0.0.1', port: addr.port, path, method, headers },
      (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: JSON.parse(data)
          });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

function mergeCookies(prevCookieStr, setCookieHeaders = []) {
  const jar = new Map();
  for (const part of String(prevCookieStr || '').split(';')) {
    const eq = part.indexOf('=');
    if (eq > 0) jar.set(part.slice(0, eq).trim(), part.slice(eq + 1).trim());
  }
  const list = Array.isArray(setCookieHeaders) ? setCookieHeaders : [setCookieHeaders];
  for (const raw of list) {
    if (!raw) continue;
    const first = raw.split(';')[0];
    const eq = first.indexOf('=');
    if (eq > 0) {
      const k = first.slice(0, eq).trim();
      const v = first.slice(eq + 1).trim();
      if (/Max-Age=0\b/i.test(raw) || v === '') jar.delete(k);
      else jar.set(k, v);
    }
  }
  return Array.from(jar.entries())
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
}

describe('BriefReady Scrypt Password Hashing & Authentication API', () => {
  it('hashes and verifies passwords with per-user salts safely', () => {
    const { salt, hash } = hashPassword('StrongPass!2026');
    expect(salt.length).toBeGreaterThan(10);
    expect(verifyPassword('StrongPass!2026', salt, hash)).toBe(true);
    expect(verifyPassword('WrongPass!2026', salt, hash)).toBe(false);
  });

  it('supports signup, session persistence, logout, wrong-password rejection, login, and password reset', async () => {
    const app = createApp();
    const server = await new Promise((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });

    try {
      let cookies = '';

      const meBefore = await requestHttp(server, 'GET', '/api/auth/me', null, cookies);
      expect(meBefore.status).toBe(200);
      expect(meBefore.body.authenticated).toBe(false);

      // Bad signup validation
      const badSignup = await requestHttp(server, 'POST', '/api/auth/signup', {
        fullName: 'Sush',
        email: 'sush@briefready.dev',
        password: '123',
        confirmPassword: '123',
        agreedTerms: true
      });
      expect(badSignup.status).toBe(400);

      // Valid signup
      const signup = await requestHttp(server, 'POST', '/api/auth/signup', {
        fullName: 'Sushmidha M',
        email: 'sush@briefready.dev',
        password: 'MySecretPassword99',
        confirmPassword: 'MySecretPassword99',
        agreedTerms: true
      });
      expect(signup.status).toBe(200);
      expect(signup.body.user.email).toBe('sush@briefready.dev');
      cookies = mergeCookies(cookies, signup.headers['set-cookie']);

      // Session restored via encrypted cookie
      const meAfter = await requestHttp(server, 'GET', '/api/auth/me', null, cookies);
      expect(meAfter.status).toBe(200);
      expect(meAfter.body.authenticated).toBe(true);
      expect(meAfter.body.user.name).toBe('Sushmidha M');

      // Logout clears session cookie while preserving encrypted vault
      const logoutRes = await requestHttp(server, 'POST', '/api/auth/logout', {}, cookies);
      expect(logoutRes.status).toBe(200);
      cookies = mergeCookies(cookies, logoutRes.headers['set-cookie']);

      const meOut = await requestHttp(server, 'GET', '/api/auth/me', null, cookies);
      expect(meOut.body.authenticated).toBe(false);

      // Wrong password rejected
      const badLogin = await requestHttp(
        server,
        'POST',
        '/api/auth/login',
        { email: 'sush@briefready.dev', password: 'WrongPassword' },
        cookies
      );
      expect(badLogin.status).toBe(401);

      // Valid login succeeds
      const goodLogin = await requestHttp(
        server,
        'POST',
        '/api/auth/login',
        { email: 'sush@briefready.dev', password: 'MySecretPassword99', rememberMe: true },
        cookies
      );
      expect(goodLogin.status).toBe(200);
      expect(goodLogin.body.authenticated).toBe(true);
      cookies = mergeCookies(cookies, goodLogin.headers['set-cookie']);

      // Password reset updates credentials
      const resetRes = await requestHttp(
        server,
        'POST',
        '/api/auth/reset',
        { email: 'sush@briefready.dev', newPassword: 'UpdatedPassword2027' },
        cookies
      );
      expect(resetRes.status).toBe(200);
      cookies = mergeCookies(cookies, resetRes.headers['set-cookie']);

      const loginNew = await requestHttp(
        server,
        'POST',
        '/api/auth/login',
        { email: 'sush@briefready.dev', password: 'UpdatedPassword2027' },
        cookies
      );
      expect(loginNew.status).toBe(200);

      // Verified Google Token login/registration against googleapis.com userinfo
      const origFetch = globalThis.fetch;
      globalThis.fetch = async (url) => {
        if (String(url).includes('googleapis.com/oauth2/v3/userinfo')) {
          return {
            ok: true,
            json: async () => ({ email: 'sarathy@gmail.com', name: 'Sarathy V' })
          };
        }
        return { ok: false, status: 401 };
      };
      try {
        const gRes = await requestHttp(
          server,
          'POST',
          '/api/auth/google-token',
          { accessToken: 'ya29.valid-test-token' },
          cookies
        );
        expect(gRes.status).toBe(200);
        expect(gRes.body.authenticated).toBe(true);
        expect(gRes.body.user.email).toBe('sarathy@gmail.com');

        globalThis.fetch = async () => ({ ok: false, status: 401 });
        const gBad = await requestHttp(
          server,
          'POST',
          '/api/auth/google-token',
          { accessToken: 'bad-token' },
          cookies
        );
        expect(gBad.status).toBe(401);
      } finally {
        globalThis.fetch = origFetch;
      }
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
