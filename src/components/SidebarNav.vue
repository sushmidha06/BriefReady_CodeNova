<template>
  <!-- Mobile backdrop -->
  <div
    v-if="mobileOpen"
    class="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
    @click="$emit('closeMobile')"
  ></div>

  <aside
    class="no-print fixed lg:static inset-y-0 left-0 z-50 w-64 shrink-0 flex flex-col border-r border-white/10 bg-[#050812] transition-transform duration-200 lg:translate-x-0"
    :class="mobileOpen ? 'translate-x-0' : '-translate-x-full'"
  >
    <!-- Brand Logo -->
    <div class="h-16 px-5 border-b border-white/10 flex items-center justify-between gap-3">
      <button
        type="button"
        @click="selectModule('dashboard')"
        class="flex items-center gap-3 text-left focus:outline-none group"
      >
        <div
          class="w-9 h-9 rounded-xl bg-[#0B1120] border border-[#1558C9]/60 flex items-center justify-center group-hover:border-[#D4FF24] transition-colors"
        >
          <span class="w-3 h-3 rounded-sm bg-[#D4FF24] rotate-45 block shadow-[0_0_12px_#D4FF24]"></span>
        </div>
        <div>
          <span class="font-grotesk font-bold tracking-[0.16em] text-sm uppercase text-white block leading-none">
            BriefReady
          </span>
          <span class="text-[10px] tracking-[0.18em] uppercase text-[#93A0C0] mt-1 block">
            Multi-Agent OS
          </span>
        </div>
      </button>

      <button
        type="button"
        @click="$emit('closeMobile')"
        class="lg:hidden p-1.5 rounded-lg text-[#93A0C0] hover:text-white"
        aria-label="Close sidebar"
      >
        <X class="w-4 h-4" />
      </button>
    </div>

    <!-- Active Project Selector -->
    <div v-if="ws.projects.length" class="px-4 pt-4">
      <label class="block text-[9px] font-mono-code uppercase tracking-[0.2em] text-[#93A0C0] mb-1.5">
        Active Project
      </label>
      <select
        :value="ws.selectedProject?.id || ''"
        @change="(e) => ws.selectProject(e.target.value)"
        class="w-full rounded-xl bg-[#030407] border border-[#1558C9]/45 px-3 py-2 text-xs text-white focus:outline-none focus:border-[#D4FF24]"
      >
        <option v-for="p in ws.projects" :key="p.id" :value="p.id">
          {{ p.name }}
        </option>
      </select>
    </div>

    <!-- Primary Sidebar Navigation -->
    <nav class="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Workspace Navigation">
      <div class="px-3 pb-1.5 text-[9px] font-mono-code uppercase tracking-[0.22em] text-[#6F7EA6]">
        Core Platform
      </div>

      <button
        v-for="item in primaryItems"
        :key="item.id"
        type="button"
        @click="selectModule(item.id)"
        class="w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium transition-all border"
        :class="
          ws.activeModule === item.id
            ? 'bg-gradient-to-r from-[#1558C9]/30 to-[#D4FF24]/10 border-[#D4FF24]/50 text-[#D4FF24] font-semibold'
            : 'border-transparent text-[#9FB0D6] hover:text-white hover:bg-white/[0.04]'
        "
      >
        <span class="flex items-center gap-3 min-w-0">
          <component
            :is="item.icon"
            class="w-4 h-4 shrink-0"
            :class="ws.activeModule === item.id ? 'text-[#D4FF24]' : 'text-[#6F7EA6]'"
          />
          <span class="truncate">{{ item.label }}</span>
        </span>
        <span
          v-if="item.count > 0"
          class="px-1.5 py-0.5 rounded-full text-[10px] font-mono-code"
          :class="ws.activeModule === item.id ? 'bg-[#D4FF24] text-[#030407] font-bold' : 'bg-[#1558C9]/25 text-[#93B8FF]'"
        >
          {{ item.count }}
        </span>
      </button>

      <div class="px-3 pt-4 pb-1.5 text-[9px] font-mono-code uppercase tracking-[0.22em] text-[#6F7EA6]">
        Knowledge &amp; Setup
      </div>

      <button
        v-for="item in secondaryItems"
        :key="item.id"
        type="button"
        @click="selectModule(item.id)"
        class="w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium transition-all border"
        :class="
          ws.activeModule === item.id
            ? 'bg-gradient-to-r from-[#1558C9]/30 to-[#D4FF24]/10 border-[#D4FF24]/50 text-[#D4FF24] font-semibold'
            : 'border-transparent text-[#9FB0D6] hover:text-white hover:bg-white/[0.04]'
        "
      >
        <span class="flex items-center gap-3 min-w-0">
          <component
            :is="item.icon"
            class="w-4 h-4 shrink-0"
            :class="ws.activeModule === item.id ? 'text-[#D4FF24]' : 'text-[#6F7EA6]'"
          />
          <span class="truncate">{{ item.label }}</span>
        </span>
        <span
          v-if="item.count > 0"
          class="px-1.5 py-0.5 rounded-full text-[10px] font-mono-code"
          :class="ws.activeModule === item.id ? 'bg-[#D4FF24] text-[#030407] font-bold' : 'bg-[#1558C9]/25 text-[#93B8FF]'"
        >
          {{ item.count }}
        </span>
      </button>
    </nav>

    <!-- Bottom Quick Action + Status Card -->
    <div class="p-3.5 border-t border-white/10 space-y-3">
      <button
        v-if="briefStore.hasAnalysis"
        type="button"
        @click="launchProject"
        class="w-full lime-btn py-2.5 rounded-xl text-[11px] font-bold uppercase tracking-wider"
      >
        + Launch Project &amp; Tasks
      </button>

      <div class="p-3 rounded-xl bg-[#030407] border border-[#1558C9]/35 flex items-center gap-2.5">
        <div class="w-2 h-2 rounded-full bg-[#D4FF24] animate-pulse shrink-0"></div>
        <div class="min-w-0 flex-1">
          <div class="text-[11px] font-semibold text-white truncate">Quote Guard Active</div>
          <div class="text-[10px] text-[#93A0C0] truncate">
            {{ ws.oauthStatus.connected.google || ws.oauthStatus.connected.microsoft ? 'OAuth Connected' : 'Stateless Privacy Mode' }}
          </div>
        </div>
      </div>
    </div>
  </aside>
