<template>
  <section class="max-w-6xl mx-auto px-4 sm:px-8 py-10 space-y-8">
    <!-- Greeting + one-line status -->
    <header class="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
      <div>
        <p class="text-xs text-[#93A0C0]">{{ todayLabel }}</p>
        <h1 class="mt-1 text-2xl sm:text-3xl font-grotesk font-bold text-white">
          {{ greeting }}<span v-if="firstName">, {{ firstName }}</span>
        </h1>
        <p class="mt-1.5 text-sm text-[#93A0C0] max-w-xl">{{ dailySummaryText }}</p>
      </div>
      <button
        type="button"
        @click="ws.setModule('clarify')"
        class="lime-btn self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold"
      >
        <Sparkles class="w-3.5 h-3.5" />
        Analyze a request
      </button>
    </header>

    <!-- Metrics -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <button
        v-for="m in metrics"
        :key="m.label"
        type="button"
        @click="ws.setModule(m.module)"
        class="group text-left p-4 rounded-2xl bg-[#080C18] border border-white/[0.07] hover:border-white/20 transition-colors"
      >
        <div class="flex items-center justify-between">
          <span class="text-xs text-[#93A0C0]">{{ m.label }}</span>
          <component :is="m.icon" class="w-4 h-4 text-[#5A6580] group-hover:text-[#93B8FF] transition-colors" />
        </div>
        <div class="mt-3 text-3xl font-grotesk font-bold" :class="m.value ? m.tone : 'text-[#3A4560]'">
          {{ m.value }}
        </div>
      </button>
    </div>

    <!-- First-run: one clear call to action -->
    <div
      v-if="!ws.projects.length"
      class="rounded-2xl border border-white/[0.07] bg-gradient-to-br from-[#0B1430] to-[#080C18] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center gap-6"
    >
      <div class="flex-1">
        <h2 class="text-lg font-grotesk font-bold text-white">Start your first project</h2>
        <p class="mt-1 text-sm text-[#93A0C0]">
          Paste a client message, or upload screenshots, PDF/DOCX files or a voice note. BriefReady turns it into a
          checked brief, questions for the client and a task list.
        </p>
      </div>
      <ol class="grid grid-cols-3 gap-3 text-center text-[11px] text-[#93A0C0] sm:w-80 shrink-0">
        <li v-for="(s, i) in ['Paste request', 'Ask client', 'Send brief']" :key="s" class="space-y-1.5">
          <span class="mx-auto w-7 h-7 rounded-full border border-white/15 grid place-items-center text-xs text-white">{{ i + 1 }}</span>
          <span class="block">{{ s }}</span>
        </li>
      </ol>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <!-- Left -->
      <div class="lg:col-span-7 space-y-6">
        <Panel v-if="ws.projects.length" title="Recent projects" action="View all" @action="ws.setModule('projects')">
          <ul class="divide-y divide-white/[0.06]">
            <li
              v-for="proj in ws.projects.slice(0, 4)"
              :key="proj.id"
              @click="ws.selectProject(proj.id); ws.setModule('projects')"
              class="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 cursor-pointer group"
            >
              <div class="min-w-0">
                <div class="text-sm font-medium text-white truncate group-hover:text-[#93B8FF]">{{ proj.name }}</div>
                <div class="text-xs text-[#93A0C0] truncate">{{ proj.client }} · Due {{ proj.dueDate || '—' }}</div>
              </div>
              <span class="shrink-0 px-2.5 py-0.5 rounded-full text-[11px] bg-[#1558C9]/15 text-[#93B8FF]">{{ proj.stage }}</span>
            </li>
          </ul>
        </Panel>

        <Panel title="Upcoming deadlines" action="Calendar" @action="ws.setModule('calendar')">
          <p v-if="!upcomingTasks.length" class="text-sm text-[#5A6580]">Nothing due. Deadlines from your tasks show up here.</p>
          <ul v-else class="divide-y divide-white/[0.06]">
            <li v-for="t in upcomingTasks" :key="t.id" class="py-2.5 first:pt-0 last:pb-0 flex justify-between gap-3 text-sm">
              <span class="text-white truncate">{{ t.title }}</span>
              <span class="text-[#BFE268] font-mono-code text-xs shrink-0">{{ t.dueDate }}</span>
            </li>
          </ul>
        </Panel>
      </div>

      <!-- Right -->
      <div class="lg:col-span-5 space-y-6">
        <Panel v-if="riskAlerts.length" title="Needs attention" action="Details" @action="ws.setModule('readiness')">
          <ul class="space-y-2">
            <li v-for="(alert, idx) in riskAlerts" :key="idx" class="flex gap-2 text-sm text-[#FFB3C0]">
              <AlertTriangle class="w-4 h-4 shrink-0 mt-0.5" />
              <span>{{ alert }}</span>
            </li>
          </ul>
        </Panel>

        <Panel title="Recent activity" action="All" @action="ws.setModule('activity')">
          <p v-if="!activity.length" class="text-sm text-[#5A6580]">
            Analyses, tasks and uploads will appear here.
          </p>
          <ul v-else class="space-y-3">
            <li v-for="act in activity" :key="act.id" class="flex gap-3">
              <span class="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#1558C9] shrink-0" />
              <div class="min-w-0">
                <div class="text-sm text-white truncate">
                  {{ act.title }}
                  <span v-if="act.count > 1" class="ml-1 text-[11px] text-[#93A0C0]">×{{ act.count }}</span>
                </div>
                <div class="text-[11px] text-[#5A6580]">{{ act.category }} · {{ relativeTime(act.at) }}</div>
              </div>
            </li>
          </ul>
        </Panel>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, defineComponent, h } from 'vue';
