import { AnalyseRequestSchema } from '../shared/schemas.js';
import { analyzeClientRequest } from '../shared/analyzer.js';
import { enforceRateLimit, validateSubmissionGuard } from '../server/rateLimit.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (!(await enforceRateLimit(req, res))) return;
  const guard = validateSubmissionGuard(req.body);
  if (!guard.ok) return res.status(guard.status).json({ error: guard.error });

  const parsed = AnalyseRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid input' });
  }
  const result = await analyzeClientRequest(parsed.data.requestText, {
    projectContext: parsed.data.projectContext || '',
    projectType: parsed.data.projectType || 'general',
    customVagueTerms: parsed.data.customVagueTerms || [],
    suppressedRuleIds: parsed.data.suppressedRuleIds || []
  });
  return res.status(200).json(result);
}
