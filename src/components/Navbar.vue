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
      <div v-else ref="menuRoot" class="relative hidden sm:block">
        <button
          type="button"
          @click="menuOpen = !menuOpen"
          :aria-expanded="menuOpen"
          aria-haspopup="menu"
          class="inline-flex items-center gap-2 pl-1 pr-3 py-1 rounded-full border border-white/10 bg-white/[0.03] hover:border-white/25 transition-colors"
        >
          <span class="relative w-6 h-6 rounded-full bg-[#1558C9] text-[10px] font-bold text-white grid place-items-center">
            {{ initials }}
            <span
              class="absolute -right-0.5 -bottom-0.5 w-2 h-2 rounded-full ring-2 ring-[#030407]"
              :class="ws.cloudStatus === 'synced' ? 'bg-[#BFE268]' : ws.cloudStatus === 'error' ? 'bg-[#FF4D6D]' : 'bg-[#5A6580]'"
            />
          </span>
          <span class="text-xs text-[#DCE7FF] truncate max-w-[110px]">{{ firstName }}</span>
          <ChevronDown class="w-3 h-3 text-[#93A0C0]" />
        </button>

        <div
          v-if="menuOpen"
          role="menu"
          class="absolute right-0 mt-2 w-64 rounded-2xl border border-white/10 bg-[#080C18] shadow-2xl shadow-black/60 p-1.5 z-50"
        >
          <div class="px-3 py-2.5 border-b border-white/10 mb-1">
            <div class="text-sm font-semibold text-white truncate">{{ ws.authUser.name }}</div>
            <div class="text-[11px] text-[#93A0C0] truncate">{{ ws.authUser.email }}</div>
            <div class="mt-2 inline-flex items-center gap-1.5 text-[11px]" :class="syncTone">
              <span class="w-1.5 h-1.5 rounded-full bg-current" />
              {{ syncLabel }}
            </div>
          </div>
          <button type="button" role="menuitem" @click="menuOpen = false; ws.signOut()" class="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-[#DCE7FF] hover:bg-white/5">
            <LogOut class="w-3.5 h-3.5" /> Sign out
          </button>
          <button type="button" role="menuitem" @click="menuOpen = false; deleteMyData()" class="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-[#FFB3C0] hover:bg-[#FF4D6D]/10">
            <Trash2 class="w-3.5 h-3.5" /> Delete my cloud data
          </button>
        </div>
      </div>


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
        class="lime-btn shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold"
      >
        <Plus class="w-3.5 h-3.5" />
        <span class="hidden sm:inline">New request</span>
        <span class="sm:hidden">New Brief</span>
      </button>
    </div>
  </header>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { ChevronDown, Download, LogIn, LogOut, Menu, Plus, Sparkles, Trash2 } from 'lucide-vue-next';
import { useWorkspaceStore } from '@/stores/workspaceStore';

async function deleteMyData() {
  if (!window.confirm('Permanently delete your workspace saved in the cloud? Data on this device is kept until you sign out.')) return;
  try {
    await ws.deleteCloudData();
    window.alert('Your cloud data was deleted.');
  } catch {
    window.alert('Could not delete cloud data. Please try again.');
  }
}

defineProps({
  hasAnalysis: { type: Boolean, default: false }
});

defineEmits(['openExport', 'toggleMobile', 'openLanding', 'openAuth']);

const ws = useWorkspaceStore();

const menuOpen = ref(false);
const menuRoot = ref(null);
const firstName = computed(() => (ws.authUser?.name || '').split(' ')[0]);
const initials = computed(() =>
  (ws.authUser?.name || ws.authUser?.email || '?')
    .split(/[\s@]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')
);
const syncLabel = computed(() =>
  ws.cloudStatus === 'synced' ? 'Saved to your account' : ws.cloudStatus === 'error' ? 'Sync failed, kept on this device' : 'Cloud sync off'
);
const syncTone = computed(() =>
  ws.cloudStatus === 'synced' ? 'text-[#BFE268]' : ws.cloudStatus === 'error' ? 'text-[#FF8FA3]' : 'text-[#93A0C0]'
);
function onDocClick(e) {
  if (menuOpen.value && menuRoot.value && !menuRoot.value.contains(e.target)) menuOpen.value = false;
}
function onKey(e) {
  if (e.key === 'Escape') menuOpen.value = false;
}
onMounted(() => {
  document.addEventListener('click', onDocClick);
  document.addEventListener('keydown', onKey);
});
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocClick);
  document.removeEventListener('keydown', onKey);
});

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
