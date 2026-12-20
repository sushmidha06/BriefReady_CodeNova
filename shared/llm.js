/**
 * Unified Multi-Provider LLM Wrapper for BriefReady
 * Priority order:
 * 1. Adaption (Adaptive Data -> LoRA fine-tuned Tanglish model hosted on Together AI / Hugging Face Hub)
 * 2. Anthropic Messages API (fallback)
 * 3. OpenAI Chat Completions API (fallback)
 * 4. Groq OpenAI-Compatible API (fallback)
 *
 * Reads untrusted client messages strictly as DATA. Returns null cleanly on missing
 * keys, network errors, timeouts, or bad responses so rule-engine baseline always runs.
 */

export function getConfiguredLLMProviders() {
  if (typeof process === 'undefined' || !process.env) return [];
  const providers = [];

  const adaptionKey = process.env.ADAPTION_API_KEY || process.env.TOGETHER_API_KEY;
  if (adaptionKey) {
    providers.push({
      provider: 'adaption',
      apiKey: adaptionKey,
      endpoint:
        process.env.ADAPTION_ENDPOINT ||
        'https://api.together.xyz/v1/chat/completions',
      model:
        process.env.ADAPTION_MODEL ||
        process.env.TOGETHER_MODEL ||
        'meta-llama/Meta-Llama-3.1-8B-Instruct-Turbo'
    });
  }

  if (process.env.ANTHROPIC_API_KEY) {
    providers.push({
      provider: 'anthropic',
      apiKey: process.env.ANTHROPIC_API_KEY,
      model: process.env.ANTHROPIC_MODEL || 'claude-3-5-haiku-latest'
    });
  }

  if (process.env.OPENAI_API_KEY) {
    providers.push({
      provider: 'openai',
      apiKey: process.env.OPENAI_API_KEY,
      endpoint: 'https://api.openai.com/v1/chat/completions',
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini'
    });
  }

  if (process.env.GROQ_API_KEY) {
    providers.push({
      provider: 'groq',
      apiKey: process.env.GROQ_API_KEY,
      endpoint: 'https://api.groq.com/openai/v1/chat/completions',
      model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile'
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
      return {
        provider: cfg.provider,
        model: cfg.model,
        text,
        json: jsonMode ? extractJSON(text) : null
      };
    }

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

    const resp = await fetch(cfg.endpoint, {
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
    return {
      provider: cfg.provider,
      model: cfg.model,
      text,
      json: jsonMode ? extractJSON(text) : null
    };
  } catch {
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
