import { ReadinessRequestSchema } from '../shared/schemas.js';
import { computeReadinessScore } from '../shared/analyzer.js';

export default function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const parsed = ReadinessRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid input' });
  }
  return res.status(200).json(computeReadinessScore(parsed.data));
}
