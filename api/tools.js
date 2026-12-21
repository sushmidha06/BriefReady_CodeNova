import {
  DependenciesRequestSchema,
  ReadinessRequestSchema,
  ScopeChangeRequestSchema
} from '../shared/schemas.js';
import { compareScopeChanges, computeReadinessScore, extractDependencies } from '../shared/analyzer.js';
import { enforceRateLimit } from '../server/rateLimit.js';

/**
 * One serverless function for the small deterministic analysis tools (keeps the project well
 * under Vercel's per-plan function limit). vercel.json rewrites map the public URLs here:
 *   /api/scope-change, /api/compare  -> tool=scope-change
 *   /api/readiness                   -> tool=readiness
 *   /api/dependencies                -> tool=dependencies
 */
const TOOLS = {
  'scope-change': {
    schema: ScopeChangeRequestSchema,
    run: (d) => compareScopeChanges(d.originalRequest, d.updatedRequest)
  },
  readiness: {
    schema: ReadinessRequestSchema,
    run: (d) => computeReadinessScore(d)
  },
  dependencies: {
    schema: DependenciesRequestSchema,
    run: (d) => ({ dependencies: extractDependencies(d.requestText) })
  }
};

export default async function handler(req, res) {
  if (!(await enforceRateLimit(req, res))) return;
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const tool = TOOLS[String(req.query?.tool || '')];
  if (!tool) return res.status(404).json({ error: 'Unknown tool.' });

  const parsed = tool.schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid input' });
  }
  return res.status(200).json(tool.run(parsed.data));
}
