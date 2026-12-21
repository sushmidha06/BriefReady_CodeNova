<template>
  <section id="dashboard" v-if="store.hasAnalysis" class="scroll-mt-28 max-w-7xl mx-auto px-4 sm:px-6 pb-16 space-y-8">
    <!-- Where you stand: plain-English status + the one thing to do next -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      <div class="lg:col-span-4">
        <ReadinessOrb3D :score="store.readinessScore" :status="store.readinessStatus" />
      </div>

      <div class="lg:col-span-8 rounded-2xl bg-[#080C18] border border-white/10 p-6 flex flex-col justify-between gap-5">
        <div>
          <div class="text-[10px] font-mono-code uppercase tracking-[0.18em] text-[#93A0C0]">Where you stand</div>
          <h2 class="mt-1 text-xl sm:text-2xl font-grotesk font-bold text-white">{{ headline }}</h2>
          <p class="mt-1.5 text-sm text-[#B8C7E8]">{{ guidance }}</p>
        </div>

        <ul class="flex flex-wrap gap-2" aria-label="Summary counts">
          <li class="rounded-full border border-[#BFE268]/40 bg-[#BFE268]/10 px-3 py-1 text-xs text-[#E6F5B5]">
            <strong class="font-bold">{{ counts.confirmed }}</strong> confirmed
          </li>
          <li class="rounded-full border border-[#4B8BFF]/40 bg-[#1558C9]/15 px-3 py-1 text-xs text-[#CFE0FF]">
            <strong class="font-bold">{{ counts.unclear }}</strong> unclear
          </li>
          <li class="rounded-full border border-[#FF4D6D]/40 bg-[#FF4D6D]/10 px-3 py-1 text-xs text-[#FFC2CD]">
            <strong class="font-bold">{{ counts.missing }}</strong> missing
          </li>
          <li class="rounded-full border border-white/15 bg-white/[0.03] px-3 py-1 text-xs text-[#B8C7E8]" title="Quotes found word-for-word in the client message">
            Quotes checked: <strong class="font-bold text-white">{{ quoteIntegrity }}%</strong>
          </li>
        </ul>

        <div class="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            @click="goTo(primaryAction.tab)"
            class="lime-btn inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold uppercase tracking-wider"
          >
            {{ primaryAction.label }}
            <ArrowRight class="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            @click="saveCurrentBrief"
            class="rounded-full border border-white/15 bg-transparent px-4 py-2.5 text-xs font-medium text-[#DCE7FF] hover:border-[#BFE268] hover:text-[#BFE268] transition-colors"
          >
            {{ briefSaved ? 'Saved ✓' : 'Save brief' }}
          </button>
          <button
            type="button"
            @click="$emit('openExport')"
            class="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-transparent px-4 py-2.5 text-xs font-medium text-[#DCE7FF] hover:border-[#BFE268] hover:text-[#BFE268] transition-colors"
          >
            <Download class="h-3.5 w-3.5" aria-hidden="true" />
            Export
          </button>
        </div>
      </div>
    </div>

    <!-- Engine Mode & Zod Rejection Disclosure -->
    <div
      v-if="store.analysis.engine?.fallbackNotice"
      role="status"
      class="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-400/40 text-xs text-amber-200 flex items-center justify-between gap-3"
    >
      <span>{{ store.analysis.engine.fallbackNotice }}</span>
      <span class="font-mono-code text-[10px] uppercase shrink-0">Zod Fallback</span>
    </div>

    <!-- Active Panel -->
    <div>
      <ClassificationBoard v-if="store.activeTab === 'classifications'" />
      <BriefEditor v-else-if="store.activeTab === 'brief'" />
      <ClarificationAgent v-else-if="store.activeTab === 'agent'" />
      <ConflictsAndWarnings v-else-if="store.activeTab === 'risks'" />
      <TraceabilityMatrix v-else-if="store.activeTab === 'traceability'" />
      <DependenciesPanel v-else-if="store.activeTab === 'dependencies'" />
      <ScopeChangeTracker v-else-if="store.activeTab === 'scopeChange'" />
      <FutureScopePanel v-else-if="store.activeTab === 'futureScope'" @preview-client="$emit('previewClient')" />
    </div>

    <!-- Next step -->
    <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#080C18] px-5 py-4">
      <p class="text-sm text-[#B8C7E8]">
        <span class="mr-1.5 text-[#93A0C0]">Next:</span>
        <strong class="text-white">{{ nextStep.title }}</strong>
        <span class="hidden sm:inline"> — {{ nextStep.hint }}</span>
      </p>
      <button
        type="button"
        @click="nextStep.tab ? goTo(nextStep.tab) : $emit('openExport')"
        class="lime-btn inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold uppercase tracking-wider"
      >
        {{ nextStep.cta }}
        <ArrowRight class="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  </section>
