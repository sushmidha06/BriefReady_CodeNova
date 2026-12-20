<template>
  <header
    class="no-print h-14 shrink-0 border-b border-white/10 bg-[#030407]/90 backdrop-blur-xl px-4 sm:px-6 flex items-center justify-between gap-4"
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

      <h2 class="text-sm font-grotesk font-bold text-white truncate">{{ pageTitle }}</h2>
    </div>

    <div class="flex items-center gap-2.5">
      <button
        type="button"
        @click="$emit('openLanding')"
        class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/15 bg-white/[0.03] text-xs font-medium text-[#B8C7E8] hover:border-[#D4FF24] hover:text-[#D4FF24] transition-colors"
        title="Return to Main Page"
      >
        <Sparkles class="w-3.5 h-3.5 text-[#D4FF24]" />
        <span class="hidden md:inline">Main Page</span>
      </button>

      <button
        type="button"
        @click="$emit('openChat')"
        class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#1558C9]/60 bg-[#1558C9]/15 text-xs font-medium text-[#CFE0FF] hover:border-[#D4FF24] hover:text-[#D4FF24] transition-colors"
      >
        <Bot class="w-3.5 h-3.5 text-[#93B8FF]" />
        <span class="hidden sm:inline">AI Copilot</span>
      </button>

      <button
        v-if="hasAnalysis"
        type="button"
        @click="$emit('openExport')"
        class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-white/15 bg-white/[0.03] text-xs font-medium text-[#DCE7FF] hover:border-[#D4FF24] hover:text-[#D4FF24] transition-colors"
      >
        <Download class="w-3.5 h-3.5" />
        <span class="hidden sm:inline">Export</span>
      </button>

      <button
        type="button"
        @click="ws.setModule('clarify')"
        class="lime-btn inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider"
      >
        <Plus class="w-3.5 h-3.5" />
        New Client Request
      </button>
    </div>
  </header>
</template>

<script setup>
import { computed } from 'vue';
import { Bot, Download, Menu, Plus, Sparkles } from 'lucide-vue-next';
import { useWorkspaceStore } from '@/stores/workspaceStore';

defineProps({
  hasAnalysis: { type: Boolean, default: false }
});

defineEmits(['openExport', 'openChat', 'toggleMobile', 'openLanding']);

const ws = useWorkspaceStore();

const TITLE_MAP = {
  home: 'Home Dashboard',
  projects: 'My Projects',
  tasks: 'Tasks & To-Do',
  calendar: 'Calendar & Schedule',
  clients: 'Clients',
  documents: 'Documents & Knowledge',
  clarify: 'Analyze Client Request',
  briefs: 'Project Briefs',
  'clarification-agent': 'Clarification Agent',
  'scope-change': 'Scope Change Tracker',
  readiness: 'Risk & Readiness',
  traceability: 'Requirement Traceability',
  email: 'Email Inbox',
  messages: 'Messages',
  meetings: 'Meeting Notes',
  'follow-ups': 'Follow-ups',
  automations: 'Automation Center',
  activity: 'Activity History',
  reports: 'Reports',
  integrations: 'Connected Apps & Integrations'
};

const pageTitle = computed(() => TITLE_MAP[ws.activeModule] || 'BriefReady');
</script>
