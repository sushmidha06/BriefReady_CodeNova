import {
  buildUpcomingReminders,
  detectConflictsAndOverload,
  scheduleProjectTasks,
  suggestMeetingSlots
} from '../shared/calendarAgent.js';
import {
  createGoogleCalendarEvent,
  createOutlookCalendarEvent,
  fetchGoogleCalendarEvents,
  fetchOutlookCalendarEvents,
  getOAuthTokensFromReq,
  hasGoogleScope
} from '../shared/oauthProviders.js';
import { enforceRateLimit } from '../server/rateLimit.js';

export default async function handler(req, res) {
  if (!(await enforceRateLimit(req, res))) return;
  const tokens = getOAuthTokensFromReq(req);

  if (req.method === 'GET') {
    const events = [];
    const errors = [];
    if (hasGoogleScope(tokens.google, 'calendar')) {
      try {
        events.push(...(await fetchGoogleCalendarEvents(tokens.google.access_token)));
      } catch (e) {
        errors.push(`Google Calendar: ${e.message}`);
      }
    }
    if (tokens.microsoft?.access_token) {
      try {
        events.push(...(await fetchOutlookCalendarEvents(tokens.microsoft.access_token)));
      } catch (e) {
        errors.push(`Outlook Calendar: ${e.message}`);
      }
    }
    return res.status(200).json({
      events,
      errors,
      connected: {
        google: hasGoogleScope(tokens.google, 'calendar'),
        microsoft: Boolean(tokens.microsoft?.access_token)
      }
    });
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const body = req.body || {};
  const action = body.action || 'check-conflicts';

  if (action === 'check-conflicts') {
    return res.status(200).json(detectConflictsAndOverload(body.events || [], body.proposedEvent || null));
  }

  if (action === 'suggest-slots') {
    const slots = suggestMeetingSlots(body.events || [], {
      durationMinutes: Number(body.durationMinutes) || 30,
      daysAhead: Number(body.daysAhead) || 5
    });
    return res.status(200).json({ slots });
  }

  if (action === 'schedule-tasks') {
    const proposals = scheduleProjectTasks({
      project: body.project || null,
      tasks: body.tasks || [],
      existingEvents: body.events || []
    });
    const reminders = buildUpcomingReminders(body.events || [], body.tasks || []);
    return res.status(200).json({ proposals, reminders });
  }

  if (action === 'confirm-event') {
    const { event, provider, confirmed } = body;
    if (!confirmed) {
      return res.status(400).json({ error: 'User confirmation required before creating calendar event.' });
    }
    if (!event?.title || !event?.start) {
      return res.status(400).json({ error: 'event.title and event.start are required.' });
    }
    const endIso = event.end || new Date(new Date(event.start).getTime() + 30 * 60 * 1000).toISOString();

    if (provider === 'google' && hasGoogleScope(tokens.google, 'calendar')) {
      try {
        const created = await createGoogleCalendarEvent(tokens.google.access_token, {
          ...event,
          end: endIso,
          createMeet: Boolean(event.createMeet)
        });
        const meetLink =
          created.hangoutLink ||
          created.conferenceData?.entryPoints?.find((ep) => ep.entryPointType === 'video')?.uri ||
          '';
        return res.status(201).json({
          created: true,
          mode: 'google-calendar-api',
          meetLink,
          event: {
            ...created,
            title: created.summary || event.title,
            start: created.start?.dateTime || event.start,
            end: created.end?.dateTime || endIso,
            hangoutLink: meetLink,
            htmlLink: created.htmlLink || ''
          }
        });
      } catch (e) {
        return res.status(502).json({
          error: `Google Calendar error: ${e.message}. Make sure Google Calendar API is enabled in Google Cloud Console and Calendar access is connected.`
        });
      }
    }
    if (provider === 'microsoft' && tokens.microsoft?.access_token) {
      const created = await createOutlookCalendarEvent(tokens.microsoft.access_token, { ...event, end: endIso });
      return res.status(201).json({ created: true, mode: 'outlook-calendar-api', event: created });
    }

    const fmt = (d) => new Date(d).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const prefillUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(event.title)}&dates=${fmt(event.start)}/${fmt(endIso)}&details=${encodeURIComponent(event.description || '')}`;
    return res.status(201).json({
      created: true,
      mode: 'workspace-and-prefill',
      prefillUrl,
      meetFallbackUrl: event.createMeet ? 'https://meet.google.com/new' : '',
      event: {
        ...event,
        id: event.id || `ev-${Date.now()}`,
        end: endIso,
        meetFallbackUrl: event.createMeet ? 'https://meet.google.com/new' : ''
      }
    });
  }

  if (action === 'auto-meet') {
    const message = String(body.message || '');
    const wantsMeet = /\b(schedule|book|set up|setup|arrange|plan|jump on|hop on|call|meet|meeting|gmeet|google meet|zoom)\b/i.test(
      message
    );
    if (!wantsMeet) {
      return res.status(200).json({ detected: false, meetLink: '', reason: 'No meeting request detected.' });
    }
    const startIso = body.start || new Date(Date.now() + 24 * 3600 * 1000).toISOString();
    const endIso = body.end || new Date(new Date(startIso).getTime() + 30 * 60 * 1000).toISOString();
    const title = String(body.title || 'Client Sync (Google Meet)').trim();
    const description = body.description || `Auto-generated from client message:\n${message.slice(0, 600)}`;

    if (hasGoogleScope(tokens.google, 'calendar')) {
      const created = await createGoogleCalendarEvent(tokens.google.access_token, {
        title,
        start: startIso,
        end: endIso,
        description,
        createMeet: true
      });
      const meetLink =
        created.hangoutLink ||
        created.conferenceData?.entryPoints?.find((ep) => ep.entryPointType === 'video')?.uri ||
        '';
      return res.status(201).json({
        detected: true,
        created: true,
        mode: 'google-meet-api',
        meetLink,
        event: {
          ...created,
          title: created.summary || title,
          start: created.start?.dateTime || startIso,
          end: created.end?.dateTime || endIso,
          hangoutLink: meetLink
        }
      });
    }

    return res.status(200).json({
      detected: true,
      created: false,
      mode: 'meet-launch-fallback',
      meetLink: '',
      meetFallbackUrl: 'https://meet.google.com/new',
      message: 'Connect Google Calendar / Google Meet in Integrations to generate a real Meet link automatically.'
    });
  }

  return res.status(400).json({ error: `Unknown calendar action: ${action}` });
}
