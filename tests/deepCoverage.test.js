import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import {
  analyzeClientRequest,
  analyzeWithRules,
  compareScopeChanges,
  extractDependencies
} from '../shared/analyzer.js';
import { callLLM, extractJSON, getConfiguredLLMProvider } from '../shared/llm.js';
import { generateChatReply } from '../shared/chatbot.js';
import { checkRateLimitAsync, hashIp } from '../server/rateLimit.js';
import { useBriefStore } from '../src/stores/briefStore.js';
import { runEvaluationBenchmark } from '../scripts/run-evaluation.mjs';
import { buildAdaptionTrainingDataset } from '../scripts/export-tanglish-dataset.mjs';

const origEnv = { ...process.env };
const origFetch = globalThis.fetch;

afterEach(() => {
  process.env = { ...origEnv };
  globalThis.fetch = origFetch;
});

describe('Unified LLM Wrapper (Adaption Primary, Groq Free-Tier Fallback) & Deep Extraction', () => {
  it('routes Adaption Tanglish endpoint as primary provider and rejects malformed Zod output before merging', async () => {
    process.env.ADAPTION_API_KEY = 'adaption-test-key';
    process.env.ADAPTION_MODEL = 'tanglish-lora-v1';
    process.env.GROQ_API_KEY = 'gsk-fallback';

    expect(getConfiguredLLMProvider()?.provider).toBe('adaption');

    // Return malformed Zod payload from Adaption -> must be rejected BEFORE merging & user told
    globalThis.fetch = async (url) => {
      if (String(url).includes('api.prod.adaptionlabs.ai')) {
        return {
          ok: true,
          json: async () => ({
            choices: [
              {
                message: {
                  content: JSON.stringify({ confirmed: 'not-a-list', questions: { bad: true } })
                }
              }
            ]
          })
        };
      }
      return { ok: false };
    };

    const invalidRes = await analyzeClientRequest('Website pannanum seekiram with login venum.');
    expect(invalidRes.engine.mode).toBe('rule-engine');
    expect(invalidRes.engine.provider).toBe('adaption');
    expect(invalidRes.engine.fallbackNotice).toMatch(/rejected before merging/i);
    expect(invalidRes.engine.mixedLanguageDetected).toBe(true);

    // Valid Adaption primary falls back automatically to Groq if Adaption endpoint returns 503
    globalThis.fetch = async (url) => {
      if (String(url).includes('api.prod.adaptionlabs.ai')) return { ok: false, status: 503 };
      if (String(url).includes('api.groq.com')) {
        return {
          ok: true,
          json: async () => ({ choices: [{ message: { content: 'Fallback Groq response worked.' } }] })
        };
      }
      return { ok: false };
    };

    const fallbackChat = await callLLM({ systemPrompt: 's', userPrompt: 'hello' });
    expect(fallbackChat?.provider).toBe('groq');
    expect(fallbackChat?.text).toContain('Fallback Groq');

    const tanglishDataset = buildAdaptionTrainingDataset();
    expect(tanglishDataset.length).toBeGreaterThanOrEqual(20);
    expect(tanglishDataset.every((r) => r.meta.quoteVerifiedCount >= 0)).toBe(true);
  });

  it('detects Groq next when Adaption unset, parses fenced JSON, and supports Groq in Copilot & Analyzer', async () => {
    delete process.env.ADAPTION_API_KEY;
    delete process.env.TOGETHER_API_KEY;
    delete process.env.OPENAI_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;
    process.env.GROQ_API_KEY = 'gsk-test-key';

    expect(getConfiguredLLMProvider()?.provider).toBe('groq');
    expect(extractJSON('```json\n{"ok":true}\n```')).toEqual({ ok: true });

    globalThis.fetch = async (url, opts) => {
      if (String(url).includes('api.groq.com')) {
        const body = JSON.parse(opts.body);
        // Deep analysis prompt expects JSON
        if (String(body.messages[0].content).includes('evidence-strict')) {
          return {
            ok: true,
            json: async () => ({
              choices: [
                {
                  message: {
                    content: JSON.stringify({
                    confirmed: [
                      { id: 'c-llm', point: 'GDPR Audit Log', category: 'Compliance', quote: 'audit logs' },
                      { id: 'c-fake', point: 'Blockchain Wallet', category: 'Feature', quote: 'invented text not in input' }
                    ],
                    unclear: [],
                    missing: [],
                    questions: []
                    })
                  }
                }
              ]
            })
          };
        }
        return {
          ok: true,
          json: async () => ({
            choices: [{ message: { content: 'Grounded Groq Copilot answer based on verified quotes.' } }]
          })
        };
      }
      return { ok: false };
    };

    const res = await analyzeClientRequest('Build a portal with audit logs and quick launch.');
    expect(res.engine.mode).toBe('llm-verified');
    expect(res.confirmed.some((c) => c.point === 'GDPR Audit Log')).toBe(true);
    // Hallucinated quote rejected by Quote Guard!
    expect(res.confirmed.some((c) => c.point === 'Blockchain Wallet')).toBe(false);
    expect(res.quoteGuard.rejectedCount).toBeGreaterThanOrEqual(1);

    const chat = await generateChatReply({
      message: 'Summarize client compliance obligations carefully.',
      currentAnalysis: res
    });
    expect(chat.intent).toBe('llm_answer');
    expect(chat.provider).toBe('groq');
    expect(chat.reply).toContain('Groq');
  });

  it('ignores pay-per-use provider keys (Anthropic / OpenAI): only free-tier providers are used', async () => {
    delete process.env.ADAPTION_API_KEY;
    delete process.env.TOGETHER_API_KEY;
    delete process.env.GROQ_API_KEY;
    process.env.ANTHROPIC_API_KEY = 'sk-ant-ignored';
    process.env.OPENAI_API_KEY = 'sk-ignored';
    const called = [];
    globalThis.fetch = async (url) => {
      called.push(String(url));
      return { ok: false, status: 500 };
    };
    expect(getConfiguredLLMProvider()).toBeNull();
    expect(await callLLM({ systemPrompt: 's', userPrompt: 'hi' })).toBeNull();
    expect(called).toHaveLength(0);
  });

  it('degrades cleanly to rule-engine if LLM fails or times out', async () => {
    process.env.GROQ_API_KEY = 'gsk-test-fail';
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.OPENAI_API_KEY;
    globalThis.fetch = async () => ({ ok: false, status: 500 });

    const llmOut = await callLLM({ systemPrompt: 'hi', userPrompt: 'test' });
    expect(llmOut).toBeNull();

    const fallback = await analyzeClientRequest('Build a modern website quickly.');
    expect(fallback.engine.mode).toBe('rule-engine');
    expect(fallback.unclear.length).toBeGreaterThanOrEqual(2);
  });
});

