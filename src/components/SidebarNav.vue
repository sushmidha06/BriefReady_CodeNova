<template>
  <!-- Mobile backdrop -->
  <div
    v-if="mobileOpen"
    class="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
    @click="$emit('closeMobile')"
  ></div>

  <aside
    class="no-print fixed lg:static inset-y-0 left-0 z-50 shrink-0 flex flex-col border-r border-white/10 bg-[#050812] transition-all duration-200 lg:translate-x-0"
    :class="[
      ws.sidebarCollapsed ? 'lg:w-[74px]' : 'lg:w-64',
      mobileOpen ? 'translate-x-0 w-64' : '-translate-x-full'
    ]"
  >
    <!-- Top Brand + Collapse Toggle -->
    <div class="h-14 px-3.5 border-b border-white/10 flex items-center justify-between gap-2">
      <button
        type="button"
        @click="selectModule('clarify')"
        class="flex items-center gap-2.5 text-left focus:outline-none min-w-0"
        title="BriefReady Analyzer"
      >
        <div
          class="w-8 h-8 rounded-lg bg-[#0B1120] border border-[#1558C9]/60 flex items-center justify-center shrink-0"
        >
          <span class="w-2.5 h-2.5 rounded-sm bg-[#D4FF24] rotate-45 block shadow-[0_0_10px_#D4FF24]"></span>
        </div>
        <span
          v-if="!ws.sidebarCollapsed || mobileOpen"
          class="font-grotesk font-bold tracking-[0.14em] text-sm uppercase text-white truncate"
        >
          BriefReady
        </span>
      </button>

      <button
        type="button"
        @click="ws.toggleSidebar()"
        class="hidden lg:inline-flex p-1.5 rounded-lg text-[#93A0C0] hover:text-[#D4FF24] hover:bg-white/5 transition-colors"
        :title="ws.sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'"
        aria-label="Toggle sidebar width"
      >
        <PanelLeftOpen v-if="ws.sidebarCollapsed" class="w-4 h-4" />
        <PanelLeftClose v-else class="w-4 h-4" />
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

    <!-- Navigation Sections -->
    <nav class="flex-1 px-2.5 py-3 space-y-4 overflow-y-auto" aria-label="Workspace Navigation">
      <div v-for="group in navGroups" :key="group.title" class="space-y-1">
        <div
          v-if="!ws.sidebarCollapsed || mobileOpen"
          class="px-2.5 pb-1 text-[10px] font-mono-code uppercase tracking-[0.18em] text-[#6F7EA6]"
        >
          {{ group.title }}
        </div>
        <div v-else class="border-t border-white/10 mx-2 my-2"></div>

        <button
          v-for="item in group.items"
          :key="item.id"
          type="button"
          @click="selectModule(item.id)"
          :title="ws.sidebarCollapsed ? item.label : ''"
          class="group relative w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-xs font-medium transition-colors border"
          :class="[
            ws.sidebarCollapsed && !mobileOpen ? 'justify-center' : 'justify-between',
            ws.activeModule === item.id
              ? 'bg-[#1558C9]/25 border-[#D4FF24]/50 text-[#D4FF24] font-semibold'
              : 'border-transparent text-[#9FB0D6] hover:text-white hover:bg-white/[0.04]'
          ]"
        >
          <span class="flex items-center gap-2.5 min-w-0">
            <component
              :is="item.icon"
              class="w-4 h-4 shrink-0"
              :class="ws.activeModule === item.id ? 'text-[#D4FF24]' : 'text-[#7384AA] group-hover:text-white'"
            />
            <span v-if="!ws.sidebarCollapsed || mobileOpen" class="truncate">{{ item.label }}</span>
          </span>

          <span
            v-if="(!ws.sidebarCollapsed || mobileOpen) && item.badge > 0"
            class="px-1.5 py-0.2 rounded-full text-[10px] font-mono-code"
            :class="ws.activeModule === item.id ? 'bg-[#D4FF24] text-[#030407] font-bold' : 'bg-[#1558C9]/30 text-[#B8D0FF]'"
          >
            {{ item.badge }}
          </span>

          <!-- Hover Tooltip when Collapsed -->
          <span
            v-if="ws.sidebarCollapsed && !mobileOpen"
            class="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-full ml-2.5 px-2.5 py-1 rounded-lg bg-[#0A1020] border border-[#1558C9]/60 text-[11px] text-white whitespace-nowrap shadow-xl z-50"
          >
            {{ item.label }}
          </span>
        </button>
      </div>
    </nav>

    <!-- Bottom Compact Connect Apps / Integrations Section -->
    <div class="p-2.5 border-t border-white/10 bg-[#03050C] space-y-2">
      <div v-if="!ws.sidebarCollapsed || mobileOpen" class="space-y-1.5">
        <button
          type="button"
          @click="appsDrawerOpen = !appsDrawerOpen"
          class="w-full flex items-center justify-between px-1.5 py-1 rounded-lg hover:bg-white/[0.04] transition-colors"
        >
          <span class="text-[10px] font-mono-code uppercase tracking-[0.16em] text-[#93A0C0]">
            Connect Apps
          </span>
          <span class="text-[10px] font-mono-code text-[#D4FF24]">
            {{ ws.connectedAppsCount }}/{{ ws.integrationsCatalog.length }} {{ appsDrawerOpen ? '▾' : '▸' }}
          </span>
        </button>

        <template v-if="appsDrawerOpen">
          <input
            v-model="appSearch"
            type="text"
            placeholder="Search apps..."
            class="w-full rounded-lg bg-[#080C18] border border-white/10 px-2.5 py-1 text-[11px] text-white placeholder-[#5B6B92] focus:outline-none focus:border-[#D4FF24]"
          />

          <div class="space-y-0.5 max-h-24 overflow-y-auto pr-0.5">
            <button
              v-for="app in compactApps"
              :key="app.id"
              type="button"
              @click="selectModule('integrations')"
              class="w-full flex items-center justify-between px-2 py-1 rounded-lg text-[11px] text-[#B8C7E8] hover:bg-white/[0.05] hover:text-white"
            >
              <span class="flex items-center gap-2 truncate">
                <span
                  class="w-1.5 h-1.5 rounded-full shrink-0"
                  :class="app.connected ? 'bg-[#D4FF24]' : 'bg-white/25'"
                ></span>
                <span class="truncate">{{ app.name }}</span>
              </span>
              <span class="text-[9px] font-mono-code uppercase" :class="app.connected ? 'text-[#D4FF24]' : 'text-[#6F7EA6]'">
                {{ app.connected ? 'On' : 'Connect' }}
              </span>
            </button>
          </div>
        </template>

        <button
          type="button"
          @click="selectModule('integrations')"
          class="w-full py-1.5 rounded-lg text-[11px] font-semibold border border-[#1558C9]/50 bg-[#1558C9]/15 text-[#CFE0FF] hover:border-[#D4FF24] hover:text-[#D4FF24] transition-colors flex items-center justify-center gap-1.5"
        >
          <Plug class="w-3.5 h-3.5" />
          Manage All 17 Apps
        </button>
      </div>

      <!-- Collapsed icon button for Connect Apps -->
      <button
        v-else
        type="button"
        @click="selectModule('integrations')"
        title="Connect Apps & Integrations"
        class="w-full py-2 rounded-xl flex items-center justify-center text-[#93B8FF] hover:text-[#D4FF24] hover:bg-white/[0.05]"
      >
        <Plug class="w-4 h-4" />
      </button>
    </div>
  </aside>
