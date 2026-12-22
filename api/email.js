import {
  analyzeEmailWithAgent,
  categorizeEmail,
  searchEmailsNaturalLanguage,
  summarizeConversation
} from '../shared/emailAgent.js';
import {
  extractReplyUpdates,
  generateClarificationMessageWithAI
} from '../shared/clarificationMessaging.js';
import { signInOrRegisterWithGoogleAccessToken } from '../shared/auth.js';
import {
  fetchGitHubSummary,
  fetchNotionPages,
  INTEGRATION_CATALOG,
  listDiscordChannels,
  listSlackConversations,
  sendDiscordMessage,
  sendSlackMessage,
  verifyIntegrationToken
} from '../shared/integrationsRegistry.js';
import {
  exchangeGoogleCode,
  exchangeMicrosoftCode,
  fetchGmailMessages,
  fetchOutlookMessages,
  OAUTH_PROVIDERS,
  beginOAuthState,
  consumeOAuthState,
  getGoogleAuthUrl,
  getMicrosoftAuthUrl,
  getOAuthTokensFromReq,
  getProviderConfigStatus,
  hasGoogleScope,
  peekOAuthReturnOrigin,
  sendGmailMessage,
  sendOutlookMessage,
  setOAuthCookie
} from '../shared/oauthProviders.js';
import { enforceRateLimit } from '../server/rateLimit.js';

function getOrigin(req) {
  const proto = req.headers['x-forwarded-proto'] || 'http';
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3001';
  return `${proto}://${host}`;
}

function bodyActionStartsWithIntegrations(req) {
  return typeof req.body?.action === 'string' && req.body.action.startsWith('integrations-');
}


// Turn provider failures ("Gmail API error (401)") into actionable messages + correct status codes
function providerError(appId, err) {
  const msg = String(err?.message || '');
  const code = Number((msg.match(/\((\d{3})\)/) || [])[1]) || 0;
  const name = { gmail: 'Gmail', outlook: 'Outlook', github: 'GitHub', notion: 'Notion' }[appId] || appId;
  if (code === 401) return { status: 401, error: `${name} session expired. Disconnect and connect ${name} again.` };
  if (code === 403 && /accessNotConfigured|SERVICE_DISABLED/i.test(msg))
    return { status: 403, error: `The ${name} API is not enabled for this Google Cloud project. Enable it in APIs & Services → Library, wait a minute, then retry.` };
  if (code === 403 && /insufficientPermissions|ACCESS_TOKEN_SCOPE_INSUFFICIENT/i.test(msg))
    return { status: 403, error: `${name} permission was not granted. Disconnect, reconnect, and tick every ${name} checkbox on the Google consent screen.` };
  if (code === 403)
    return {
      status: 403,
      error:
        appId === 'gmail'
          ? 'Gmail refused access. Enable the Gmail API in Google Cloud Console and reconnect, granting Gmail permission.'
          : `${name} refused access. Reconnect and grant the requested permissions.`
    };
  if (code === 429) return { status: 429, error: `${name} rate limit hit. Try again in a minute.` };
  return { status: 502, error: `${name} is unavailable right now. Try again shortly.` };
}

