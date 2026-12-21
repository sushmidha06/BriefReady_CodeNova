import { analyzeProjectHealth, createProjectFromBrief } from '../shared/projectAgent.js';
import { enforceRateLimit } from '../server/rateLimit.js';

export default async function handler(req, res) {
  if (!(await enforceRateLimit(req, res))) return;
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const body = req.body || {};
  const action = body.action || 'create-from-brief';

  if (action === 'create-from-brief') {
    if (!body.analysis) {
      return res.status(400).json({ error: 'BriefReady analysis payload required.' });
    }
    const created = createProjectFromBrief({
      analysis: body.analysis,
      requestText: body.requestText || '',
      clientName: body.clientName || 'Client',
      budget: body.budget || 2500,
      dueDate: body.dueDate || '',
      defaultAssignee: body.defaultAssignee || 'Lead Builder'
    });
    return res.status(201).json(created);
  }

  if (action === 'health-report') {
    if (!body.project) {
      return res.status(400).json({ error: 'project payload required.' });
    }
    const report = analyzeProjectHealth(body.project, body.tasks || [], body.todayIso);
    return res.status(200).json(report);
  }

  return res.status(400).json({ error: `Unknown projects action: ${action}` });
}
