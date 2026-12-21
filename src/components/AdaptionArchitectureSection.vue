<template>
  <section
    id="adaption-architecture"
    class="relative overflow-hidden border-b border-white/10 bg-[#030407] py-16 lg:py-20"
  >
    <div class="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
      <!-- Header -->
      <div class="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div class="space-y-2 max-w-3xl">
          <div class="flex items-center gap-2.5">
            <span class="h-[1px] w-7 bg-[#BFE268]"></span>
            <span class="text-[11px] font-mono-code uppercase tracking-[0.22em] text-[#BFE268]">
              BriefReady Architecture • Adaption (Tanglish Model)
            </span>
          </div>
          <h2 class="text-2xl sm:text-3xl font-grotesk font-bold text-white">
            Adaption LoRA Pipeline + Evidence-Guarded Live Flow
          </h2>
          <p class="text-xs sm:text-sm text-[#93A0C0]">
            Offline training lane via <strong class="text-white">Adaption (Adaptive Data → Together AI LoRA)</strong> feeds the live request flow through <code class="text-[#BFE268]">shared/llm.js</code> with Anthropic/OpenAI fallback, Zod validation, and verbatim Quote Guard.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <span
            class="px-3.5 py-1.5 rounded-full text-[11px] font-mono-code border"
            :class="
              health.adaptionConfigured
                ? 'bg-[#BFE268]/15 border-[#BFE268]/60 text-[#BFE268]'
                : 'bg-[#1558C9]/15 border-[#1558C9]/50 text-[#93B8FF]'
            "
          >
            {{
              health.adaptionConfigured
                ? `Adaption Live (${health.primaryProvider})`
                : 'Planned Live LoRA • Rule Baseline + Fallback Active'
            }}
          </span>

          <button
            type="button"
            @click="$emit('testTanglish')"
            class="lime-btn inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wider"
          >
            Test Tanglish Demo
            <ArrowRight class="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <!-- LANE 1: OFFLINE TANGLISH MODEL TRAINING (ADAPTION) -->
      <div class="rounded-3xl bg-[#070C14] border border-[#BFE268]/35 p-5 sm:p-6 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-[11px] font-mono-code uppercase tracking-[0.2em] text-[#BFE268]">
            Offline: Tanglish Model Training (Adaption, credits)
          </span>
          <span class="text-[11px] font-mono-code text-[#7D8FB8]">
            Serves tuned LoRA model → shared/llm.js
          </span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div
            v-for="stage in offlineStages"
            :key="stage.step"
            class="p-4 rounded-2xl border space-y-1.5"
            :class="
              stage.highlight
                ? 'bg-[#BFE268]/10 border-[#BFE268]/60'
                : 'bg-[#030407] border-white/15'
            "
          >
            <div class="text-xs font-grotesk font-bold text-white">
              {{ stage.step }}
            </div>
            <ul class="space-y-1 text-[11px] text-[#A8B4D4] leading-snug">
              <li v-for="line in stage.lines" :key="line">{{ line }}</li>
            </ul>
          </div>
        </div>
      </div>

      <!-- LANE 2: ONLINE LIVE REQUEST FLOW (VERCEL SERVERLESS) -->
      <div class="rounded-3xl bg-[#060914] border border-[#1558C9]/50 p-5 sm:p-6 space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-[11px] font-mono-code uppercase tracking-[0.2em] text-[#93B8FF]">
            Online: Live Request Flow (Vercel Serverless)
          </span>
          <span class="text-[11px] font-mono-code text-[#7D8FB8]">
            Solid = Request Path • Baseline Always Runs • Zod + Quote Guard Enforce Safety
          </span>
        </div>

        <!-- Row 1: Browser -> Guards -> /api/analyse -> LLM Wrapper -> Tuned Model Endpoint -->
        <div class="grid grid-cols-1 md:grid-cols-5 gap-3">
          <div
            v-for="node in onlineRow1"
            :key="node.title"
            class="p-4 rounded-2xl border space-y-1.5"
            :class="
              node.accent === 'lime'
                ? 'bg-[#BFE268]/12 border-[#BFE268]'
                : 'bg-[#030407] border-[#1558C9]/40'
            "
          >
            <div
              class="text-xs font-grotesk font-bold"
              :class="node.accent === 'lime' ? 'text-[#BFE268]' : 'text-white'"
            >
              {{ node.title }}
            </div>
            <ul class="space-y-1 text-[11px] text-[#A8B4D4] leading-snug">
              <li v-for="line in node.lines" :key="line">{{ line }}</li>
            </ul>
          </div>
        </div>

        <!-- Row 2: Review & Export <- Brief Builder <- Evidence Quote Guard <- Zod Validation -->
        <div class="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div
            v-for="node in onlineRow2"
            :key="node.title"
            class="p-4 rounded-2xl border space-y-1.5"
            :class="
              node.strict
                ? 'bg-[#081024] border-[#4B8BFF]'
                : 'bg-[#030407] border-[#1558C9]/40'
            "
          >
            <div class="text-xs font-grotesk font-bold text-white">
              {{ node.title }}
            </div>
            <ul class="space-y-1 text-[11px] text-[#A8B4D4] leading-snug">
              <li v-for="line in node.lines" :key="line">{{ line }}</li>
            </ul>
          </div>
        </div>

        <!-- Trust Rules & Privacy Strip -->
        <div class="p-4 rounded-2xl bg-[#030407] border border-white/10 text-xs text-[#A8B4D4] space-y-1.5">
          <div>
            <strong class="text-white">Trust rules:</strong> The model can help read a request but cannot invent one. Verbatim quote checks run in code against the original text, not only in the prompt.
          </div>
          <div>
            <strong class="text-white">Privacy:</strong> Accounts are optional; pasted requests are analysed statelessly and never stored. If you sign in, your workspace is saved to your account and can be deleted at any time. Guests stay on-device only; rate limiter keeps only expiring hashed-IP counters, and training exports use anonymised/consented requests.
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { onMounted, reactive } from 'vue';
import { ArrowRight } from 'lucide-vue-next';

