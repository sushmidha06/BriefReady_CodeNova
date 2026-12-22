import crypto from 'crypto';

/**
 * Official OAuth 2.0 & API Connectors for:
 * - Google (Gmail API + Google Calendar API)
 * - Microsoft (Outlook Mail + Outlook Calendar via Microsoft Graph API)
 *
 * Uses AES-256-GCM encrypted HTTP-only cookies so tokens stay server-side
 * on both local Express and Vercel serverless without storing user secrets in plaintext.
 */

const GOOGLE_AUTH_SCOPES = ['openid', 'email', 'profile'].join(' ');

const GOOGLE_SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/calendar.readonly',
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile'
].join(' ');

export function hasGoogleScope(googleToken, keyword) {
  if (!googleToken?.access_token) return false;
  // Direct tokens pasted by users do not carry a `scope` string; keep those working.
  if (googleToken.scope === undefined) return true;
  return String(googleToken.scope).toLowerCase().includes(String(keyword).toLowerCase());
}

const MICROSOFT_SCOPES = [
  'offline_access',
  'User.Read',
  'Mail.Read',
  'Mail.Send',
  'Calendars.ReadWrite'
].join(' ');

export function isProductionEnv() {
  return Boolean(process.env.VERCEL) || process.env.NODE_ENV === 'production';
}

/**
 * Cookie encryption key. In production a real secret is REQUIRED; the built-in fallback key
 * is public (it is in the repo) and is only allowed for local development.
 */
function getKey() {
  const secret = process.env.TOKEN_ENCRYPTION_KEY;
  if (!secret) {
    if (isProductionEnv()) {
      throw new Error('TOKEN_ENCRYPTION_KEY must be set in production.');
    }
    return crypto.createHash('sha256').update('briefready-local-dev-key-32bytes!').digest();
  }
  return crypto.createHash('sha256').update(secret).digest();
}

export function assertSecurityConfig() {
  if (isProductionEnv() && !process.env.TOKEN_ENCRYPTION_KEY) {
    throw new Error('TOKEN_ENCRYPTION_KEY must be set in production.');
  }
}

export const OAUTH_PROVIDERS = ['google', 'microsoft'];

export function appendSetCookie(res, cookie) {
  const existing = res.getHeader('Set-Cookie');
  const list = !existing ? [] : Array.isArray(existing) ? existing : [existing];
  res.setHeader('Set-Cookie', [...list, cookie]);
}

function stateCookie(value, maxAgeSec) {
  const secure = isProductionEnv() ? '; Secure' : '';
  return `br_oauth_state=${encodeURIComponent(value)}; Path=/api/oauth; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${secure}`;
}

/** Create a random OAuth `state`, bound to the provider, and store it in a short-lived signed cookie. */
export function beginOAuthState(res, provider, returnOrigin = '') {
  const nonce = crypto.randomBytes(24).toString('base64url');
  const payload = encryptTokenPayload({
    n: nonce,
    p: provider,
    ro: sanitizeReturnOrigin(returnOrigin),
    exp: Date.now() + 10 * 60 * 1000
  });
  appendSetCookie(res, stateCookie(payload, 600));
  return nonce;
}

function sanitizeReturnOrigin(candidate) {
  if (!candidate) return '';
  try {
    const u = new URL(String(candidate));
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';
    if (u.hostname === 'localhost' || u.hostname === '127.0.0.1') {
      return u.origin;
    }
    return '';
  } catch {
    return '';
  }
}

/** Verify the `state` returned by the provider against the cookie (one-time use). */
export function consumeOAuthState(req, res, provider, returnedState) {
  const cookies = parseCookies(req.headers?.cookie || '');
  const saved = decryptTokenPayload(cookies.br_oauth_state);
  appendSetCookie(res, stateCookie('', 0));
  if (!saved || !returnedState) return false;
  if (saved.p !== provider || Date.now() > Number(saved.exp)) return false;
  const a = Buffer.from(String(saved.n));
  const b = Buffer.from(String(returnedState));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** Read the optional validated return origin from the OAuth state cookie before consuming it. */
export function peekOAuthReturnOrigin(req) {
  const cookies = parseCookies(req.headers?.cookie || '');
  const saved = decryptTokenPayload(cookies.br_oauth_state);
  return sanitizeReturnOrigin(saved?.ro || '');
}

export function encryptTokenPayload(obj) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getKey(), iv);
  const json = JSON.stringify(obj);
  const enc = Buffer.concat([cipher.update(json, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, enc]).toString('base64url');
}

export function decryptTokenPayload(tokenStr) {
  if (!tokenStr) return null;
  try {
    const raw = Buffer.from(tokenStr, 'base64url');
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const enc = raw.subarray(28);
    const decipher = crypto.createDecipheriv('aes-256-gcm', getKey(), iv);
    decipher.setAuthTag(tag);
    const dec = Buffer.concat([decipher.update(enc), decipher.final()]).toString('utf8');
    return JSON.parse(dec);
  } catch {
    return null;
  }
}

