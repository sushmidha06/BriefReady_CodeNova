import crypto from 'crypto';
import {
  decryptTokenPayload,
  encryptTokenPayload,
  getOAuthTokensFromReq,
  getProviderConfigStatus,
  parseCookies
} from './oauthProviders.js';

const localUsersFallback = new Map();

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function hashPassword(password, saltHex = null) {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return { salt, hash: derived };
}

export function verifyPassword(password, saltHex, expectedHashHex) {
  if (!saltHex || !expectedHashHex) return false;
  const derived = crypto.scryptSync(String(password), saltHex, 64);
  const expected = Buffer.from(expectedHashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function appendCookieHeader(res, cookieString) {
  const existing = res.getHeader('Set-Cookie');
  if (!existing) {
    res.setHeader('Set-Cookie', [cookieString]);
  } else if (Array.isArray(existing)) {
    res.setHeader('Set-Cookie', [...existing, cookieString]);
  } else {
    res.setHeader('Set-Cookie', [existing, cookieString]);
  }
}

function buildCookie(name, value, maxAgeSec) {
  const secure = process.env.VERCEL ? '; Secure' : '';
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${secure}`;
}

function emailKey(email) {
  return crypto.createHash('sha256').update(normalizeEmail(email)).digest('hex').slice(0, 32);
}

async function kvGetUser(email) {
  const kvUrl = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const kvToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!kvUrl || !kvToken) return null;
  try {
    const resp = await fetch(`${kvUrl.replace(/\/$/, '')}/get/br:user:${emailKey(email)}`, {
      headers: { Authorization: `Bearer ${kvToken}` }
    });
    if (!resp.ok) return null;
    const data = await resp.json();
    return data?.result ? JSON.parse(data.result) : null;
  } catch {
    return null;
  }
}

async function kvSetUser(record) {
  const kvUrl = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const kvToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!kvUrl || !kvToken) return false;
  try {
    const resp = await fetch(`${kvUrl.replace(/\/$/, '')}/set/br:user:${emailKey(record.email)}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${kvToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(JSON.stringify(record))
    });
    return resp.ok;
  } catch {
    return false;
  }
}

function loadVault(req) {
  const cookies = parseCookies(req.headers?.cookie || '');
  const vault = decryptTokenPayload(cookies.br_users_vault);
  return vault && typeof vault === 'object' ? vault : {};
}

export function getSessionUser(req) {
  const cookies = parseCookies(req.headers?.cookie || '');
  const sess = decryptTokenPayload(cookies.br_session);
  if (!sess || !sess.email) return null;
  if (sess.exp && Date.now() > sess.exp) return null;
  return { id: sess.id, name: sess.name, email: sess.email };
}

