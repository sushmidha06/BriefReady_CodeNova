/**
 * Unified Multi-Provider LLM Wrapper for BriefReady
 * Supports:
 * - Anthropic Messages API (ANTHROPIC_API_KEY)
 * - OpenAI Chat Completions API (OPENAI_API_KEY)
 * - Groq OpenAI-Compatible API (GROQ_API_KEY)
 *
 * Returns null gracefully on missing credentials, network errors, timeouts, or bad payloads
 * so callers always degrade cleanly to the deterministic rule engine.
 */

export function getConfiguredLLMProvider() {
  if (typeof process === 'undefined' || !process.env) return null;
  if (process.env.ANTHROPIC_API_KEY) {
    return {
      provider: 'anthropic',
      apiKey: process.env.ANTHROPIC_API_KEY,
      model: process.env.ANTHROPIC_MODEL || 'claude-3-5-haiku-latest'
    };
  }
  if (process.env.OPENAI_API_KEY) {
    return {
      provider: 'openai',
      apiKey: process.env.OPENAI_API_KEY,
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini'
    };
  }
  if (process.env.GROQ_API_KEY) {
    return {
      provider: 'groq',
      apiKey: process.env.GROQ_API_KEY,
      model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile'
    };
  }
  return null;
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

export async function callLLM({
  systemPrompt = '',
  userPrompt = '',
  messages = null,
  jsonMode = false,
  temperature = 0.2,
  maxTokens = 1400,
  timeoutMs = 12000
} = {}) {
  const cfg = getConfiguredLLMProvider();
  if (!cfg) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const chatMessages = Array.isArray(messages) && messages.length > 0
    ? messages
    : [{ role: 'user', content: userPrompt }];

  try {
    if (cfg.provider === 'anthropic') {
      const anthropicMsgs = chatMessages
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .map((m) => ({ role: m.role, content: String(m.content || '') }));

      const resp = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': cfg.apiKey,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: cfg.model,
          max_tokens: maxTokens,
          temperature,
          system: systemPrompt,
          messages: anthropicMsgs
        })
      });

      if (!resp.ok) return null;
      const data = await resp.json();
      const text = (data?.content || [])
        .filter((b) => b.type === 'text')
        .map((b) => b.text)
        .join('\n')
        .trim();
      if (!text) return null;
      return { provider: 'anthropic', model: cfg.model, text, json: jsonMode ? extractJSON(text) : null };
    }

    const endpoint =
      cfg.provider === 'groq'
        ? 'https://api.groq.com/openai/v1/chat/completions'
        : 'https://api.openai.com/v1/chat/completions';

    const payload = {
      model: cfg.model,
      temperature,
      max_tokens: maxTokens,
      messages: [
        ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
        ...chatMessages
      ]
    };
    if (jsonMode && cfg.provider === 'openai') {
      payload.response_format = { type: 'json_object' };
    }

    const resp = await fetch(endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.apiKey}`
      },
      body: JSON.stringify(payload)
    });

    if (!resp.ok) return null;
    const data = await resp.json();
    const text = String(data?.choices?.[0]?.message?.content || '').trim();
    if (!text) return null;
    return { provider: cfg.provider, model: cfg.model, text, json: jsonMode ? extractJSON(text) : null };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
