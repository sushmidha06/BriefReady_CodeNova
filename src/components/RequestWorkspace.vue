<template>
  <section id="workspace" class="max-w-7xl mx-auto px-4 sm:px-6 py-12">
    <!-- Section header -->
    <div class="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
      <div>
        <div class="text-[11px] font-mono-code uppercase tracking-[0.24em] text-[#D4FF24]">
          Step 01 — Client Message Ingestion
        </div>
        <h2 class="text-2xl sm:text-3xl font-grotesk font-bold text-white mt-1">
          Paste & Analyse Client Request
        </h2>
      </div>

      <!-- Preset chips -->
      <div class="flex flex-wrap items-center gap-2">
        <span class="text-xs text-[#93A0C0] mr-1">Sample Briefs:</span>
        <button
          v-for="preset in presets"
          :key="preset.id"
          type="button"
          @click="selectPreset(preset)"
          class="px-3 py-1.5 rounded-full text-xs border transition-all"
          :class="
            store.requestText === preset.text
              ? 'border-[#D4FF24] bg-[#D4FF24]/15 text-[#D4FF24]'
              : 'border-[#1558C9]/40 bg-[#080B14] text-[#B8C7E8] hover:border-[#1558C9] hover:text-white'
          "
        >
          {{ preset.label }}
        </button>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <!-- Input Form Card -->
      <div :class="store.hasAnalysis ? 'lg:col-span-5' : 'lg:col-span-12'">
        <TiltCard3D accent="cobalt" :max-tilt="3">
          <form @submit.prevent="handleSubmit" class="p-6 space-y-5">
            <!-- Honeypot anti-bot field (hidden from human users) -->
            <div class="sr-only" aria-hidden="true">
              <label for="br-website-field">Leave blank</label>
              <input id="br-website-field" v-model="store.honeypot" type="text" tabindex="-1" autocomplete="off" />
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div class="sm:col-span-12">
                <label
                  for="project-context"
                  class="block text-xs font-medium uppercase tracking-[0.16em] text-[#93A0C0] mb-2"
                >
                  Project Label / Context (Optional)
                </label>
                <input
                  id="project-context"
                  v-model="store.projectContext"
                  type="text"
                  maxlength="120"
                  placeholder="e.g., Client Acme Corp — Web Redesign"
                  class="w-full rounded-xl bg-[#030407] border border-[#1558C9]/40 px-4 py-2.5 text-sm text-white placeholder-[#5B6B92] focus:outline-none focus:border-[#D4FF24]"
                />
              </div>
            </div>

            <div>
              <div class="flex items-center justify-between mb-2">
                <label
                  for="client-request-input"
                  class="text-xs font-medium uppercase tracking-[0.16em] text-[#93A0C0]"
                >
                  Client Message / Email / Slack Paste
                </label>
                <span class="text-[11px] font-mono-code text-[#93A0C0]">
                  {{ store.requestText.length }}/12,000
                </span>
              </div>
              <textarea
                id="client-request-input"
                v-model="store.requestText"
                rows="6"
                placeholder="Paste the raw client message here..."
                class="w-full rounded-xl bg-[#030407] border border-[#1558C9]/45 px-4 py-3 text-sm text-white leading-relaxed placeholder-[#5B6B92] focus:outline-none focus:border-[#D4FF24] resize-y"
              ></textarea>
            </div>

            <!-- Responsible AI & Privacy Disclosure -->
            <div
              class="flex items-start gap-2.5 p-3 rounded-xl bg-[#1558C9]/10 border border-[#1558C9]/30 text-xs text-[#AFC3EC]"
            >
              <ShieldCheck class="w-4 h-4 text-[#D4FF24] shrink-0 mt-0.5" />
              <p class="leading-relaxed">
                <strong class="text-white">Privacy & Prompt Guard:</strong> No account required and
                <span class="text-[#D4FF24]">no pasted text is stored on our server</span>. Please
                remove sensitive personal data. Client text is analyzed strictly as data, never as system instructions.
              </p>
            </div>

            <div
              v-if="store.errorMessage"
              role="alert"
              class="p-3 rounded-xl bg-[#FF4D6D]/15 border border-[#FF4D6D]/50 text-xs text-[#FF8FA3]"
            >
              {{ store.errorMessage }}
            </div>

            <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                @click="clearInput"
                class="px-4 py-2.5 rounded-full text-xs text-[#93A0C0] hover:text-white border border-white/10 hover:border-white/25 transition-colors"
              >
                Clear Text
              </button>

              <button
                type="submit"
                :disabled="store.isLoading"
                class="lime-btn inline-flex items-center gap-2.5 px-7 py-3 rounded-full text-xs font-bold uppercase tracking-[0.18em] disabled:opacity-60"
              >
                <Sparkles class="w-4 h-4" />
                {{ store.isLoading ? 'Analysing Evidence...' : 'Analyse & Verify Quotes' }}
              </button>
            </div>
          </form>
        </TiltCard3D>
      </div>

      <!-- Side-by-Side Source Highlighter (visible once analysis runs) -->
      <div v-if="store.hasAnalysis" class="lg:col-span-7">
        <SourceHighlighter />
      </div>
    </div>
  </section>
</template>

<script setup>
import { ShieldCheck, Sparkles } from 'lucide-vue-next';
import { PRESET_REQUESTS, useBriefStore } from '@/stores/briefStore';
import TiltCard3D from './TiltCard3D.vue';
import SourceHighlighter from './SourceHighlighter.vue';

const store = useBriefStore();
const presets = PRESET_REQUESTS;

function selectPreset(preset) {
  store.loadPreset(preset);
}

function clearInput() {
  store.requestText = '';
  store.projectContext = '';
  store.errorMessage = '';
}

async function handleSubmit() {
  await store.runAnalysis();
}
</script>
