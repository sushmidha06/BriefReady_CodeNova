/**
 * Centralized Integration Registry & Live Connectors for 17 Freelancer Apps.
 *
 * Truthfulness rule:
 * - Never mark an app connected unless real credentials/tokens were verified.
 * - Clearly indicate whether OAuth App env vars are configured on the server
 *   or if direct API/Personal Access Token verification is supported.
 */

export const INTEGRATION_CATALOG = [
  {
    id: 'gmail',
    name: 'Gmail',
    category: 'Email',
    authType: 'oauth_google',
    scopes: ['gmail.readonly', 'gmail.send'],
    tokenHint: 'Google OAuth Access Token or Google Workspace OAuth',
    enables: [
      'Read & summarize authorized client emails',
      'Detect scope changes & extract tasks/deadlines',
      'Draft & send approved client replies'
    ]
  },
  {
    id: 'outlook',
    name: 'Outlook',
    category: 'Email',
    authType: 'oauth_microsoft',
    scopes: ['Mail.Read', 'Mail.Send'],
    tokenHint: 'Microsoft Graph Access Token or Microsoft 365 OAuth',
    enables: [
      'Sync Outlook inbox & sent threads',
      'Identify unanswered client questions',
      'Approve & send replies via Microsoft Graph'
    ]
  },
  {
    id: 'google_calendar',
    name: 'Google Calendar',
    category: 'Calendar',
    authType: 'oauth_google',
    scopes: ['calendar.readonly', 'calendar.events'],
    tokenHint: 'Google OAuth Access Token',
    enables: [
      'Sync events & detect scheduling conflicts',
      'Create confirmed project milestones & meetings',
      'Schedule tasks around free time slots'
    ]
  },
  {
    id: 'google_drive',
    name: 'Google Drive',
    category: 'Documents',
    authType: 'oauth_google',
    scopes: ['drive.readonly'],
    tokenHint: 'Google OAuth Access Token with drive.readonly scope',
    enables: [
      'Import project docs & client briefs',
      'Summarize files & search via RAG',
      'Link files to requirements & tasks'
    ]
  },
  {
    id: 'github',
    name: 'GitHub',
    category: 'Development',
    authType: 'pat_or_oauth',
    scopes: ['repo', 'read:user'],
    tokenHint: 'GitHub Personal Access Token (ghp_... or github_pat_...)',
    enables: [
      'Connect repositories & summarize recent commits',
      'Track issues & open pull requests',
      'Create issues & match work against deliverables'
    ]
  },
  {
    id: 'slack',
    name: 'Slack',
    category: 'Messaging',
    authType: 'token',
    scopes: ['channels:history', 'channels:read', 'chat:write'],
    tokenHint: 'Slack Bot or User OAuth Token (xoxb-... or xoxp-...)',
    enables: [
      'Import & summarize project channel discussions',
      'Extract client requirements & unanswered questions',
      'Link chat threads to BriefReady projects'
    ]
  },
  {
    id: 'discord',
    name: 'Discord',
    category: 'Messaging',
    authType: 'token',
    scopes: ['bot', 'messages.read'],
    tokenHint: 'Discord Bot Token (Bot ...)',
    enables: [
      'Verify Discord bot identity & fetch channel messages',
      'Summarize client server conversations',
      'Extract tasks & decisions into BriefReady'
    ]
  },
  {
    id: 'microsoft_teams',
    name: 'Microsoft Teams',
    category: 'Messaging',
    authType: 'oauth_microsoft',
    scopes: ['Chat.Read', 'ChannelMessage.Read.All'],
    tokenHint: 'Microsoft Graph Access Token',
    enables: [
      'Connect Teams project conversations',
      'Summarize chat decisions & open questions',
      'Convert action items into project tasks'
    ]
  },
  {
    id: 'notion',
    name: 'Notion',
    category: 'Documents',
    authType: 'token',
    scopes: ['read_content', 'insert_content'],
    tokenHint: 'Notion Internal Integration Secret (secret_... / ntn_...)',
    enables: [
      'Search Notion workspace pages & specs',
      'Import project docs into RAG knowledge base',
      'Push approved briefs directly to Notion pages'
    ]
  },
  {
    id: 'trello',
    name: 'Trello',
    category: 'Tasks',
    authType: 'key_token',
    scopes: ['read', 'write'],
    tokenHint: 'Trello API Key + Token ("apiKey:token")',
    enables: [
      'List Trello boards & lists',
      'Send confirmed deliverables as Trello cards',
      'Sync task progress across boards'
    ]
  },
  {
    id: 'linear',
    name: 'Linear',
    category: 'Tasks',
    authType: 'token',
    scopes: ['read', 'write'],
    tokenHint: 'Linear Personal API Key (lin_api_...)',
    enables: [
      'Create Linear issues from confirmed requirements',
      'Sync priorities & engineering tasks',
      'Track delivery status against project brief'
    ]
  },
  {
    id: 'jira',
    name: 'Jira',
    category: 'Tasks',
    authType: 'domain_token',
    scopes: ['read:jira-work', 'write:jira-work'],
    tokenHint: 'Atlassian Domain + Email + API Token ("domain|email|token")',
    enables: [
      'Connect Jira Cloud projects',
      'Create issues from BriefReady deliverables',
      'Monitor sprint progress & blockers'
    ]
  },
  {
    id: 'asana',
    name: 'Asana',
    category: 'Tasks',
    authType: 'token',
    scopes: ['default'],
    tokenHint: 'Asana Personal Access Token',
    enables: [
      'Verify Asana workspace & projects',
      'Convert deliverables into Asana tasks',
      'Track deadlines & assignees'
    ]
  },
  {
    id: 'clickup',
    name: 'ClickUp',
    category: 'Tasks',
    authType: 'token',
    scopes: ['tasks:write'],
    tokenHint: 'ClickUp Personal API Token (pk_...)',
    enables: [
      'Verify ClickUp teams & spaces',
      'Push confirmed tasks & checklists',
      'Sync due dates & priorities'
    ]
  },
  {
    id: 'dropbox',
    name: 'Dropbox',
    category: 'Documents',
    authType: 'token',
    scopes: ['files.metadata.read', 'files.content.read'],
    tokenHint: 'Dropbox OAuth Access Token',
    enables: [
      'Browse & import project files',
      'Index shared briefs into RAG search',
      'Attach client assets to projects'
    ]
  },
  {
    id: 'zoom',
    name: 'Zoom',
    category: 'Meetings',
    authType: 'token',
    scopes: ['meeting:read', 'user:read'],
    tokenHint: 'Zoom Server-to-Server / OAuth Access Token',
    enables: [
      'Verify Zoom account & list scheduled meetings',
      'Import cloud meeting transcripts if enabled',
      'Link meeting notes to projects'
    ]
  },
  {
    id: 'figma',
    name: 'Figma',
    category: 'Design',
    authType: 'token',
    scopes: ['file_read'],
    tokenHint: 'Figma Personal Access Token (figd_...)',
    enables: [
      'Verify Figma account & inspect design file metadata',
      'Link design specs to Visual & Design requirements',
      'Attach Figma URLs to deliverables'
    ]
  }
];

