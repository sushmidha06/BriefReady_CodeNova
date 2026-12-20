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
      ws.sidebarCollapsed ? 'lg:w-[74px]' : 'lg:w-60',
      mobileOpen ? 'translate-x-0 w-60' : '-translate-x-full'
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
          <span class="w-2.5 h-2.5 rounded-sm bg-[#BFE268] rotate-45 block shadow-[0_0_10px_#BFE268]"></span>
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
        class="hidden lg:inline-flex p-1.5 rounded-lg text-[#93A0C0] hover:text-[#BFE268] hover:bg-white/5 transition-colors"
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

    <!-- Clean Primary Navigation -->
    <nav class="flex-1 px-2.5 py-3 space-y-1 overflow-y-auto" aria-label="Workspace Navigation">
      <button
        v-for="item in primaryItems"
        :key="item.id"
        type="button"
        @click="selectModule(item.id)"
        :title="ws.sidebarCollapsed ? item.label : ''"
        class="group relative w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-xs font-medium transition-colors border"
        :class="[
          ws.sidebarCollapsed && !mobileOpen ? 'justify-center' : 'justify-between',
          ws.activeModule === item.id
            ? 'bg-[#1558C9]/25 border-[#BFE268]/50 text-[#BFE268] font-semibold'
            : 'border-transparent text-[#B8C7E8] hover:text-white hover:bg-white/[0.04]'
        ]"
      >
        <span class="flex items-center gap-2.5 min-w-0">
          <component
            :is="item.icon"
            class="w-4 h-4 shrink-0"
            :class="ws.activeModule === item.id ? 'text-[#BFE268]' : 'text-[#7384AA] group-hover:text-white'"
          />
          <span v-if="!ws.sidebarCollapsed || mobileOpen" class="truncate">{{ item.label }}</span>
        </span>

        <span
          v-if="(!ws.sidebarCollapsed || mobileOpen) && item.badge > 0"
          class="px-1.5 py-0.2 rounded-full text-[10px] font-mono-code"
          :class="ws.activeModule === item.id ? 'bg-[#BFE268] text-[#030407] font-bold' : 'bg-[#1558C9]/30 text-[#B8D0FF]'"
        >
          {{ item.badge }}
        </span>

        <span
          v-if="ws.sidebarCollapsed && !mobileOpen"
          class="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-full ml-2.5 px-2.5 py-1 rounded-lg bg-[#0A1020] border border-[#1558C9]/60 text-[11px] text-white whitespace-nowrap shadow-xl z-50"
        >
          {{ item.label }}
        </span>
      </button>

      <!-- Collapsible Secondary Tools -->
      <div class="pt-3 border-t border-white/10 mt-3">
        <button
          v-if="!ws.sidebarCollapsed || mobileOpen"
          type="button"
          @click="moreToolsOpen = !moreToolsOpen"
          class="w-full flex items-center justify-between px-2.5 py-1.5 text-[10px] font-mono-code uppercase tracking-[0.16em] text-[#7D8FB8] hover:text-white"
        >
          <span>More Tools</span>
          <span>{{ moreToolsOpen ? '▾' : '▸' }}</span>
        </button>

        <div v-if="moreToolsOpen || (ws.sidebarCollapsed && !mobileOpen)" class="space-y-0.5 mt-1">
          <button
            v-for="item in secondaryItems"
            :key="item.id"
            type="button"
            @click="selectModule(item.id)"
            :title="ws.sidebarCollapsed ? item.label : ''"
            class="group relative w-full flex items-center gap-3 px-2.5 py-1.5 rounded-xl text-[11px] font-medium transition-colors border"
            :class="[
              ws.sidebarCollapsed && !mobileOpen ? 'justify-center' : 'justify-between',
              ws.activeModule === item.id
                ? 'bg-[#1558C9]/20 border-[#BFE268]/40 text-[#BFE268]'
                : 'border-transparent text-[#8B9CC2] hover:text-white hover:bg-white/[0.04]'
            ]"
          >
            <span class="flex items-center gap-2.5 min-w-0">
              <component :is="item.icon" class="w-3.5 h-3.5 shrink-0" />
              <span v-if="!ws.sidebarCollapsed || mobileOpen" class="truncate">{{ item.label }}</span>
            </span>

            <span
              v-if="ws.sidebarCollapsed && !mobileOpen"
              class="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-full ml-2.5 px-2.5 py-1 rounded-lg bg-[#0A1020] border border-[#1558C9]/60 text-[11px] text-white whitespace-nowrap shadow-xl z-50"
            >
              {{ item.label }}
            </span>
          </button>
        </div>
      </div>
    </nav>

    <!-- Bottom Compact Integrations Link -->
    <div class="p-2.5 border-t border-white/10 bg-[#03050C] space-y-1.5">
      <template v-if="!ws.sidebarCollapsed || mobileOpen">
        <button
          type="button"
          @click="appsDrawerOpen = !appsDrawerOpen"
          class="w-full flex items-center justify-between px-1.5 py-1 rounded-lg hover:bg-white/[0.04] transition-colors"
        >
          <span class="text-[10px] font-mono-code uppercase tracking-[0.16em] text-[#93A0C0]">
            Integrations
          </span>
          <span class="text-[10px] font-mono-code text-[#BFE268]">
            {{ ws.connectedAppsCount }}/{{ ws.integrationsCatalog.length }} {{ appsDrawerOpen ? '▾' : '▸' }}
          </span>
        </button>

        <template v-if="appsDrawerOpen">
          <input
            v-model="appSearch"
            type="text"
            placeholder="Search apps..."
            class="w-full rounded-lg bg-[#080C18] border border-white/10 px-2.5 py-1 text-[11px] text-white placeholder-[#5B6B92] focus:outline-none focus:border-[#BFE268]"
          />
          <div class="space-y-0.5 max-h-24 overflow-y-auto pr-0.5">
            <button
              v-for="app in compactApps"
              :key="app.id"
              type="button"
              @click="selectModule('integrations')"
              class="w-full flex items-center justify-between px-2 py-1 rounded-lg text-[11px] text-[#B8C7E8] hover:bg-white/[0.05]"
            >
              <span class="flex items-center gap-2 truncate">
                <span class="w-1.5 h-1.5 rounded-full shrink-0" :class="app.connected ? 'bg-[#BFE268]' : 'bg-white/25'"></span>
                <span class="truncate">{{ app.name }}</span>
              </span>
              <span class="text-[9px] font-mono-code uppercase" :class="app.connected ? 'text-[#BFE268]' : 'text-[#6F7EA6]'">
                {{ app.connected ? 'On' : 'Connect' }}
              </span>
            </button>
          </div>
        </template>

        <button
          type="button"
          @click="selectModule('integrations')"
          class="w-full py-1.5 rounded-lg text-[11px] font-semibold border border-[#1558C9]/50 bg-[#1558C9]/15 text-[#CFE0FF] hover:border-[#BFE268] hover:text-[#BFE268] transition-colors flex items-center justify-center gap-1.5"
        >
          <Plug class="w-3.5 h-3.5" />
          Connect Apps ({{ ws.integrationsCatalog.length }})
        </button>
      </template>

      <button
        v-else
        type="button"
        @click="selectModule('integrations')"
        title="Integrations"
        class="w-full py-2 rounded-xl flex items-center justify-center text-[#93B8FF] hover:text-[#BFE268] hover:bg-white/[0.05]"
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
const moreToolsOpen = ref(false);

