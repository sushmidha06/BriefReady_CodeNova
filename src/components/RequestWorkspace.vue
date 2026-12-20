<template>
  <section id="workspace" class="max-w-7xl mx-auto px-4 sm:px-6 py-12">
    <!-- Section header -->
    <div class="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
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

    <!-- Team Library & Local Browser Drafts Bar -->
    <div
      class="mb-6 p-4 rounded-2xl bg-[#070B16] border border-[#1558C9]/30 flex flex-wrap items-center justify-between gap-4"
    >
      <div class="flex flex-wrap items-center gap-3">
        <label for="project-type-select" class="text-[11px] font-mono-code uppercase tracking-wider text-[#93B8FF]">
          Team Library:
        </label>
        <select
          id="project-type-select"
          :value="store.projectType"
          @change="(e) => store.setProjectType(e.target.value)"
          class="rounded-xl bg-[#030407] border border-[#1558C9]/45 px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#D4FF24]"
        >
          <option v-for="opt in store.projectTypeOptions" :key="opt.id" :value="opt.id">
            {{ opt.label }}
          </option>
        </select>

        <button
          type="button"
          @click="showTeamLibrary = !showTeamLibrary"
          class="px-3 py-1.5 rounded-full text-[11px] border border-white/15 text-[#DCE7FF] hover:border-[#D4FF24] hover:text-[#D4FF24] transition-colors"
        >
          {{ showTeamLibrary ? 'Hide Team Rules' : `Custom Vague Words (${store.customVagueTerms.length})` }}
        </button>

        <span
          v-if="store.feedbackStats.acceptedCount + store.feedbackStats.rejectedCount > 0"
          class="text-[11px] font-mono-code text-[#D4FF24]"
        >
          Feedback Learned: {{ store.feedbackStats.acceptedCount }} accepted / {{ store.feedbackStats.rejectedCount }} rejected
        </span>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          @click="saveDraft"
          class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs border border-[#1558C9]/50 bg-[#1558C9]/15 text-[#CFE0FF] hover:border-[#D4FF24]"
        >
          <BookmarkPlus class="w-3.5 h-3.5" />
          Save Browser Draft
        </button>

        <button
          v-if="store.savedDrafts.length > 0"
          type="button"
          @click="showDrafts = !showDrafts"
          class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs border border-white/15 text-[#DCE7FF] hover:border-[#D4FF24]"
        >
          <History class="w-3.5 h-3.5" />
          Saved Drafts ({{ store.savedDrafts.length }})
        </button>
      </div>
    </div>

    <!-- Expandable Team Library & Adaptive Learning Drawer -->
    <div
      v-if="showTeamLibrary"
      class="mb-6 p-5 rounded-2xl glass-panel border border-[#1558C9]/45 space-y-4"
    >
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span class="text-[10px] font-mono-code uppercase tracking-[0.2em] text-[#D4FF24]">
            Team Libraries &amp; Adaptive Feedback
          </span>
          <h3 class="text-sm font-grotesk font-semibold text-white">
            Custom Vague-Word Dictionary &amp; Suppressed Rules (Stored Locally in Browser)
          </h3>
        </div>
        <button
          v-if="store.suppressedRuleIds.length > 0"
          type="button"
          @click="store.resetFeedbackLearning()"
          class="text-xs text-[#93B8FF] hover:text-[#D4FF24] underline"
        >
          Reset {{ store.suppressedRuleIds.length }} suppressed rule(s)
        </button>
      </div>

      <form @submit.prevent="addCustomTerm" class="flex flex-wrap gap-2">
        <input
          v-model="newCustomTerm"
          type="text"
          placeholder="Add team vague word (e.g., 'pop', 'elevated', 'world-class')..."
          class="flex-1 min-w-[220px] rounded-xl bg-[#030407] border border-[#1558C9]/45 px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#D4FF24]"
        />
        <button
          type="submit"
          class="lime-btn px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider"
        >
          Add Term
        </button>
      </form>

      <div v-if="store.customVagueTerms.length" class="flex flex-wrap gap-2">
        <span
          v-for="term in store.customVagueTerms"
          :key="term"
          class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs bg-[#1558C9]/20 border border-[#1558C9]/50 text-[#DCE7FF]"
        >
          "{{ term }}"
          <button
            type="button"
            @click="store.removeCustomVagueTerm(term)"
            class="text-[#93A0C0] hover:text-[#FF8FA3]"
            aria-label="Remove custom term"
          >
            ×
          </button>
        </span>
      </div>
    </div>

    <!-- Expandable Browser Drafts List -->
    <div
      v-if="showDrafts && store.savedDrafts.length"
      class="mb-6 p-5 rounded-2xl glass-panel border border-[#D4FF24]/30 space-y-3"
    >
      <div class="text-xs font-mono-code uppercase tracking-wider text-[#D4FF24]">
        Browser-Local Saved Drafts (Zero Server Storage)
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <div
          v-for="d in store.savedDrafts"
          :key="d.id"
          class="p-3.5 rounded-xl bg-[#030407] border border-white/15 flex flex-col justify-between gap-2"
        >
          <div>
            <div class="text-xs font-semibold text-white truncate">{{ d.title }}</div>
            <div class="text-[11px] text-[#93A0C0] line-clamp-2 mt-1">{{ d.requestText }}</div>
          </div>
          <div class="flex items-center justify-between pt-2 border-t border-white/10">
            <button
              type="button"
              @click="store.loadLocalDraft(d); showDrafts = false"
              class="text-xs font-semibold text-[#D4FF24] hover:underline"
            >
              Restore
            </button>
            <button
              type="button"
              @click="store.deleteLocalDraft(d.id)"
              class="text-xs text-[#93A0C0] hover:text-[#FF8FA3]"
            >
              Delete
            </button>
          </div>
        </div>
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
                  Client Message (English or Mixed Tamil / Hindi Chat)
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
                <strong class="text-white">Privacy &amp; Prompt Guard:</strong> No account required and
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

            <div v-if="draftSavedToast" class="text-xs text-[#D4FF24]">
              {{ draftSavedToast }}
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
import { ref } from 'vue';
import { BookmarkPlus, History, ShieldCheck, Sparkles } from 'lucide-vue-next';
import { PRESET_REQUESTS, useBriefStore } from '@/stores/briefStore';
import TiltCard3D from './TiltCard3D.vue';
import SourceHighlighter from './SourceHighlighter.vue';

const store = useBriefStore();
const presets = PRESET_REQUESTS;

const showTeamLibrary = ref(false);
const showDrafts = ref(false);
const newCustomTerm = ref('');
const draftSavedToast = ref('');

function selectPreset(preset) {
  store.loadPreset(preset);
}

function clearInput() {
  store.requestText = '';
  store.projectContext = '';
  store.errorMessage = '';
}

function addCustomTerm() {
  if (!newCustomTerm.value.trim()) return;
  store.addCustomVagueTerm(newCustomTerm.value);
  newCustomTerm.value = '';
}

function saveDraft() {
  store.saveLocalDraft();
  draftSavedToast.value = 'Draft saved locally in your browser.';
  setTimeout(() => { draftSavedToast.value = ''; }, 2200);
}

async function handleSubmit() {
  await store.runAnalysis();
}
</script>