describe('Vague Terms, Tap-to-Answer Chips, Word Diff & Dependencies', () => {
  it('provides tap-to-answer quickOptions for simple, user-friendly, mixed-language, and all missing decisions', () => {
    const simpleReq = analyzeWithRules('Build a simple and user-friendly dashboard quickly.');
    const simpleUnclear = simpleReq.unclear.find((u) => u.quote.toLowerCase() === 'simple');
    const uxUnclear = simpleReq.unclear.find((u) => u.quote.toLowerCase() === 'user-friendly');
    expect(simpleUnclear?.quickOptions.length).toBeGreaterThanOrEqual(2);
    expect(uxUnclear?.quickOptions.length).toBeGreaterThanOrEqual(2);

    // Every generated question should include quickOptions tap chips
    for (const q of simpleReq.questions) {
      expect(Array.isArray(q.quickOptions)).toBe(true);
      expect(q.quickOptions.length).toBeGreaterThanOrEqual(2);
    }

    const mix = analyzeWithRules('Hame kal ek simple-a app banana hai with easy interface.');
    expect(mix.engine.mixedLanguageDetected).toBe(true);
    expect(mix.unclear.some((u) => u.ruleTag === 'mix-urgency')).toBe(true);
  });

  it('detects subtle wording/numeric edits using diffWords in compareScopeChanges', () => {
    const diff = compareScopeChanges(
      'Need a 5 pages website with Stripe payment.',
      'Need a 8 pages website with Stripe payment.'
    );
    expect(diff.textDiff.some((p) => p.removed && p.value.includes('5'))).toBe(true);
    expect(diff.textDiff.some((p) => p.added && p.value.includes('8'))).toBe(true);
    expect(diff.items.length).toBeGreaterThanOrEqual(1);
  });

  it('extracts client deadline-gating dependencies verbatim', () => {
    const deps = extractDependencies(
      'We will provide branding, and final launch depends on our compliance review approval.'
    );
    const gate = deps.find((d) => d.id === 'dep-deadline-gate');
    expect(gate).toBeDefined();
    expect(gate.owner).toBe('Client');
    expect(gate.deadlineCondition).toContain('Target timeline depends directly');
    expect(gate.quote).toBeTruthy();
  });
});

describe('Upstash KV Hashed-IP Rate Limiter, Auto-Save Store & 20-Request Benchmark', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('uses Upstash KV with hashed-IP keys when configured and enforces quota cleanly', async () => {
    process.env.UPSTASH_REDIS_REST_URL = 'https://mock-upstash.upstash.io';
    process.env.UPSTASH_REDIS_REST_TOKEN = 'mock-kv-token';

    let capturedBody = null;
    globalThis.fetch = async (url, opts) => {
      capturedBody = JSON.parse(opts.body);
      return {
        ok: true,
        json: async () => [{ result: 46 }, { result: 1 }]
      };
    };

    const rawIp = '203.0.113.42';
    const rl = await checkRateLimitAsync(rawIp, { maxRequests: 45 });
    expect(rl.backend).toBe('upstash-kv');
    expect(rl.allowed).toBe(false);
    // Must hash the IP — never transmit raw IP in key
    const redisKey = capturedBody[0][1];
    expect(redisKey).toContain(hashIp(rawIp));
    expect(redisKey).not.toContain(rawIp);
  });

  it('supports draft auto-save toggle and updates readiness in Pinia briefStore', () => {
    const store = useBriefStore();
    expect(store.autoSaveEnabled).toBe(true);
    store.requestText = 'Build a 4 pages web portal with login.';
    store.autoSaveActiveDraft();
    expect(store.lastAutoSavedAt).toBeTruthy();

    store.toggleAutoSave();
    expect(store.autoSaveEnabled).toBe(false);
  });

  it('passes all 5 quantitative targets on scripts/run-evaluation.mjs', () => {
    const report = runEvaluationBenchmark();
    expect(report.sampleSize).toBe(20);
    expect(report.quoteAccuracyPct).toBe(100);
    expect(report.missingDecisionCoveragePct).toBeGreaterThanOrEqual(80);
    expect(report.falseConfirmedRatePct).toBeLessThan(5);
    expect(report.readinessAgreementPct).toBeGreaterThanOrEqual(80);
    expect(report.avgTimePerRequestMs).toBeLessThan(1000);
  });
});