export async function signInOrRegisterWithGoogleAccessToken(res, req, accessToken) {
  const tok = String(accessToken || '').trim();
  if (!tok) throw new Error('Google access token is required.');

  const r = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${tok}` }
  });
  if (!r.ok) {
    throw new Error(`Google rejected access token (${r.status}).`);
  }
  const profile = await r.json();
  const email = normalizeEmail(profile.email);
  if (!email) {
    throw new Error('Google account email missing from profile.');
  }

  const vault = loadVault(req);
  const existing = (await kvGetUser(email)) || vault[email] || localUsersFallback.get(email);
  const record = existing
    ? {
        ...existing,
        name: existing.name || profile.name || email.split('@')[0],
        authProvider: existing.authProvider || 'google'
      }
    : {
        id: `usr-${emailKey(email).slice(0, 12)}`,
        name: profile.name || email.split('@')[0],
        email,
        authProvider: 'google',
        createdAt: new Date().toISOString()
      };

  localUsersFallback.set(email, record);
  await kvSetUser(record);

  const nextVault = { ...vault, [email]: record };
  const maxAge = 30 * 24 * 3600;
  const sessionPayload = {
    id: record.id,
    name: record.name,
    email: record.email,
    exp: Date.now() + maxAge * 1000
  };

  appendCookieHeader(res, buildCookie('br_users_vault', encryptTokenPayload(nextVault), maxAge));
  appendCookieHeader(res, buildCookie('br_session', encryptTokenPayload(sessionPayload), maxAge));

  return { id: record.id, name: record.name, email: record.email };
}

export async function handleAuthRequest(req, res, action) {
  const { googleOAuthConfigured } = getProviderConfigStatus();

  if (req.method === 'GET' && action === 'me') {
    let user = getSessionUser(req);
    // Google connected for Gmail/Calendar but no app session yet -> sign in with that Google account
    if (!user) {
      const googleToken = getOAuthTokensFromReq(req)?.google?.access_token;
      if (googleToken) {
        user = await signInOrRegisterWithGoogleAccessToken(res, req, googleToken).catch((e) => {
          console.error('[auth/me] Google session restore failed:', e?.message);
          return null;
        });
      }
    }
    return res.status(200).json({
      authenticated: Boolean(user),
      user,
      googleOAuthConfigured
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = req.body || {};

  if (action === 'logout') {
    appendCookieHeader(res, buildCookie('br_session', '', 0));
    return res.status(200).json({ ok: true, authenticated: false, user: null });
  }

  if (action === 'signup') {
    const fullName = String(body.fullName || '').trim();
    const email = normalizeEmail(body.email);
    const password = String(body.password || '');
    const confirmPassword = String(body.confirmPassword ?? password);
    const agreedTerms = body.agreedTerms !== false;

    if (fullName.length < 2) {
      return res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match.' });
    }
    if (!agreedTerms) {
      return res.status(400).json({ error: 'Please agree to the Terms & Privacy Policy.' });
    }

    const vault = loadVault(req);
    const existing = (await kvGetUser(email)) || vault[email] || localUsersFallback.get(email);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists. Please Sign In.' });
    }

    const { salt, hash } = hashPassword(password);
    const record = {
      id: `usr-${emailKey(email).slice(0, 12)}`,
      name: fullName,
      email,
      salt,
      hash,
      createdAt: new Date().toISOString()
    };

    localUsersFallback.set(email, record);
    await kvSetUser(record);

    const nextVault = { ...vault, [email]: record };
    const maxAge = 30 * 24 * 3600;
    const sessionPayload = {
      id: record.id,
      name: record.name,
      email: record.email,
      exp: Date.now() + maxAge * 1000
    };

    appendCookieHeader(res, buildCookie('br_users_vault', encryptTokenPayload(nextVault), maxAge));
    appendCookieHeader(res, buildCookie('br_session', encryptTokenPayload(sessionPayload), 7 * 24 * 3600));

    return res.status(200).json({
      ok: true,
      authenticated: true,
      user: { id: record.id, name: record.name, email: record.email }
    });
  }

  if (action === 'login') {
    const email = normalizeEmail(body.email);
    const password = String(body.password || '');
    const rememberMe = Boolean(body.rememberMe);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const vault = loadVault(req);
    const record = (await kvGetUser(email)) || vault[email] || localUsersFallback.get(email);
    if (!record || !verifyPassword(password, record.salt, record.hash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const maxAge = rememberMe ? 30 * 24 * 3600 : 24 * 3600;
    const sessionPayload = {
      id: record.id,
      name: record.name,
      email: record.email,
      exp: Date.now() + maxAge * 1000
    };

    appendCookieHeader(res, buildCookie('br_session', encryptTokenPayload(sessionPayload), maxAge));
    return res.status(200).json({
      ok: true,
      authenticated: true,
      user: { id: record.id, name: record.name, email: record.email }
    });
  }

  if (action === 'reset') {
    const email = normalizeEmail(body.email);
    const newPassword = String(body.newPassword || '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || newPassword.length < 6) {
      return res.status(400).json({ error: 'Enter your registered email and a new password (min 6 characters).' });
    }

    const vault = loadVault(req);
    const existing = (await kvGetUser(email)) || vault[email] || localUsersFallback.get(email);
    if (!existing) {
      return res.status(404).json({ error: 'No account found for this email. Create an account first.' });
    }

    const { salt, hash } = hashPassword(newPassword);
    const updated = { ...existing, salt, hash };
    localUsersFallback.set(email, updated);
    await kvSetUser(updated);

    const nextVault = { ...vault, [email]: updated };
    appendCookieHeader(res, buildCookie('br_users_vault', encryptTokenPayload(nextVault), 30 * 24 * 3600));
    return res.status(200).json({ ok: true, message: 'Password updated. You can now Sign In.' });
  }

  if (action === 'google-token') {
    try {
      const user = await signInOrRegisterWithGoogleAccessToken(res, req, body.accessToken);
      return res.status(200).json({ ok: true, authenticated: true, user });
    } catch (e) {
      return res.status(401).json({ error: e.message });
    }
  }

  return res.status(400).json({ error: `Unknown auth action: ${action}` });
}