/**
 * Verifies a user-supplied token against the actual upstream provider API.
 * Returns { accountLabel, metadata } on success, or throws on invalid/unauthorized token.
 */
export async function verifyIntegrationToken(appId, credential) {
  const token = String(credential || '').trim();
  if (!token) throw new Error('Credential token is required.');

  switch (appId) {
    case 'github': {
      const r = await fetch('https://api.github.com/user', {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'BriefReady' }
      });
      if (!r.ok) throw new Error(`GitHub rejected token (${r.status})`);
      const u = await r.json();
      return { accountLabel: `@${u.login}`, metadata: { login: u.login, name: u.name } };
    }

    case 'slack': {
      const r = await fetch('https://slack.com/api/auth.test', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const d = await r.json();
      if (!d.ok) throw new Error(`Slack error: ${d.error || r.status}`);
      return { accountLabel: `${d.team} (@${d.user})`, metadata: { team: d.team, user: d.user } };
    }

    case 'discord': {
      const auth = token.startsWith('Bot ') ? token : `Bot ${token}`;
      const r = await fetch('https://discord.com/api/v10/users/@me', {
        headers: { Authorization: auth }
      });
      if (!r.ok) throw new Error(`Discord rejected bot token (${r.status})`);
      const u = await r.json();
      return { accountLabel: u.username, metadata: { id: u.id, username: u.username } };
    }

    case 'notion': {
      const r = await fetch('https://api.notion.com/v1/users/me', {
        headers: { Authorization: `Bearer ${token}`, 'Notion-Version': '2022-06-28' }
      });
      if (!r.ok) throw new Error(`Notion rejected token (${r.status})`);
      const d = await r.json();
      return { accountLabel: d.name || 'Notion Integration', metadata: { id: d.id } };
    }

    case 'linear': {
      const r = await fetch('https://api.linear.app/graphql', {
        method: 'POST',
        headers: { Authorization: token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: '{ viewer { id name email } }' })
      });
      const d = await r.json();
      if (!r.ok || d.errors?.length) throw new Error(d.errors?.[0]?.message || `Linear error (${r.status})`);
      return { accountLabel: d.data.viewer.name || d.data.viewer.email, metadata: d.data.viewer };
    }

    case 'trello': {
      const [key, tok] = token.split(':');
      if (!key || !tok) throw new Error('Enter Trello credentials as apiKey:token');
      const r = await fetch(`https://api.trello.com/1/members/me?key=${encodeURIComponent(key)}&token=${encodeURIComponent(tok)}`);
      if (!r.ok) throw new Error(`Trello rejected key/token (${r.status})`);
      const u = await r.json();
      return { accountLabel: `@${u.username}`, metadata: { fullName: u.fullName } };
    }

    case 'asana': {
      const r = await fetch('https://app.asana.com/api/1.0/users/me', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!r.ok) throw new Error(`Asana rejected token (${r.status})`);
      const d = await r.json();
      return { accountLabel: d.data?.name || d.data?.email || 'Asana User', metadata: d.data };
    }

    case 'clickup': {
      const r = await fetch('https://api.clickup.com/api/v2/user', {
        headers: { Authorization: token }
      });
      if (!r.ok) throw new Error(`ClickUp rejected token (${r.status})`);
      const d = await r.json();
      return { accountLabel: d.user?.username || d.user?.email || 'ClickUp User', metadata: d.user };
    }

    case 'figma': {
      const r = await fetch('https://api.figma.com/v1/me', {
        headers: { 'X-Figma-Token': token }
      });
      if (!r.ok) throw new Error(`Figma rejected token (${r.status})`);
      const u = await r.json();
      return { accountLabel: u.handle || u.email || 'Figma User', metadata: u };
    }

    case 'dropbox': {
      const r = await fetch('https://api.dropboxapi.com/2/users/get_current_account', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!r.ok) throw new Error(`Dropbox rejected token (${r.status})`);
      const d = await r.json();
      return { accountLabel: d.name?.display_name || d.email || 'Dropbox', metadata: { email: d.email } };
    }

    case 'zoom': {
      const r = await fetch('https://api.zoom.us/v2/users/me', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!r.ok) throw new Error(`Zoom rejected token (${r.status})`);
      const d = await r.json();
      return { accountLabel: d.email || `${d.first_name} ${d.last_name}`, metadata: d };
    }

    case 'jira': {
      const [domain, email, apiToken] = token.split('|');
      if (!domain || !email || !apiToken) throw new Error('Enter Jira as domain.atlassian.net|email|apiToken');
      const auth = Buffer.from(`${email}:${apiToken}`).toString('base64');
      const r = await fetch(`https://${domain.replace(/^https?:\/\//, '')}/rest/api/3/myself`, {
        headers: { Authorization: `Basic ${auth}`, Accept: 'application/json' }
      });
      if (!r.ok) throw new Error(`Jira rejected credentials (${r.status})`);
      const d = await r.json();
      return { accountLabel: d.displayName || email, metadata: { domain } };
    }

    case 'google_drive': {
      const r = await fetch('https://www.googleapis.com/drive/v3/about?fields=user', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!r.ok) throw new Error(`Google Drive rejected token (${r.status})`);
      const d = await r.json();
      return { accountLabel: d.user?.emailAddress || 'Google Drive', metadata: d.user };
    }

    case 'google_calendar': {
      const r = await fetch('https://www.googleapis.com/calendar/v3/users/me/calendarList?maxResults=1', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!r.ok) throw new Error(`Google Calendar rejected token (${r.status})`);
      return { accountLabel: 'Google Calendar Primary', metadata: {} };
    }

    case 'gmail': {
      const r = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/profile', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!r.ok) throw new Error(`Gmail rejected token (${r.status})`);
      const d = await r.json();
      return { accountLabel: d.emailAddress || 'Gmail', metadata: d };
    }

    case 'outlook':
    case 'microsoft_teams': {
      const r = await fetch('https://graph.microsoft.com/v1.0/me', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!r.ok) throw new Error(`Microsoft Graph rejected token (${r.status})`);
      const d = await r.json();
      return { accountLabel: d.mail || d.userPrincipalName || 'Microsoft 365', metadata: d };
    }

    default:
      throw new Error(`Unsupported integration: ${appId}`);
  }
}