import { AlertTriangle, CalendarCheck, FolderKanban, HelpCircle, Mail, Sparkles } from 'lucide-vue-next';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { useBriefStore } from '@/stores/briefStore';

const ws = useWorkspaceStore();
const briefStore = useBriefStore();

// Small local card wrapper so every panel looks the same
const Panel = defineComponent({
  props: { title: String, action: String },
  emits: ['action'],
  setup(props, { slots, emit }) {
    return () =>
      h('div', { class: 'rounded-2xl bg-[#080C18] border border-white/[0.07] p-5' }, [
        h('div', { class: 'flex items-center justify-between mb-4' }, [
          h('h2', { class: 'text-sm font-grotesk font-bold text-white' }, props.title),
          props.action
            ? h('button', { type: 'button', class: 'text-xs text-[#93A0C0] hover:text-white', onClick: () => emit('action') }, props.action)
            : null
        ]),
        slots.default?.()
      ]);
  }
});

const firstName = computed(() => (ws.authUser?.name || '').split(' ')[0]);
const greeting = computed(() => {
  const hr = new Date().getHours();
  return hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
});
const todayLabel = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

const openTasks = computed(() => ws.tasks.filter((t) => t.status !== 'Completed'));

const upcomingTasks = computed(() =>
  [...openTasks.value]
    .filter((t) => t.dueDate)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 4)
);

const metrics = computed(() => [
  { label: 'Projects', value: ws.projects.length, module: 'projects', icon: FolderKanban, tone: 'text-white' },
  { label: 'Open questions', value: briefStore.pendingQuestions.length, module: 'clarification-agent', icon: HelpCircle, tone: 'text-[#BFE268]' },
  { label: 'Due today', value: ws.tasksDueToday.length, module: 'tasks', icon: CalendarCheck, tone: 'text-[#93B8FF]' },
  { label: 'To reply', value: ws.unansweredMessagesCount, module: 'email', icon: Mail, tone: 'text-white' }
]);

const riskAlerts = computed(() => {
  const alerts = [];
  if (briefStore.hasAnalysis && briefStore.readinessScore < 80) {
    alerts.push(`Active brief readiness is ${briefStore.readinessScore}/100 (${briefStore.readinessStatus}).`);
  }
  if (briefStore.analysis?.conflicts?.length) {
    alerts.push(`${briefStore.analysis.conflicts.length} conflicting requirement(s) found in request.`);
  }
  const blocked = ws.tasks.filter((t) => t.status === 'Blocked');
  if (blocked.length) {
    alerts.push(`${blocked.length} task(s) currently marked Blocked.`);
  }
  return alerts.slice(0, 4);
});

// Collapse repeated consecutive entries ("Synced 8 items" ×4) into one row
const activity = computed(() => {
  const out = [];
  for (const a of ws.activityLog) {
    const last = out[out.length - 1];
    if (last && last.title === a.title && last.category === a.category) last.count += 1;
    else out.push({ ...a, count: 1 });
    if (out.length > 5) break;
  }
  return out.slice(0, 5);
});

function relativeTime(iso) {
  if (!iso) return '';
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} h ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

const dailySummaryText = computed(() => {
  if (!ws.projects.length && !briefStore.hasAnalysis) {
    return 'Your workspace is ready. Analyze a client request to get started.';
  }
  return `${ws.projects.length} project(s), ${openTasks.value.length} open task(s), ${briefStore.pendingQuestions.length} open question(s) and ${ws.connectedAppsCount} connected app(s).`;
});
</script>