export function parseCookies(cookieHeader = '') {
  const out = {};
  for (const part of String(cookieHeader).split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

export function getOAuthTokensFromReq(req) {
  const cookies = parseCookies(req.headers?.cookie || '');
  const payload = decryptTokenPayload(cookies.br_oauth);
  return payload || {};
}

export function setOAuthCookie(res, tokens) {
  const val = encryptTokenPayload(tokens);
  const secure = process.env.VERCEL ? '; Secure' : '';
  appendSetCookie(
    res,
    `br_oauth=${encodeURIComponent(val)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${7 * 24 * 3600}${secure}`
  );
}

export function getProviderConfigStatus() {
  return {
    googleOAuthConfigured: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    microsoftOAuthConfigured: Boolean(process.env.MICROSOFT_CLIENT_ID && process.env.MICROSOFT_CLIENT_SECRET)
  };
}

export function getGoogleAuthUrl(origin, state, purpose = 'integrations') {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) return null;
  const redirectUri = `${origin}/api/oauth/google/callback`;
  const isAuthOnly = purpose === 'auth';
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: isAuthOnly ? GOOGLE_AUTH_SCOPES : GOOGLE_SCOPES,
    ...(isAuthOnly
      ? { prompt: 'select_account' }
      : { access_type: 'offline', prompt: 'consent' }),
    ...(state ? { state } : {})
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export async function exchangeGoogleCode(code, origin) {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID || '',
      client_secret: process.env.GOOGLE_CLIENT_SECRET || '',
      redirect_uri: `${origin}/api/oauth/google/callback`,
      grant_type: 'authorization_code'
    })
  });
  if (!res.ok) throw new Error('Google OAuth token exchange failed');
  return res.json();
}

export function getMicrosoftAuthUrl(origin, state) {
  const clientId = process.env.MICROSOFT_CLIENT_ID;
  if (!clientId) return null;
  const redirectUri = `${origin}/api/oauth/microsoft/callback`;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: MICROSOFT_SCOPES,
    response_mode: 'query',
    ...(state ? { state } : {})
  });
  return `https://login.microsoftonline.com/common/oauth2/v2.0/authorize?${params.toString()}`;
}

export async function exchangeMicrosoftCode(code, origin) {
  const res = await fetch('https://login.microsoftonline.com/common/oauth2/v2.0/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: process.env.MICROSOFT_CLIENT_ID || '',
      client_secret: process.env.MICROSOFT_CLIENT_SECRET || '',
      redirect_uri: `${origin}/api/oauth/microsoft/callback`,
      grant_type: 'authorization_code'
    })
  });
  if (!res.ok) throw new Error('Microsoft OAuth token exchange failed');
  return res.json();
}

