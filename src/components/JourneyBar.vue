<template>
  <div class="sticky top-0 z-20 bg-[#030407]/92 backdrop-blur-md border-b border-white/10 no-print">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 py-3">
      <ol class="flex items-stretch gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist" aria-label="Client request steps">
        <li v-for="(step, i) in steps" :key="step.key" class="flex items-center gap-1 flex-none sm:flex-1 sm:min-w-[132px] sm:last:flex-none">
          <button
            type="button"
            role="tab"
            :aria-selected="step.active"
            :aria-disabled="step.disabled"
            :disabled="step.disabled"
            :title="step.disabled ? 'Analyze a request first' : step.hint"
            @click="go(step)"
            class="group flex w-full min-w-0 items-center gap-2 rounded-xl border px-2 sm:px-2.5 py-2 text-left transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
            :class="
              step.active
                ? 'border-[#BFE268]/70 bg-[#BFE268]/10'
                : 'border-white/10 bg-white/[0.02] hover:border-white/25'
            "
          >
            <span
              class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
              :class="
                step.done
                  ? 'bg-[#BFE268] text-[#030407]'
                  : step.active
                    ? 'bg-[#BFE268] text-[#030407]'
                    : 'bg-white/10 text-[#B8C7E8]'
              "
            >
              <Check v-if="step.done && !step.active" class="h-3.5 w-3.5" aria-hidden="true" />
              <span v-else>{{ step.n }}</span>
            </span>
            <span class="min-w-0 flex-1" :class="step.active ? '' : 'hidden sm:block'">
              <span class="block truncate text-xs font-semibold leading-tight" :class="step.active ? 'text-white' : 'text-[#DCE7FF]'">
                {{ step.label }}
              </span>
              <span class="hidden 2xl:block truncate text-[10px] leading-tight text-[#93A0C0] mt-0.5">{{ step.hint }}</span>
            </span>
            <span
              v-if="step.badge > 0"
              class="ml-0.5 rounded-full bg-[#1558C9]/40 px-1.5 text-[10px] font-mono-code text-white"
              :aria-label="`${step.badge} items`"
            >
              {{ step.badge }}
            </span>
          </button>
          <ChevronRight v-if="i < steps.length - 1" class="h-4 w-4 shrink-0 text-white/25" aria-hidden="true" />
        </li>
      </ol>

      <div v-if="store.hasAnalysis" class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#93A0C0]">
        <span>Also useful:</span>
        <button
          v-for="extra in extras"
          :key="extra.tab"
          type="button"
          @click="store.activeTab = extra.tab"
          class="rounded-full border px-2.5 py-0.5 transition-colors"
          :class="
            store.activeTab === extra.tab
              ? 'border-[#BFE268]/70 text-[#BFE268]'
              : 'border-white/10 text-[#B8C7E8] hover:border-white/30 hover:text-white'
          "
        >
          {{ extra.label }}<span v-if="extra.badge > 0" class="ml-1 font-mono-code text-[#93B8FF]">{{ extra.badge }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { Check, ChevronRight } from 'lucide-vue-next';
import { useBriefStore } from '@/stores/briefStore';

const store = useBriefStore();

// Same tab ids and store state as before; only the order and wording follow the freelancer's journey.
const steps = computed(() => {
  const a = store.analysis;
  const has = store.hasAnalysis;
  const questions = a?.questions || [];
  const list = [
    { key: 'paste', n: 1, label: 'Paste request', hint: 'Add the client message', tab: null, badge: 0, done: has },
    {
      key: 'classifications',
      n: 2,
      label: 'Review',
      hint: 'Confirmed, unclear, missing',
      tab: 'classifications',
      badge: (a?.confirmed.length || 0) + (a?.unclear.length || 0) + (a?.missing.length || 0)
    },
    {
      key: 'agent',
      n: 3,
      label: 'Ask client',
      hint: 'Questions to send',
      tab: 'agent',
      badge: store.pendingQuestions.length,
      done: has && questions.length > 0 && store.pendingQuestions.length === 0
    },
    { key: 'brief', n: 4, label: 'Brief & quote', hint: 'Edit and export the brief', tab: 'brief', badge: a?.brief.deliverables.length || 0 },
    {
      key: 'risks',
      n: 5,
      label: 'Risks',
      hint: 'Conflicts and scope creep',
      tab: 'risks',
      badge: (a?.conflicts.length || 0) + (a?.scopeWarnings.length || 0)
    },
    { key: 'scopeChange', n: 6, label: 'Track changes', hint: 'Compare the client reply', tab: 'scopeChange', badge: 0 }
  ];
  return list.map((s) => ({
    ...s,
    done: Boolean(s.done),
    disabled: s.tab !== null && !has,
    active: s.tab === null ? !has : has && store.activeTab === s.tab
  }));
});

const extras = computed(() => [
  { tab: 'dependencies', label: 'Dependencies', badge: store.analysis?.dependencies.length || 0 },
  { tab: 'traceability', label: '3D map', badge: 0 },
  { tab: 'futureScope', label: 'Share with client', badge: 0 }
]);

function go(step) {
  if (step.disabled) return;
  if (step.tab === null) {
    document.getElementById('workspace-hub')?.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  store.activeTab = step.tab;
  document.getElementById('dashboard')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
</script>