const primaryItems = computed(() => [
  { id: 'clarify', label: 'Analyze Request', icon: Sparkles, badge: 0 },
  { id: 'clarification-agent', label: 'Ask Client', icon: Bot, badge: briefStore.pendingQuestions.length },
  { id: 'home', label: 'Dashboard', icon: Home, badge: 0 },
  { id: 'projects', label: 'Projects & Tasks', icon: FolderKanban, badge: ws.tasks.filter((t) => t.status !== 'Completed').length },
  { id: 'email', label: 'Email Inbox', icon: Mail, badge: ws.emails.length },
  { id: 'calendar', label: 'Calendar', icon: Calendar, badge: ws.calendarEvents.length },
  { id: 'documents', label: 'Documents', icon: BookOpen, badge: ws.documents.length }
]);

const secondaryItems = computed(() => [
  { id: 'briefs', label: 'Saved Briefs', icon: FileText },
  { id: 'scope-change', label: 'Scope Diff', icon: ArrowLeftRight },
  { id: 'readiness', label: 'Risk Score', icon: ShieldAlert },
  { id: 'traceability', label: '3D Map', icon: GitBranch },
  { id: 'clients', label: 'Clients', icon: Users },
  { id: 'messages', label: 'Chat Threads', icon: MessageSquare },
  { id: 'meetings', label: 'Meetings', icon: NotebookPen },
  { id: 'follow-ups', label: 'Follow-ups', icon: BellRing },
  { id: 'automations', label: 'Automations', icon: Workflow },
  { id: 'activity', label: 'Activity', icon: Activity },
  { id: 'reports', label: 'Reports', icon: BarChart3 }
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