// --- Gmail API ---
export async function fetchGmailMessages(accessToken, maxResults = 12) {
  const listRes = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${maxResults}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!listRes.ok) {
    let reason = '';
    try {
      const e = await listRes.json();
      reason = e?.error?.errors?.[0]?.reason || e?.error?.details?.[0]?.reason || e?.error?.status || '';
    } catch { /* ignore */ }
    throw new Error(`Gmail API error (${listRes.status}) ${reason}`.trim());
  }
  const listData = await listRes.json();
  const ids = (listData.messages || []).slice(0, maxResults);

  const messages = await Promise.all(
    ids.map(async ({ id }) => {
      const msgRes = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${id}?format=full`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (!msgRes.ok) return null;
      const d = await msgRes.json();
      const headers = Object.fromEntries((d.payload?.headers || []).map((h) => [h.name.toLowerCase(), h.value]));
      const bodyData =
        d.payload?.body?.data ||
        d.payload?.parts?.find((p) => p.mimeType === 'text/plain')?.body?.data ||
        '';
      const decodedBody = bodyData
        ? Buffer.from(bodyData.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf-8')
        : d.snippet || '';

      return {
        id: `gmail-${d.id}`,
        provider: 'gmail',
        folder: (d.labelIds || []).includes('SENT') ? 'sent' : 'inbox',
        important: (d.labelIds || []).includes('IMPORTANT') || (d.labelIds || []).includes('STARRED'),
        from: headers.from || 'Unknown Sender',
        to: headers.to || '',
        subject: headers.subject || '(No Subject)',
        date: headers.date || new Date().toISOString(),
        body: decodedBody.slice(0, 4000),
        snippet: d.snippet || ''
      };
    })
  );

  return messages.filter(Boolean);
}

export async function sendGmailMessage(accessToken, { to, subject, body }) {
  const rawMime = [`To: ${to}`, `Subject: ${subject}`, 'Content-Type: text/plain; charset=utf-8', '', body].join('\r\n');
  const raw = Buffer.from(rawMime, 'utf-8').toString('base64url');
  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ raw })
  });
  if (!res.ok) {
    let reason = '';
    try {
      const e = await res.json();
      reason = e?.error?.errors?.[0]?.reason || e?.error?.details?.[0]?.reason || e?.error?.status || e?.error?.message || '';
    } catch { /* ignore */ }
    throw new Error(`Gmail send failed (${res.status}) ${reason}`.trim());
  }
  return res.json();
}

// --- Microsoft Outlook Mail API ---
export async function fetchOutlookMessages(accessToken, top = 12) {
  const res = await fetch(
    `https://graph.microsoft.com/v1.0/me/messages?$top=${top}&$select=id,subject,from,toRecipients,receivedDateTime,bodyPreview,body,importance,isDraft`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!res.ok) throw new Error(`Microsoft Graph Mail error (${res.status})`);
  const data = await res.json();
  return (data.value || []).map((m) => ({
    id: `outlook-${m.id}`,
    provider: 'outlook',
    folder: 'inbox',
    important: m.importance === 'high',
    from: m.from?.emailAddress?.address || m.from?.emailAddress?.name || 'Unknown',
    to: (m.toRecipients || []).map((r) => r.emailAddress?.address).join(', '),
    subject: m.subject || '(No Subject)',
    date: m.receivedDateTime || new Date().toISOString(),
    body: (m.body?.content || m.bodyPreview || '').replace(/<[^>]+>/g, ' ').slice(0, 4000),
    snippet: m.bodyPreview || ''
  }));
}

export async function sendOutlookMessage(accessToken, { to, subject, body }) {
  const res = await fetch('https://graph.microsoft.com/v1.0/me/sendMail', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      message: {
        subject,
        body: { contentType: 'Text', content: body },
        toRecipients: [{ emailAddress: { address: to } }]
      }
    })
  });
  if (!res.ok) throw new Error(`Outlook send failed (${res.status})`);
  return { sent: true };
}

// --- Google Calendar API ---
export async function fetchGoogleCalendarEvents(accessToken) {
  const timeMin = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?singleEvents=true&orderBy=startTime&maxResults=25&timeMin=${encodeURIComponent(timeMin)}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!res.ok) throw new Error(`Google Calendar error (${res.status})`);
  const data = await res.json();
  return (data.items || []).map((ev) => ({
    id: `gcal-${ev.id}`,
    provider: 'google_calendar',
    title: ev.summary || '(Untitled Event)',
    start: ev.start?.dateTime || ev.start?.date,
    end: ev.end?.dateTime || ev.end?.date,
    description: ev.description || '',
    htmlLink: ev.htmlLink || ''
  }));
}

export async function createGoogleCalendarEvent(accessToken, { title, start, end, description = '', createMeet = false }) {
  const payload = {
    summary: title,
    description,
    start: { dateTime: new Date(start).toISOString() },
    end: { dateTime: new Date(end).toISOString() }
  };
  if (createMeet) {
    payload.conferenceData = {
      createRequest: {
        requestId: `br-meet-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        conferenceSolutionKey: { type: 'hangoutsMeet' }
      }
    };
  }
  const url = createMeet
    ? 'https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1'
    : 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error(`Google Calendar create failed (${res.status})`);
  return res.json();
}

// --- Outlook Calendar API ---
export async function fetchOutlookCalendarEvents(accessToken) {
  const res = await fetch(
    'https://graph.microsoft.com/v1.0/me/events?$top=25&$select=id,subject,start,end,bodyPreview,webLink',
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!res.ok) throw new Error(`Outlook Calendar error (${res.status})`);
  const data = await res.json();
  return (data.value || []).map((ev) => ({
    id: `ocal-${ev.id}`,
    provider: 'outlook_calendar',
    title: ev.subject || '(Untitled Event)',
    start: ev.start?.dateTime ? `${ev.start.dateTime}Z` : ev.start,
    end: ev.end?.dateTime ? `${ev.end.dateTime}Z` : ev.end,
    description: ev.bodyPreview || '',
    htmlLink: ev.webLink || ''
  }));
}

export async function createOutlookCalendarEvent(accessToken, { title, start, end, description = '' }) {
  const res = await fetch('https://graph.microsoft.com/v1.0/me/events', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      subject: title,
      body: { contentType: 'Text', content: description },
      start: { dateTime: new Date(start).toISOString().slice(0, 19), timeZone: 'UTC' },
      end: { dateTime: new Date(end).toISOString().slice(0, 19), timeZone: 'UTC' }
    })
  });
  if (!res.ok) throw new Error(`Outlook Calendar create failed (${res.status})`);
  return res.json();
}
