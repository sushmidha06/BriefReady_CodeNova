import { generateMeetingAgenda, summarizeMeetingNotes } from '../shared/meetingAgent.js';
import { enforceRateLimit } from '../server/rateLimit.js';

export default async function handler(req, res) {
  if (!(await enforceRateLimit(req, res))) return;
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const body = req.body || {};
  const action = body.action || 'summarize';

  if (action === 'agenda') {
    const agenda = generateMeetingAgenda({
      project: body.project || null,
      tasks: body.tasks || [],
      unresolvedQuestions: body.unresolvedQuestions || []
    });
    return res.status(200).json(agenda);
  }

  if (action === 'summarize') {
    if (!body.notesText || String(body.notesText).trim().length < 8) {
      return res.status(400).json({ error: 'Please paste or upload meeting notes/transcript (min 8 chars).' });
    }
    const result = await summarizeMeetingNotes({
      title: body.title || 'Project Meeting Notes',
      notesText: body.notesText,
      projectId: body.projectId || null,
      projectName: body.projectName || ''
    });
    return res.status(200).json(result);
  }

  return res.status(400).json({ error: `Unknown meetings action: ${action}` });
}
