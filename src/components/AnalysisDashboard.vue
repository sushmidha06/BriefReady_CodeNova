<template>
  <section id="dashboard" v-if="store.hasAnalysis" class="max-w-7xl mx-auto px-4 sm:px-6 pb-16 space-y-8">
    <!-- Top Telemetry Row: 3D Readiness Core + Summary Cards -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      <div class="lg:col-span-4">
        <ReadinessOrb3D
          :score="store.readinessScore"
          :status="store.readinessStatus"
        />
      </div>

      <div class="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-4">
        <TiltCard3D accent="lime" class="h-full">
          <div class="p-5 flex flex-col justify-between h-full">
            <span class="text-[10px] font-mono-code uppercase tracking-wider text-[#D4FF24]">
              Confirmed Facts
            </span>
            <div class="text-3xl font-grotesk font-bold text-white mt-3">
              {{ store.analysis.confirmed.filter((c) => c.userStatus !== 'rejected').length }}
            </div>
            <span class="text-[11px] text-[#93A0C0] mt-1">Verbatim evidence attached</span>
          </div>
        </TiltCard3D>

        <TiltCard3D accent="cobalt" class="h-full">
          <div class="p-5 flex flex-col justify-between h-full">
            <span class="text-[10px] font-mono-code uppercase tracking-wider text-[#93B8FF]">
              Unclear Wording
            </span>
            <div class="text-3xl font-grotesk font-bold text-white mt-3">
              {{ store.analysis.unclear.filter((u) => u.userStatus === 'pending').length }}
            </div>
            <span class="text-[11px] text-[#93A0C0] mt-1">Ambiguous phrases flagged</span>
          </div>
        </TiltCard3D>

        <TiltCard3D accent="cobalt" class="h-full">
          <div class="p-5 flex flex-col justify-between h-full">
            <span class="text-[10px] font-mono-code uppercase tracking-wider text-[#FF8FA3]">
              Missing Decisions
            </span>
            <div class="text-3xl font-grotesk font-bold text-white mt-3">
              {{ store.analysis.missing.filter((m) => m.userStatus === 'missing').length }}
            </div>
            <span class="text-[11px] text-[#93A0C0] mt-1">Gaps marked explicitly</span>
          </div>
        </TiltCard3D>

        <TiltCard3D accent="lime" class="h-full">
          <div class="p-5 flex flex-col justify-between h-full">
            <span class="text-[10px] font-mono-code uppercase tracking-wider text-[#D4FF24]">
              Quote Integrity
            </span>
            <div class="text-3xl font-grotesk font-bold text-[#D4FF24] mt-3">
              100%
            </div>
            <span class="text-[11px] text-[#93A0C0] mt-1">
              {{ store.analysis.quoteGuard.rejectedCount }} rejected by Guard
            </span>
          </div>
        </TiltCard3D>
      </div>
    </div>

    <!-- Navigation Tabs + Export Trigger -->
    <div class="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-3">
      <div class="flex flex-wrap gap-2" role="tablist" aria-label="BriefReady Workspace Sections">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          role="tab"
          :aria-selected="store.activeTab === tab.id"
          type="button"
          @click="store.activeTab = tab.id"
          class="px-4 py-2 rounded-full text-xs font-medium transition-all flex items-center gap-2 border"
          :class="
            store.activeTab === tab.id
              ? 'bg-[#D4FF24] text-[#030407] border-[#D4FF24] font-bold shadow-[0_0_20px_rgba(212,255,36,0.28)]'
              : 'bg-[#080B14] text-[#B8C7E8] border-white/10 hover:border-[#1558C9]'
          "
        >
          <component :is="tab.icon" class="w-3.5 h-3.5" />
          {{ tab.label }}
          <span
            v-if="tab.badge > 0"
            class="px-1.5 py-0.2 rounded-full text-[10px] font-mono-code"
            :class="store.activeTab === tab.id ? 'bg-[#030407]/20 text-[#030407]' : 'bg-[#1558C9]/30 text-white'"
          >
            {{ tab.badge }}
          </span>
        </button>
      </div>

      <button
        type="button"
        @click="$emit('openExport')"
        class="inline-flex items-center gap-2 px-5 py-2 rounded-full border border-[#1558C9]/60 bg-[#1558C9]/15 text-xs font-medium text-white hover:border-[#D4FF24] hover:text-[#D4FF24] transition-colors"
      >
        <Download class="w-3.5 h-3.5" />
        Copy / Export Brief
      </button>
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
  </section>
</template>

<script setup>
import { computed } from 'vue';
import {
  ArrowLeftRight,
  Bot,
  Download,
  FileEdit,
  GitBranch,
  Layers,
  Link2,
  ShieldAlert,
  Sparkles
} from 'lucide-vue-next';
import { useBriefStore } from '@/stores/briefStore';
import ReadinessOrb3D from './ReadinessOrb3D.vue';
import TiltCard3D from './TiltCard3D.vue';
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

const tabs = computed(() => [
  {
    id: 'classifications',
    label: 'Evidence Labels',
    icon: Layers,
    badge:
      (store.analysis?.confirmed.length || 0) +
      (store.analysis?.unclear.length || 0) +
      (store.analysis?.missing.length || 0)
  },
  {
    id: 'brief',
    label: 'Draft Brief & Checklist',
    icon: FileEdit,
    badge: store.analysis?.brief.deliverables.length || 0
  },
  {
    id: 'agent',
    label: 'Clarification Agent',
    icon: Bot,
    badge: store.pendingQuestions.length
  },
  {
    id: 'risks',
    label: 'Conflicts & Creep',
    icon: ShieldAlert,
    badge:
      (store.analysis?.conflicts.length || 0) + (store.analysis?.scopeWarnings.length || 0)
  },
  {
    id: 'traceability',
    label: '3D Traceability',
    icon: GitBranch,
    badge: 0
  },
  {
    id: 'dependencies',
    label: 'Dependencies',
    icon: Link2,
    badge: store.analysis?.dependencies.length || 0
  },
  {
    id: 'scopeChange',
    label: 'Scope Change Tracker',
    icon: ArrowLeftRight,
    badge: 0
  },
  {
    id: 'futureScope',
    label: 'Client Link & Tools',
    icon: Sparkles,
    badge: 0
  }
]);
</script>
