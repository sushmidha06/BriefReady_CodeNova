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

    <div class="flex items-center gap-2">
      <button
        v-if="!ws.authUser"
        type="button"
        @click="$emit('openAuth', 'login')"
        class="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/15 bg-white/[0.03] text-xs font-medium text-[#CFE0FF] hover:border-[#4B8BFF] transition-colors"
      >
        <LogIn class="w-3.5 h-3.5 text-[#93B8FF]" />
        Sign In
      </button>
      <div
        v-else
        class="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#1558C9]/50 bg-[#1558C9]/15 text-xs text-[#DCE7FF]"
      >
        <span class="truncate max-w-[110px]">{{ ws.authUser.name }}</span>
        <button type="button" @click="ws.signOut()" class="text-[#93A0C0] hover:text-[#FFB3C0]" title="Sign Out">
          <LogOut class="w-3 h-3" />
        </button>
      </div>

      <button
        type="button"
        @click="$emit('openLanding')"
        class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/15 bg-white/[0.03] text-xs font-medium text-[#B8C7E8] hover:border-[#BFE268] hover:text-[#BFE268] transition-colors"
        title="Return to Main Page"
      >
        <Sparkles class="w-3.5 h-3.5 text-[#BFE268]" />
        <span class="hidden md:inline">Main Page</span>
      </button>

      <button
        v-if="hasAnalysis"
        type="button"
        @click="$emit('openExport')"
        class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-white/15 bg-white/[0.03] text-xs font-medium text-[#DCE7FF] hover:border-[#BFE268] hover:text-[#BFE268] transition-colors"
      >
        <Download class="w-3.5 h-3.5" />
        <span class="hidden sm:inline">Export</span>
      </button>

      <button
        type="button"
        @click="ws.setModule('clarify')"
        class="lime-btn shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider"
      >
        <Plus class="w-3.5 h-3.5" />
        <span class="hidden sm:inline">New Client Request</span>
        <span class="sm:hidden">New Brief</span>
      </button>
    </div>
  </header>
</template>

<script setup>
import { computed } from 'vue';
import { Download, LogIn, LogOut, Menu, Plus, Sparkles } from 'lucide-vue-next';
import { useWorkspaceStore } from '@/stores/workspaceStore';

defineProps({
  hasAnalysis: { type: Boolean, default: false }
});

defineEmits(['openExport', 'toggleMobile', 'openLanding', 'openAuth']);

const ws = useWorkspaceStore();

const TITLE_MAP = {
  clarify: 'Analyze Request',
  'clarification-agent': 'Ask Client',
  home: 'Dashboard',
  projects: 'Projects & Tasks',
  tasks: 'Projects & Tasks',
  calendar: 'Calendar',
  clients: 'Clients',
  documents: 'Documents',
  briefs: 'Saved Briefs',
  'scope-change': 'Scope Diff',
  readiness: 'Risk Score',
  traceability: '3D Map',
  email: 'Email Inbox',
  messages: 'Chat Threads',
  meetings: 'Meetings',
  'follow-ups': 'Follow-ups',
  automations: 'Automations',
  activity: 'Activity',
  reports: 'Reports',
  integrations: 'Integrations'
};

const pageTitle = computed(() => TITLE_MAP[ws.activeModule] || 'BriefReady');
</script>
