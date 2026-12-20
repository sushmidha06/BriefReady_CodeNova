<template>
  <header
    class="no-print h-16 shrink-0 border-b border-white/10 bg-[#030407]/85 backdrop-blur-xl px-4 sm:px-6 flex items-center justify-between gap-4"
  >
    <div class="flex items-center gap-3 min-w-0">
      <button
        type="button"
        @click="$emit('toggleMobile')"
        class="lg:hidden p-2 rounded-xl border border-white/10 text-[#B8C7E8] hover:text-white"
        aria-label="Open navigation sidebar"
      >
        <Menu class="w-4 h-4" />
      </button>

      <div class="min-w-0">
        <h2 class="text-sm font-grotesk font-bold text-white truncate">{{ pageTitle }}</h2>
        <div class="hidden sm:flex items-center gap-2 text-[10px] font-mono-code text-[#93A0C0]">
          <span class="text-[#D4FF24]">Stage {{ ws.currentLifecycleStageIndex + 1 }}/10:</span>
          <span>{{ currentStageLabel }}</span>
        </div>
      </div>
    </div>

    <div class="flex items-center gap-2.5">
      <button
        type="button"
        @click="$emit('openChat')"
        class="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#1558C9]/60 bg-[#1558C9]/15 text-xs font-medium text-[#CFE0FF] hover:border-[#D4FF24] hover:text-[#D4FF24] transition-colors"
      >
        <Sparkles class="w-3.5 h-3.5 text-[#D4FF24]" />
        <span class="hidden sm:inline">AI Copilot</span>
      </button>

      <button
        v-if="hasAnalysis"
        type="button"
        @click="$emit('openExport')"
        class="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/15 bg-white/[0.03] text-xs font-medium text-[#DCE7FF] hover:border-[#D4FF24] hover:text-[#D4FF24] transition-colors"
      >
        <Download class="w-3.5 h-3.5" />
        <span class="hidden sm:inline">Export Brief</span>
      </button>

      <button
        type="button"
        @click="ws.setModule('clarify')"
        class="lime-btn inline-flex items-center gap-2 px-4 py-2 rounded-full text-[11px] font-bold uppercase tracking-[0.14em]"
      >
        New Brief
        <ArrowRight class="w-3.5 h-3.5" />
      </button>
    </div>
  </header>
</template>

<script setup>
import { computed } from 'vue';
import { ArrowRight, Download, Menu, Sparkles } from 'lucide-vue-next';
import { LIFECYCLE_STAGES, useWorkspaceStore } from '@/stores/workspaceStore';

defineProps({
  hasAnalysis: { type: Boolean, default: false }
});

defineEmits(['openExport', 'openChat', 'toggleMobile']);

const ws = useWorkspaceStore();

const TITLE_MAP = {
  dashboard: 'Workspace Overview',
  clarify: 'BriefReady — Requirement Clarification',
  projects: 'Projects, Tasks & Timeline',
  email: 'AI Email Management Agent',
  calendar: 'Calendar & Scheduling Agent',
  meetings: 'AI Meeting Assistant',
  documents: 'Documents & RAG Knowledge',
  integrations: 'Integrations & OAuth'
};

const pageTitle = computed(() => TITLE_MAP[ws.activeModule] || 'BriefReady');
const currentStageLabel = computed(() => LIFECYCLE_STAGES[ws.currentLifecycleStageIndex] || 'Requirement Clarification');
</script>