</template>

<script setup>
import { computed } from 'vue';
import {
  BookOpen,
  Calendar,
  FileCheck2,
  FolderKanban,
  LayoutDashboard,
  Mail,
  Plug,
  Users,
  X
} from 'lucide-vue-next';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { useBriefStore } from '@/stores/briefStore';

defineProps({
  mobileOpen: { type: Boolean, default: false }
});

const emit = defineEmits(['closeMobile']);

const ws = useWorkspaceStore();
const briefStore = useBriefStore();

const primaryItems = computed(() => [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, count: 0 },
  { id: 'clarify', label: 'BriefReady Clarifier', icon: FileCheck2, count: briefStore.hasAnalysis ? briefStore.analysis.confirmed.length : 0 },
  { id: 'projects', label: 'Projects & Tasks', icon: FolderKanban, count: ws.tasks.length },
  { id: 'email', label: 'Email Agent', icon: Mail, count: ws.emails.length },
  { id: 'calendar', label: 'Calendar & Schedule', icon: Calendar, count: ws.calendarEvents.length },
  { id: 'meetings', label: 'Meeting Assistant', icon: Users, count: ws.meetings.length }
]);

const secondaryItems = computed(() => [
  { id: 'documents', label: 'Docs & RAG Search', icon: BookOpen, count: ws.documents.length },
  { id: 'integrations', label: 'Integrations & OAuth', icon: Plug, count: 0 }
]);

function selectModule(id) {
  ws.setModule(id);
  emit('closeMobile');
}

async function launchProject() {
  if (!briefStore.analysis) return;
  await ws.createProjectFromBriefReady({
    analysis: briefStore.analysis,
    requestText: briefStore.requestText,
    clientName: briefStore.projectContext || 'Client'
  });
  ws.setModule('projects');
  emit('closeMobile');
}
</script>