</template>

<script setup>
import { computed, ref, defineAsyncComponent } from 'vue';
import { ArrowRight, Download } from 'lucide-vue-next';
import { useBriefStore } from '@/stores/briefStore';
import { useWorkspaceStore } from '@/stores/workspaceStore';
const ReadinessOrb3D = defineAsyncComponent(() => import('./ReadinessOrb3D.vue'));
import ClassificationBoard from './ClassificationBoard.vue';
import BriefEditor from './BriefEditor.vue';
import ClarificationAgent from './ClarificationAgent.vue';
import ConflictsAndWarnings from './ConflictsAndWarnings.vue';
import TraceabilityMatrix from './TraceabilityMatrix.vue';
import DependenciesPanel from './DependenciesPanel.vue';
import ScopeChangeTracker from './ScopeChangeTracker.vue';
import FutureScopePanel from './FutureScopePanel.vue';

defineEmits(['openExport', 'previewClient']);

const store = useBriefStore();
const ws = useWorkspaceStore();
const briefSaved = ref(false);

function saveCurrentBrief() {
  if (!store.analysis) return;
  ws.saveBriefToLibrary({
    analysis: store.analysis,
    requestText: store.requestText,
    clientName: store.projectContext || ws.selectedProject?.clientName || 'Client'
  });
  briefSaved.value = true;
  setTimeout(() => {
    briefSaved.value = false;
  }, 2500);
}

const counts = computed(() => ({
  confirmed: (store.analysis?.confirmed || []).filter((c) => c.userStatus !== 'rejected').length,
  unclear: (store.analysis?.unclear || []).filter((u) => u.userStatus === 'pending').length,
  missing: (store.analysis?.missing || []).filter((m) => m.userStatus === 'missing').length
}));

// Share of checked quotes found verbatim in the client text.
const quoteIntegrity = computed(() => {
  const g = store.analysis?.quoteGuard;
  if (!g || !g.totalQuotesChecked) return 100;
  return Math.round((g.verifiedCount / g.totalQuotesChecked) * 100);
});

const isReady = computed(() => store.readinessStatus === 'Ready to Quote');

const headline = computed(() =>
  isReady.value ? 'Ready to quote' : store.readinessStatus === 'High Scope Risk' ? 'High scope risk: clarify before quoting' : 'Not ready to quote yet'
);

const guidance = computed(() => {
  const open = counts.value.missing + counts.value.unclear;
  const q = store.pendingQuestions.length;
  if (isReady.value) return 'The key decisions are confirmed. Review the brief, then export or send it.';
  if (q > 0) return `${open} decision${open === 1 ? ' is' : 's are'} still open. Send the client ${q} question${q === 1 ? '' : 's'} to settle ${open === 1 ? 'it' : 'them'} before you price this.`;
  return `${open} decision${open === 1 ? ' is' : 's are'} still open. Record the client's answers in Review to raise the score.`;
});

// Journey order (same tab ids as before).
const STEP_ORDER = ['classifications', 'agent', 'brief', 'risks', 'scopeChange'];
const STEP_INFO = {
  classifications: { title: 'Review what the client said', hint: 'check confirmed, unclear and missing points', cta: 'Review' },
  agent: { title: 'Ask the client', hint: 'answer the open questions', cta: 'Ask the client' },
  brief: { title: 'Brief & quote', hint: 'edit the brief and checklist', cta: 'Open brief' },
  risks: { title: 'Check risks', hint: 'conflicts and scope creep', cta: 'Check risks' },
  scopeChange: { title: 'Track changes', hint: 'compare the client reply with this brief', cta: 'Track changes' }
};

const primaryAction = computed(() => {
  const q = store.pendingQuestions.length;
  if (!isReady.value && q > 0) return { tab: 'agent', label: `Ask the client (${q} question${q === 1 ? '' : 's'})` };
  return { tab: 'brief', label: 'Open brief & quote' };
});

const nextStep = computed(() => {
  const i = STEP_ORDER.indexOf(store.activeTab);
  if (i === -1) return { ...STEP_INFO.classifications, tab: 'classifications' };
  if (i === STEP_ORDER.length - 1) {
    return { title: 'Export your brief', hint: 'copy it, print it or share it with the client', cta: 'Export brief', tab: null };
  }
  const tab = STEP_ORDER[i + 1];
  return { ...STEP_INFO[tab], tab };
});

function goTo(tab) {
  store.activeTab = tab;
  document.getElementById('dashboard')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
</script>