defineEmits(['testTanglish']);

const health = reactive({
  adaptionConfigured: false,
  primaryProvider: 'rule-engine'
});

const offlineStages = [
  {
    step: '1. Tanglish Dataset',
    lines: [
      'Anonymised / consented requests',
      'Tanglish + Tamil + English',
      'Labelled: points, vague terms, gaps'
    ]
  },
  {
    step: '2. Adaption: Adaptive Data',
    highlight: true,
    lines: [
      'Clean & de-duplicate samples',
      'Synthetic Tanglish evolution',
      'Quality & verbatim-quote checks'
    ]
  },
  {
    step: '3. Fine-tune (via Adaption)',
    highlight: true,
    lines: [
      'LoRA on compact base model',
      'Runs on Together AI infra',
      'Win rate / loss & cost estimate'
    ]
  },
  {
    step: '4. Evaluate',
    lines: [
      '20-request benchmark set',
      'Coverage & false-Confirmed',
      'Quote accuracy vs rules baseline'
    ]
  },
  {
    step: '5. Deploy Model',
    lines: [
      'Hosted Together AI inference endpoint',
      'Or export weights to Hugging Face Hub',
      'Feeds shared/llm.js wrapper'
    ]
  }
];

const onlineRow1 = [
  {
    title: 'Browser (Vue 3 + Pinia)',
    lines: [
      'Paste request, screenshot, doc, or voice',
      'Tanglish / Tamil / English',
      'Original text always stays visible'
    ]
  },
  {
    title: 'Request Guards',
    lines: [
      'Honeypot & min submit time',
      'Hashed-IP rate limit (Upstash KV)',
      'Length + Zod schema checks'
    ]
  },
  {
    title: '/api/analyse',
    lines: [
      'Rule engine baseline (always runs)',
      'Dates & vague terms (incl. Tanglish)',
      'Required planning decisions'
    ]
  },
  {
    title: 'LLM Wrapper (shared/llm.js)',
    accent: 'lime',
    lines: [
      'Primary: Adaption-tuned Tanglish model',
      'Fallback: Groq (free tier)',
      'Graceful degradation if unconfigured'
    ]
  },
  {
    title: 'Tuned Model Endpoint',
    lines: [
      'Reads text strictly as DATA only',
      'Returns structured JSON',
      'Points, labels & verbatim quotes'
    ]
  }
];

const onlineRow2 = [
  {
    title: '← Zod Validation',
    strict: true,
    lines: [
      'Validates output BEFORE merging',
      'Malformed LLM JSON is rejected',
      'Rule baseline used & user informed'
    ]
  },
  {
    title: '← Evidence Quote Guard',
    strict: true,
    lines: [
      'Every quote must exist verbatim',
      'Checked against ORIGINAL input in code',
      'Unverified claims dropped safely'
    ]
  },
  {
    title: '← Brief Builder',
    lines: [
      'Confirmed / Unclear / Missing',
      'Draft brief & checklist',
      'Ranked questions & readiness score'
    ]
  },
  {
    title: '← Review & Export',
    lines: [
      'User edits, copies or emails brief',
      'Scope diff tracker & dependencies',
      'Drafts & auto-save stay in browser'
    ]
  }
];

onMounted(async () => {
  try {
    const res = await fetch('/api/health');
    if (res.ok) {
      const data = await res.json();
      health.adaptionConfigured = Boolean(data.adaptionConfigured);
      health.primaryProvider = data.primaryProvider || 'rule-engine';
    }
  } catch {
    /* ignore offline health probe */
  }
});
</script>
