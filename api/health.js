import { getConfiguredLLMProviders } from '../shared/llm.js';

export default function handler(req, res) {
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
