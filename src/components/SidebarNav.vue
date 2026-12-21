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
    <div
      class="border-b border-white/10 flex items-center gap-2"
      :class="
        ws.sidebarCollapsed && !mobileOpen
          ? 'flex-col justify-center py-2.5 px-2 min-h-14'
          : 'h-14 px-3.5 justify-between'
      "
    >
      <button
        type="button"
        @click="emit('openLanding')"
        class="flex items-center gap-2.5 text-left focus:outline-none min-w-0"
        title="Go to main page"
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

    <!-- Navigation grouped by what a freelancer is doing -->
    <nav class="flex-1 min-h-0 px-2.5 py-3 overflow-y-auto overflow-x-hidden" aria-label="Workspace Navigation">
      <template v-for="(group, gi) in groups" :key="group.id">
        <div v-if="gi > 0" class="my-3 border-t border-white/10" role="presentation"></div>

        <template v-if="expanded && group.label">
          <button
            v-if="group.collapsible"
            type="button"
            @click="insightsOpen = !insightsOpen"
            :aria-expanded="insightsOpen"
            class="w-full flex items-center justify-between px-2.5 py-1 mb-1 text-[10px] font-mono-code uppercase tracking-[0.16em] text-[#7D8FB8] hover:text-white"
          >
            <span>{{ group.label }}</span>
            <span aria-hidden="true">{{ insightsOpen ? '▾' : '▸' }}</span>
          </button>
          <div v-else class="px-2.5 py-1 mb-1 text-[10px] font-mono-code uppercase tracking-[0.16em] text-[#7D8FB8]">
            {{ group.label }}
          </div>
        </template>

        <div v-if="!group.collapsible || insightsOpen || !expanded" class="space-y-0.5">
          <button
            v-for="item in group.items"
            :key="item.id"
            type="button"
            @click="selectModule(item.id)"
            :title="!expanded ? item.label : ''"
            :aria-label="item.label"
            :aria-current="ws.activeModule === item.id ? 'page' : undefined"
            class="group relative w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-xs font-medium transition-colors border"
            :class="[
              !expanded ? 'justify-center' : 'justify-between',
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
              <span v-if="expanded" class="truncate">{{ item.label }}</span>
            </span>

            <span
              v-if="expanded && item.badge > 0"
              class="px-1.5 py-0.2 rounded-full text-[10px] font-mono-code"
              :class="ws.activeModule === item.id ? 'bg-[#BFE268] text-[#030407] font-bold' : 'bg-[#1558C9]/30 text-[#B8D0FF]'"
            >
              {{ item.badge }}
            </span>
          </button>
        </div>
      </template>
    </nav>

    <!-- Bottom Compact Integrations Link -->
    <div class="p-2.5 border-t border-white/10 bg-[#03050C] space-y-1.5">
      <button
        v-if="!ws.sidebarCollapsed || mobileOpen"
        type="button"
        @click="selectModule('integrations')"
        class="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm text-[#B8C7E8] hover:bg-white/[0.05] hover:text-white transition-colors"
      >
        <span class="flex items-center gap-3"><Plug class="w-4 h-4" /> Integrations</span>
        <span class="text-[11px] text-[#93A0C0]">{{ ws.connectedAppsCount }} on</span>
      </button>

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

const props = defineProps({
  mobileOpen: { type: Boolean, default: false }
});

const emit = defineEmits(['closeMobile', 'openLanding']);

const ws = useWorkspaceStore();
const briefStore = useBriefStore();
// Labels show when the sidebar is expanded (always on the mobile drawer).
const expanded = computed(() => !ws.sidebarCollapsed || props.mobileOpen);
const appSearch = ref('');
const appsDrawerOpen = ref(false);
const insightsOpen = ref(false);

// Same modules, ids and counts as before; only the grouping and order follow the freelancer's journey.
const groups = computed(() => [
  {
    id: 'start',
    label: null,
    items: [{ id: 'home', label: 'Dashboard', icon: Home, badge: 0 }]
  },
  {
    id: 'win',
    label: 'Win the job',
    items: [
      { id: 'clarify', label: 'Analyze request', icon: Sparkles, badge: 0 },
      { id: 'clarification-agent', label: 'Ask client', icon: Bot, badge: briefStore.pendingQuestions.length },
      { id: 'briefs', label: 'Saved briefs', icon: FileText, badge: 0 },
      { id: 'scope-change', label: 'Track changes', icon: ArrowLeftRight, badge: 0 }
    ]
  },
  {
    id: 'work',
    label: 'Do the work',
    items: [
      { id: 'projects', label: 'Projects & tasks', icon: FolderKanban, badge: ws.tasks.filter((t) => t.status !== 'Completed').length },
      { id: 'calendar', label: 'Calendar', icon: Calendar, badge: ws.calendarEvents.length },
      { id: 'meetings', label: 'Meetings', icon: NotebookPen, badge: 0 },
      { id: 'follow-ups', label: 'Follow-ups', icon: BellRing, badge: 0 }
    ]
  },
  {
    id: 'comms',
    label: 'Client communication',
    items: [
      { id: 'email', label: 'Email inbox', icon: Mail, badge: ws.emails.length },
      { id: 'messages', label: 'Chat threads', icon: MessageSquare, badge: 0 },
      { id: 'clients', label: 'Clients', icon: Users, badge: 0 },
      { id: 'documents', label: 'Documents', icon: BookOpen, badge: ws.documents.length }
    ]
  },
  {
    id: 'insights',
    label: 'Insights',
    collapsible: true,
    items: [
      { id: 'readiness', label: 'Risk score', icon: ShieldAlert, badge: 0 },
      { id: 'traceability', label: '3D map', icon: GitBranch, badge: 0 },
      { id: 'automations', label: 'Automations', icon: Workflow, badge: 0 },
      { id: 'activity', label: 'Activity', icon: Activity, badge: 0 },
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