</template>

<script setup>
import { computed, ref } from 'vue';
import {
  Activity,
  ArrowLeftRight,
  BarChart3,
  BellRing,
  BookOpen,
  Bot,
  Calendar,
  CheckSquare,
  FileText,
  FolderKanban,
  GitBranch,
  Home,
  Mail,
  MessageSquare,
  NotebookPen,
  PanelLeftClose,
  PanelLeftOpen,
  Plug,
  ShieldAlert,
  Sparkles,
  Users,
  Workflow,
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
const appSearch = ref('');
const appsDrawerOpen = ref(false);

const navGroups = computed(() => [
  {
    title: 'BRIEFREADY CORE',
    items: [
      { id: 'clarify', label: 'Analyze Client Request', icon: Sparkles, badge: 0 },
      { id: 'clarification-agent', label: 'Clarification Agent', icon: Bot, badge: briefStore.pendingQuestions.length },
      { id: 'briefs', label: 'Project Briefs', icon: FileText, badge: ws.briefs.length },
      { id: 'scope-change', label: 'Scope Change Tracker', icon: ArrowLeftRight, badge: 0 },
      { id: 'readiness', label: 'Risk & Readiness', icon: ShieldAlert, badge: 0 },
      { id: 'traceability', label: 'Requirement Traceability', icon: GitBranch, badge: 0 }
    ]
  },
  {
    title: 'WORKSPACE',
    items: [
      { id: 'home', label: 'Home Dashboard', icon: Home, badge: 0 },
      { id: 'projects', label: 'My Projects', icon: FolderKanban, badge: ws.projects.length },
      { id: 'tasks', label: 'Tasks & To-Do', icon: CheckSquare, badge: ws.tasks.filter((t) => t.status !== 'Completed').length },
      { id: 'calendar', label: 'Calendar', icon: Calendar, badge: ws.calendarEvents.length },
      { id: 'clients', label: 'Clients', icon: Users, badge: ws.clients.length },
      { id: 'documents', label: 'Documents', icon: BookOpen, badge: ws.documents.length }
    ]
  },
  {
    title: 'COMMUNICATION',
    items: [
      { id: 'email', label: 'Email Inbox', icon: Mail, badge: ws.emails.length },
      { id: 'messages', label: 'Messages', icon: MessageSquare, badge: ws.messages.length },
      { id: 'meetings', label: 'Meeting Notes', icon: NotebookPen, badge: ws.meetings.length },
      { id: 'follow-ups', label: 'Follow-ups', icon: BellRing, badge: ws.followUps.filter((f) => !f.done).length }
    ]
  },
  {
    title: 'PRODUCTIVITY',
    items: [
      { id: 'automations', label: 'Automation Center', icon: Workflow, badge: 0 },
      { id: 'activity', label: 'Activity History', icon: Activity, badge: 0 },
      { id: 'reports', label: 'Reports', icon: BarChart3, badge: 0 }
    ]
  }
]);

const compactApps = computed(() => {
  const q = appSearch.value.trim().toLowerCase();
  const list = q
    ? ws.integrationsCatalog.filter((a) => a.name.toLowerCase().includes(q) || a.category.toLowerCase().includes(q))
    : ws.integrationsCatalog;
  return list.slice(0, 5);
});

function selectModule(id) {
  ws.setModule(id);
  emit('closeMobile');
}
</script>