export async function fetchGitHubSummary(token) {
  const r = await fetch('https://api.github.com/user/repos?sort=updated&per_page=8', {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'BriefReady' }
  });
  if (!r.ok) throw new Error(`GitHub repos fetch failed (${r.status})`);
  const repos = await r.json();
  return repos.map((repo) => ({
    name: repo.full_name,
    url: repo.html_url,
    openIssues: repo.open_issues_count,
    updatedAt: repo.pushed_at
  }));
}

export async function fetchNotionPages(token) {
  const r = await fetch('https://api.notion.com/v1/search', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Notion-Version': '2022-06-28',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ page_size: 8 })
  });
  if (!r.ok) throw new Error(`Notion search failed (${r.status})`);
  const d = await r.json();
  return (d.results || []).map((item) => ({
    id: item.id,
    object: item.object,
    url: item.url,
    lastEdited: item.last_edited_time
  }));
}

export async function listSlackConversations(token) {
  const r = await fetch(
    'https://slack.com/api/conversations.list?types=public_channel,private_channel,im,mpim&exclude_archived=true&limit=40',
    { headers: { Authorization: `Bearer ${token}` } }
  );
  const d = await r.json();
  if (!d.ok) throw new Error(`Slack conversations failed: ${d.error || r.status}`);
  return (d.channels || []).map((ch) => ({
    id: ch.id,
    label: ch.is_im ? `DM (${ch.user || ch.id})` : `#${ch.name || ch.id}`,
    isPrivate: Boolean(ch.is_private || ch.is_im)
  }));
}

