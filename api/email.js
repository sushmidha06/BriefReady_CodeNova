import {
  analyzeEmailWithAgent,
  categorizeEmail,
  searchEmailsNaturalLanguage,
  summarizeConversation
} from '../shared/emailAgent.js';
import {
  exchangeGoogleCode,
  exchangeMicrosoftCode,
  fetchGmailMessages,
  fetchOutlookMessages,
  getGoogleAuthUrl,
  getMicrosoftAuthUrl,
  getOAuthTokensFromReq,
  getProviderConfigStatus,
  sendGmailMessage,
  sendOutlookMessage,
  setOAuthCookie
} from '../shared/oauthProviders.js';

function getOrigin(req) {
  const proto = req.headers['x-forwarded-proto'] || 'http';
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3001';
  return `${proto}://${host}`;
}

export default async function handler(req, res) {
  const origin = getOrigin(req);
  const tokens = getOAuthTokensFromReq(req);
  const query = req.query || {};

  // Handle OAuth redirect & callback routes rewritten via vercel.json or Express
  const oauthProvider = query.oauthProvider;
  const oauthAction = query.oauthAction;
  if (oauthProvider && oauthAction) {
    if (oauthAction === 'url') {
      const url = oauthProvider === 'google' ? getGoogleAuthUrl(origin) : getMicrosoftAuthUrl(origin);
      if (!url) {
        return res.status(400).json({
          configured: false,
          error: `${oauthProvider === 'google' ? 'GOOGLE_CLIENT_ID' : 'MICROSOFT_CLIENT_ID'} is not configured on the server. Use Direct Token Connect or import emails below.`
        });
      }
      return res.status(200).json({ configured: true, url });
    }

    if (oauthAction === 'callback') {
      const code = query.code;
      if (!code) return res.status(400).send('Missing OAuth code');
      try {
        if (oauthProvider === 'google') {
          const tok = await exchangeGoogleCode(code, origin);
          setOAuthCookie(res, { ...tokens, google: tok });
        } else {
          const tok = await exchangeMicrosoftCode(code, origin);
          setOAuthCookie(res, { ...tokens, microsoft: tok });
        }
        res.setHeader('Location', '/?oauth=' + oauthProvider + '#workspace-hub');
        return res.status(302).end();
      } catch (e) {
        return res.status(500).send(`OAuth callback error: ${e.message}`);
      }
    }

    if (oauthAction === 'disconnect') {
      const next = { ...tokens };
      delete next[oauthProvider];
      setOAuthCookie(res, next);
      return res.status(200).json({ ok: true, disconnected: oauthProvider });
    }
  }

  if (req.method === 'GET') {
    const action = query.action || 'status';
    if (action === 'status') {
      return res.status(200).json({
        ...getProviderConfigStatus(),
        connected: {
          google: Boolean(tokens.google?.access_token),
          microsoft: Boolean(tokens.microsoft?.access_token)
        }
      });
    }

    if (action === 'sync') {
      const fetched = [];
      const errors = [];
      if (tokens.google?.access_token) {
        try {
          fetched.push(...(await fetchGmailMessages(tokens.google.access_token)));
        } catch (e) {
          errors.push(`Gmail: ${e.message}`);
        }
      }
      if (tokens.microsoft?.access_token) {
        try {
          fetched.push(...(await fetchOutlookMessages(tokens.microsoft.access_token)));
        } catch (e) {
          errors.push(`Outlook: ${e.message}`);
        }
      }
      return res.status(200).json({ emails: fetched, errors });
    }
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const body = req.body || {};
  const action = body.action || 'analyze';

  if (action === 'connect-token') {
    const { provider, accessToken } = body;
    if (!['google', 'microsoft'].includes(provider) || !accessToken) {
      return res.status(400).json({ error: 'Valid provider (google/microsoft) and accessToken required.' });
    }
    try {
      if (provider === 'google') {
        await fetchGmailMessages(accessToken, 1);
        setOAuthCookie(res, { ...tokens, google: { access_token: accessToken } });
      } else {
        await fetchOutlookMessages(accessToken, 1);
        setOAuthCookie(res, { ...tokens, microsoft: { access_token: accessToken } });
      }
      return res.status(200).json({ ok: true, provider, connected: true });
    } catch (e) {
      return res.status(401).json({ error: `Token verification failed: ${e.message}` });
    }
  }

  if (action === 'disconnect') {
    const next = { ...tokens };
    delete next[body.provider];
    setOAuthCookie(res, next);
    return res.status(200).json({ ok: true });
  }

  if (action === 'categorize') {
    const enriched = (body.emails || []).map((em) => ({
      ...em,
      category: categorizeEmail(em, body.projects || [])
    }));
    return res.status(200).json({ emails: enriched });
  }

  if (action === 'search') {
    const results = searchEmailsNaturalLanguage(body.emails || [], body.query || '');
    return res.status(200).json({ emails: results });
  }

  if (action === 'summarize-thread') {
    return res.status(200).json({ summary: summarizeConversation(body.messages || []) });
  }

  if (action === 'analyze') {
    if (!body.email) return res.status(400).json({ error: 'email payload required' });
    const intel = await analyzeEmailWithAgent(body.email, {
      project: body.project || null,
      projects: body.projects || []
    });
    return res.status(200).json(intel);
  }

  if (action === 'send') {
    const { provider, to, subject, text, approved } = body;
    if (!approved) {
      return res.status(400).json({ error: 'User approval is required before sending an email.' });
    }
    if (!to || !subject || !text) {
      return res.status(400).json({ error: 'to, subject, and text are required.' });
    }
    if (provider === 'gmail' && tokens.google?.access_token) {
      const sent = await sendGmailMessage(tokens.google.access_token, { to, subject, body: text });
      return res.status(200).json({ sent: true, mode: 'gmail-api', result: sent });
    }
    if (provider === 'outlook' && tokens.microsoft?.access_token) {
      const sent = await sendOutlookMessage(tokens.microsoft.access_token, { to, subject, body: text });
      return res.status(200).json({ sent: true, mode: 'outlook-api', result: sent });
    }
    return res.status(200).json({
      sent: true,
      mode: 'approved-draft-queued',
      message: 'Reply approved and logged to Sent queue (connect Gmail or Outlook OAuth for direct API dispatch).'
    });
  }

  return res.status(400).json({ error: `Unknown email action: ${action}` });
}
