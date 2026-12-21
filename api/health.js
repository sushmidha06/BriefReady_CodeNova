import { handleAuthRequest } from '../shared/auth.js';
import { getConfiguredLLMProviders } from '../shared/llm.js';
import { enforceRateLimit } from '../server/rateLimit.js';

export default async function handler(req, res) {
  if (req.query?.authAction) {
    if (!(await enforceRateLimit(req, res))) return;
    // Credential endpoints: strict per-IP throttle against brute force / credential stuffing
    if (['login', 'signup', 'reset'].includes(String(req.query.authAction))) {
      if (!(await enforceRateLimit(req, res, { scope: 'auth', maxRequests: 10, windowMs: 60_000 }))) return;
    }
    return handleAuthRequest(req, res, String(req.query.authAction));
  }

  const providers = getConfiguredLLMProviders();
  const primary = providers[0] || null;

  return res.status(200).json({
    ok: true,
    service: 'BriefReady API',
    storage: 'stateless-no-retention',
    adaptionConfigured: providers.some((p) => p.provider === 'adaption'),
    primaryProvider: primary ? primary.provider : 'rule-engine',
    configuredProviders: providers.map((p) => p.provider),
    timestamp: new Date().toISOString()
  });
}
