/**
 * Unified Multi-Provider LLM Wrapper for BriefReady
 * Free-tier / prepaid-credit providers only (no pay-per-use providers):
 * 1. Adaption (Adaptive Data -> LoRA fine-tuned Tanglish model hosted on Together AI / Hugging Face Hub),
 *    run on the project's Adaption credits
 * 2. Groq OpenAI-compatible API (free tier, fallback)
 *
 * Reads untrusted client messages strictly as DATA. Returns null cleanly on missing
 * keys, network errors, timeouts, or bad responses so rule-engine baseline always runs.
 */

export function getConfiguredLLMProviders() {
  if (typeof process === 'undefined' || !process.env) return [];
  const providers = [];

  const adaptionKey = process.env.ADAPTION_API_KEY;
  if (adaptionKey) {
    providers.push({
      provider: 'adaption',
      apiKey: adaptionKey,
      endpoint:
        process.env.ADAPTION_ENDPOINT ||
        'https://api.prod.adaptionlabs.ai/api/v1/chat/completions',
      model:
        process.env.ADAPTION_MODEL ||
        'gemma-4-31b-it'
    });
  }

  if (process.env.GROQ_API_KEY) {
    providers.push({
      provider: 'groq',
      apiKey: process.env.GROQ_API_KEY,
      endpoint: 'https://api.groq.com/openai/v1/chat/completions',
      model: process.env.GROQ_MODEL || 'openai/gpt-oss-20b'
    });
  }

  return providers;
}

export function getConfiguredLLMProvider() {
  return getConfiguredLLMProviders()[0] || null;
}

export function extractJSON(rawText) {
  const text = String(rawText || '').trim();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced) {
      try {
        return JSON.parse(fenced[1].trim());
      } catch {
        /* continue */
      }
    }
    const firstBrace = text.indexOf('{');
    const lastBrace = text.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(text.slice(firstBrace, lastBrace + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function invokeSingleProvider(
  cfg,
  { systemPrompt, chatMessages, jsonMode, temperature, maxTokens, timeoutMs }
) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const payload = {
      model: cfg.model,
      temperature,
      max_tokens: maxTokens,
      messages: [
        ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
        ...chatMessages
      ]
    };
    if (jsonMode) {
      payload.response_format = { type: 'json_object' };
    }
    // gpt-oss on Groq is a reasoning model; keep thinking short so the answer fits in max_tokens
    if (cfg.provider === 'groq' && /gpt-oss/.test(cfg.model)) {
      payload.reasoning_effort = 'low';
    }

    const resp = await fetch(cfg.endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.apiKey}`
      },
      body: JSON.stringify(payload)
    });

    if (!resp.ok) {
      const detail = await resp.text().catch(() => '');
      console.error(`[llm] ${cfg.provider} ${resp.status}: ${detail.slice(0, 200)}`);
      return null;
    }
    const data = await resp.json();
    const text = String(data?.choices?.[0]?.message?.content || '').trim();
    if (!text) return null;
    return {
      provider: cfg.provider,
      model: cfg.model,
      text,
      json: jsonMode ? extractJSON(text) : null
    };
  } catch (err) {
    console.error(`[llm] ${cfg.provider} failed: ${err?.name === 'AbortError' ? 'timeout' : err?.message}`);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function callLLM({
  systemPrompt = '',
  userPrompt = '',
  messages = null,
  jsonMode = false,
  temperature = 0.2,
  maxTokens = 1400,
  timeoutMs = 12000
} = {}) {
  const providers = getConfiguredLLMProviders();
  if (providers.length === 0) return null;

  const chatMessages =
    Array.isArray(messages) && messages.length > 0
      ? messages
      : [{ role: 'user', content: userPrompt }];

  for (const cfg of providers) {
    const out = await invokeSingleProvider(cfg, {
      systemPrompt,
      chatMessages,
      jsonMode,
      temperature,
      maxTokens,
      timeoutMs
    });
    if (out) return out;
  }

  return null;
}