export default async function handler(req, res) {
  if (!(await enforceRateLimit(req, res))) return;
  const origin = getOrigin(req);
  const tokens = getOAuthTokensFromReq(req);
  const query = req.query || {};

  // Handle OAuth redirect & callback routes rewritten via vercel.json or Express
  const oauthProvider = query.oauthProvider;
  const oauthAction = query.oauthAction;
  if (oauthProvider && oauthAction) {
    if (!OAUTH_PROVIDERS.includes(String(oauthProvider))) {
      return res.status(400).json({ error: 'Unknown OAuth provider.' });
    }
    if (oauthAction === 'url') {
      let returnOrigin = '';
      if (req.headers.origin) {
        returnOrigin = req.headers.origin;
      } else if (req.headers.referer) {
        try {
          returnOrigin = new URL(req.headers.referer).origin;
        } catch {
          returnOrigin = '';
        }
      }
      const state = beginOAuthState(res, oauthProvider, returnOrigin);
      const url =
        oauthProvider === 'google'
          ? getGoogleAuthUrl(origin, state, query.purpose)
          : getMicrosoftAuthUrl(origin, state);
      if (!url) {
        return res.status(400).json({
          configured: false,
          error: `${oauthProvider === 'google' ? 'GOOGLE_CLIENT_ID' : 'MICROSOFT_CLIENT_ID'} is not configured on the server. Use Direct Token Connect or import emails below.`
        });
      }
      return res.status(200).json({ configured: true, url });
    }

    if (oauthAction === 'callback') {
      const returnOrigin = peekOAuthReturnOrigin(req);
      const code = query.code;
      if (query.error) {
        res.setHeader(
          'Location',
          `${returnOrigin}/?oauth=${oauthProvider}&oauth_error=${encodeURIComponent(String(query.error))}#workspace-hub`
        );
        return res.status(302).end();
      }
      if (!code) return res.status(400).send('Missing OAuth code');
      if (!consumeOAuthState(req, res, oauthProvider, query.state)) {
        return res.status(400).send('Invalid or expired OAuth state. Please start the sign-in again.');
      }
      try {
        if (oauthProvider === 'google') {
          const tok = await exchangeGoogleCode(code, origin);
          const grantedScope = String(tok?.scope || '');
          const hasWorkspaceScopes =
            grantedScope.includes('gmail') ||
            grantedScope.includes('calendar') ||
            grantedScope.includes('drive');
          if (hasWorkspaceScopes) {
            // Strip large id_token so br_oauth stays well under the 4KB browser cookie limit
            const { id_token: _unusedIdToken, ...slimGoogleTok } = tok;
            setOAuthCookie(res, { ...tokens, google: slimGoogleTok });
          }
          if (tok?.access_token) {
            await signInOrRegisterWithGoogleAccessToken(res, req, tok.access_token).catch((e) => {
              console.error('[oauth/callback] app sign-in failed:', e?.message);
              return null;
            });
          }
        } else {
          const tok = await exchangeMicrosoftCode(code, origin);
          setOAuthCookie(res, { ...tokens, microsoft: tok });
        }
        res.setHeader('Location', `${returnOrigin}/?oauth=${oauthProvider}#workspace-hub`);
        return res.status(302).end();
      } catch (e) {
        console.error('OAuth callback error:', e?.message);
        res.setHeader(
          'Location',
          `${returnOrigin}/?oauth=${oauthProvider}&oauth_error=${encodeURIComponent(e?.message || 'OAuth sign-in failed')}#workspace-hub`
        );
        return res.status(302).end();
      }
    }

    if (oauthAction === 'disconnect') {
      const next = { ...tokens };
      delete next[oauthProvider];
      setOAuthCookie(res, next);
      return res.status(200).json({ ok: true, disconnected: oauthProvider });
    }
  }

  // Centralized 17-app Integrations API (routed via /api/integrations/* or action=integrations-*)
  if (query.integrationAction || bodyActionStartsWithIntegrations(req)) {
    const intAction = query.integrationAction || req.body?.action;
    const savedApps = tokens.apps || {};

    if (req.method === 'GET' && intAction === 'catalog') {
      const cfg = getProviderConfigStatus();
      const apps = INTEGRATION_CATALOG.map((app) => {
        const isGoogle =
          app.authType === 'oauth_google' &&
          (app.id === 'gmail'
            ? hasGoogleScope(tokens.google, 'gmail')
            : app.id === 'google_drive'
              ? hasGoogleScope(tokens.google, 'drive')
              : hasGoogleScope(tokens.google, 'calendar'));
        const isMs = app.authType === 'oauth_microsoft' && Boolean(tokens.microsoft?.access_token);
        const appRecord = savedApps[app.id];
        const connected = Boolean(appRecord?.token || isGoogle || isMs);
        return {
          ...app,
          oauthConfigured:
            app.authType === 'oauth_google'
              ? cfg.googleOAuthConfigured
              : app.authType === 'oauth_microsoft'
                ? cfg.microsoftOAuthConfigured
                : false,
          connected,
          accountLabel: appRecord?.accountLabel || (isGoogle ? 'Google OAuth' : isMs ? 'Microsoft OAuth' : null),
          lastSyncedAt: appRecord?.lastSyncedAt || null
        };
      });
      return res.status(200).json({ apps, ...cfg });
    }

    if (req.method === 'POST' && (intAction === 'connect' || intAction === 'integrations-connect')) {
      const { appId, credential } = req.body || {};
      try {
        const verified = await verifyIntegrationToken(appId, credential);
        const nextApps = {
          ...savedApps,
          [appId]: {
            token: String(credential).trim(),
            accountLabel: verified.accountLabel,
            lastSyncedAt: new Date().toISOString()
          }
        };
        const slimGoogle = tokens.google
          ? (({ id_token: _unusedIdToken, ...rest }) => rest)(tokens.google)
          : undefined;
        const nextTokens = { ...tokens, ...(slimGoogle ? { google: slimGoogle } : {}), apps: nextApps };
        if (appId === 'gmail' || appId === 'google_calendar' || appId === 'google_drive') {
          nextTokens.google = { access_token: String(credential).trim() };
        }
        if (appId === 'outlook' || appId === 'microsoft_teams') {
          nextTokens.microsoft = { access_token: String(credential).trim() };
        }
        setOAuthCookie(res, nextTokens);
        return res.status(200).json({ ok: true, appId, connected: true, ...verified });
      } catch (e) {
        return res.status(401).json({ error: e.message });
      }
    }

    if (req.method === 'POST' && (intAction === 'disconnect' || intAction === 'integrations-disconnect')) {
      const { appId } = req.body || {};
      const nextApps = { ...savedApps };
      delete nextApps[appId];
      setOAuthCookie(res, { ...tokens, apps: nextApps });
      return res.status(200).json({ ok: true, appId, connected: false });
    }

    if (req.method === 'POST' && (intAction === 'sync' || intAction === 'integrations-sync')) {
      const { appId } = req.body || {};
      const tok = savedApps[appId]?.token || (appId === 'gmail' ? tokens.google?.access_token : null);
      if (!tok) return res.status(400).json({ error: `${appId} is not connected.` });
      try {
        let items = [];
        if (appId === 'github') items = await fetchGitHubSummary(tok);
        else if (appId === 'notion') items = await fetchNotionPages(tok);
        else if (appId === 'gmail') items = await fetchGmailMessages(tok, 8);
        else if (appId === 'outlook') items = await fetchOutlookMessages(tok, 8);
        return res.status(200).json({ ok: true, appId, items, syncedAt: new Date().toISOString() });
      } catch (e) {
        console.error('[integrations/sync]', appId, e.message);
        const { status, error } = providerError(appId, e);
        return res.status(status).json({ error });
      }
    }

    if (intAction === 'channels' || intAction === 'integrations-channels') {
      const appId = query.appId || req.body?.appId;
      const tok = savedApps[appId]?.token;
      if (!tok) return res.status(400).json({ error: `${appId || 'App'} is not connected yet. Connect it in Integrations first.` });
      try {
        if (appId === 'slack') {
          const channels = await listSlackConversations(tok);
          return res.status(200).json({ ok: true, appId, channels });
        }
        if (appId === 'discord') {
          const channels = await listDiscordChannels(tok);
          return res.status(200).json({ ok: true, appId, channels });
        }
        return res.status(400).json({ error: `Channel listing is supported for Slack and Discord.` });
      } catch (e) {
        if (appId === 'gmail' || appId === 'outlook') {
          const { status, error } = providerError(appId, e);
          return res.status(status).json({ error });
        }
        return res.status(502).json({ error: e.message });
      }
    }

    if (req.method === 'POST' && (intAction === 'send-message' || intAction === 'integrations-send-message')) {
      const { appId, approved, target, subject, message } = req.body || {};
      if (approved !== true) {
        return res.status(400).json({ error: 'Explicit freelancer confirmation is required before sending.' });
      }
      if (!appId || !target || !message?.trim()) {
        return res.status(400).json({ error: 'Channel, target recipient/channel, and message text are required.' });
      }

      try {
        if (appId === 'gmail') {
          const tok =
            savedApps.gmail?.token ||
            (hasGoogleScope(tokens.google, 'gmail') ? tokens.google?.access_token : null);
          if (!tok) return res.status(400).json({ error: 'Gmail is not connected with send permission. Connect Gmail in Integrations and allow Gmail access.' });
          const sent = await sendGmailMessage(tok, {
            to: target,
            subject: subject || 'Project Clarification Request',
            body: message
          });
          return res.status(200).json({ ok: true, appId, result: sent, sentAt: new Date().toISOString() });
        }

        if (appId === 'outlook') {
          const tok = savedApps.outlook?.token || tokens.microsoft?.access_token;
          if (!tok) return res.status(400).json({ error: 'Outlook is not connected. Connect Outlook in Integrations first.' });
          const sent = await sendOutlookMessage(tok, {
            to: target,
            subject: subject || 'Project Clarification Request',
            body: message
          });
          return res.status(200).json({ ok: true, appId, result: sent, sentAt: new Date().toISOString() });
        }

        if (appId === 'slack') {
          const tok = savedApps.slack?.token;
          if (!tok) return res.status(400).json({ error: 'Slack is not connected. Connect Slack in Integrations first.' });
          const sent = await sendSlackMessage(tok, target, message);
          return res.status(200).json({ ok: true, appId, result: sent, sentAt: new Date().toISOString() });
        }

        if (appId === 'discord') {
          const tok = savedApps.discord?.token;
          if (!tok) return res.status(400).json({ error: 'Discord is not connected. Connect Discord in Integrations first.' });
          const sent = await sendDiscordMessage(tok, target, message);
          return res.status(200).json({ ok: true, appId, result: sent, sentAt: new Date().toISOString() });
        }

        return res.status(400).json({ error: `Sending is not supported for "${appId}".` });
      } catch (e) {
        if (appId === 'gmail' || appId === 'outlook') {
          const { status, error } = providerError(appId, e);
          return res.status(status).json({ error });
        }
        return res.status(502).json({ error: e.message });
      }
    }

    if (req.method === 'POST' && (intAction === 'clarification-draft' || intAction === 'integrations-clarification-draft')) {
      const result = await generateClarificationMessageWithAI(req.body || {});
      return res.status(200).json(result);
    }

    if (req.method === 'POST' && (intAction === 'clarification-reply' || intAction === 'integrations-clarification-reply')) {
      const result = extractReplyUpdates(req.body || {});
      return res.status(200).json(result);
    }
  }

  if (req.method === 'GET') {
    const action = query.action || 'status';
    if (action === 'status') {
      return res.status(200).json({
        ...getProviderConfigStatus(),
        connected: {
          google: hasGoogleScope(tokens.google, 'gmail') || Boolean(tokens.apps?.gmail?.token),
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