export async function sendSlackMessage(token, channel, text) {
  const r = await fetch('https://slack.com/api/chat.postMessage', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json; charset=utf-8'
    },
    body: JSON.stringify({ channel, text })
  });
  const d = await r.json();
  if (!d.ok) throw new Error(`Slack send failed: ${d.error || r.status}`);
  return { channel: d.channel, ts: d.ts };
}

export async function listDiscordChannels(token) {
  const auth = token.startsWith('Bot ') ? token : `Bot ${token}`;
  const guildsRes = await fetch('https://discord.com/api/v10/users/@me/guilds', {
    headers: { Authorization: auth }
  });
  if (!guildsRes.ok) throw new Error(`Discord guilds fetch failed (${guildsRes.status})`);
  const guilds = await guildsRes.json();
  const out = [];
  for (const g of (guilds || []).slice(0, 5)) {
    const chRes = await fetch(`https://discord.com/api/v10/guilds/${g.id}/channels`, {
      headers: { Authorization: auth }
    });
    if (!chRes.ok) continue;
    const channels = await chRes.json();
    for (const ch of channels || []) {
      if (ch.type === 0 || ch.type === 5) {
        out.push({ id: ch.id, label: `${g.name} / #${ch.name}` });
      }
    }
  }
  return out;
}

export async function sendDiscordMessage(token, channelId, content) {
  const auth = token.startsWith('Bot ') ? token : `Bot ${token}`;
  const r = await fetch(`https://discord.com/api/v10/channels/${encodeURIComponent(channelId)}/messages`, {
    method: 'POST',
    headers: {
      Authorization: auth,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ content })
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.message || `Discord send failed (${r.status})`);
  return { id: d.id, channelId: d.channel_id };
}
