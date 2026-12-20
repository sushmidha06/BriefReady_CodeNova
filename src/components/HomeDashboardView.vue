<template>
  <section class="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
    <!-- Simple Welcome Header -->
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl sm:text-3xl font-grotesk font-bold text-white">
          Welcome back to BriefReady
        </h1>
        <p class="text-sm text-[#93A0C0] mt-1">
          Start with a client request, review open clarifications, or manage active deliverables.
        </p>
      </div>

      <button
        type="button"
        @click="ws.setModule('clarify')"
        class="lime-btn px-6 py-3 rounded-full text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2"
      >
        <Plus class="w-4 h-4" />
        New Client Request
      </button>
    </div>

    <!-- AI Daily Summary -->
    <div class="rounded-2xl bg-[#070B16] border border-[#1558C9]/40 p-5 flex flex-wrap items-center justify-between gap-4">
      <div class="space-y-1 max-w-2xl">
        <div class="text-[11px] font-mono-code uppercase tracking-wider text-[#D4FF24]">
          Daily Summary
        </div>
        <p class="text-sm text-[#DCE7FF] leading-relaxed">
          {{ dailySummaryText }}
        </p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button
          v-if="briefStore.hasAnalysis"
          type="button"
          @click="ws.setModule('clarification-agent')"
          class="px-4 py-2 rounded-full text-xs border border-[#D4FF24]/50 text-[#D4FF24] hover:bg-[#D4FF24]/10"
        >
          Answer Clarifications ({{ briefStore.pendingQuestions.length }})
        </button>
        <button
          type="button"
          @click="ws.setModule('tasks')"
          class="px-4 py-2 rounded-full text-xs border border-white/15 text-[#DCE7FF] hover:border-[#1558C9]"
        >
          View Tasks ({{ openTasks.length }})
        </button>
      </div>
    </div>

    <!-- Clean 4-Metric Row (Calm, Non-Animated) -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <button
        type="button"
        @click="ws.setModule('projects')"
        class="text-left p-5 rounded-2xl bg-[#080C18] border border-white/10 hover:border-[#1558C9] transition-colors"
      >
        <div class="text-xs text-[#93A0C0]">Recent Projects</div>
        <div class="text-2xl font-grotesk font-bold text-white mt-1">{{ ws.projects.length }}</div>
      </button>

      <button
        type="button"
        @click="ws.setModule('clarification-agent')"
        class="text-left p-5 rounded-2xl bg-[#080C18] border border-white/10 hover:border-[#D4FF24]/60 transition-colors"
      >
        <div class="text-xs text-[#93A0C0]">Pending Clarifications</div>
        <div class="text-2xl font-grotesk font-bold text-[#D4FF24] mt-1">
          {{ briefStore.pendingQuestions.length }}
        </div>
      </button>

      <button
        type="button"
        @click="ws.setModule('tasks')"
        class="text-left p-5 rounded-2xl bg-[#080C18] border border-white/10 hover:border-[#1558C9] transition-colors"
      >
        <div class="text-xs text-[#93A0C0]">Tasks Due Today</div>
        <div class="text-2xl font-grotesk font-bold text-[#93B8FF] mt-1">
          {{ ws.tasksDueToday.length }}
        </div>
      </button>

      <button
        type="button"
        @click="ws.setModule('email')"
        class="text-left p-5 rounded-2xl bg-[#080C18] border border-white/10 hover:border-[#1558C9] transition-colors"
      >
        <div class="text-xs text-[#93A0C0]">Unanswered Client Messages</div>
        <div class="text-2xl font-grotesk font-bold text-white mt-1">
          {{ ws.unansweredMessagesCount }}
        </div>
      </button>
    </div>

    <!-- Main 2-Column Organized Workspace Grid -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <!-- Left Column: Recent Projects + Upcoming Deadlines + Risk Alerts -->
      <div class="lg:col-span-7 space-y-6">
        <div class="rounded-2xl bg-[#080C18] border border-white/10 p-5 space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="text-sm font-grotesk font-bold text-white">Recent Projects</h2>
            <button type="button" @click="ws.setModule('projects')" class="text-xs text-[#93B8FF] hover:text-white">
              View All
            </button>
          </div>

          <div v-if="!ws.projects.length" class="p-6 rounded-xl bg-[#030407] border border-dashed border-white/15 text-center space-y-2">
            <p class="text-xs text-[#93A0C0]">No projects created yet.</p>
            <button type="button" @click="ws.setModule('clarify')" class="text-xs font-semibold text-[#D4FF24] hover:underline">
              Analyze a client request to start your first project →
            </button>
          </div>

          <div v-else class="space-y-2.5">
            <div
              v-for="proj in ws.projects.slice(0, 4)"
              :key="proj.id"
              @click="ws.selectProject(proj.id); ws.setModule('projects')"
              class="p-3.5 rounded-xl bg-[#030407] border border-white/10 hover:border-[#1558C9] cursor-pointer flex items-center justify-between gap-3"
            >
              <div>
                <div class="text-sm font-semibold text-white">{{ proj.name }}</div>
                <div class="text-xs text-[#93A0C0]">{{ proj.client }} • Due {{ proj.dueDate }}</div>
              </div>
              <span class="px-2.5 py-1 rounded-full text-[11px] font-mono-code bg-[#1558C9]/20 text-[#93B8FF]">
                {{ proj.stage }}
              </span>
            </div>
          </div>
        </div>

        <!-- Upcoming Deadlines & Project Risk Alerts -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="rounded-2xl bg-[#080C18] border border-white/10 p-5 space-y-3">
            <div class="flex items-center justify-between">
              <h2 class="text-sm font-grotesk font-bold text-white">Upcoming Deadlines</h2>
              <button type="button" @click="ws.setModule('calendar')" class="text-xs text-[#93B8FF]">Calendar</button>
            </div>
            <div v-if="!upcomingTasks.length" class="text-xs text-[#93A0C0]">
              No upcoming task deadlines.
            </div>
            <div v-for="t in upcomingTasks" :key="t.id" class="p-2.5 rounded-xl bg-[#030407] border border-white/10 text-xs flex justify-between gap-2">
              <span class="text-white truncate">{{ t.title }}</span>
              <span class="text-[#D4FF24] font-mono-code shrink-0">{{ t.dueDate }}</span>
            </div>
          </div>

          <div class="rounded-2xl bg-[#080C18] border border-white/10 p-5 space-y-3">
            <div class="flex items-center justify-between">
              <h2 class="text-sm font-grotesk font-bold text-white">Project Risk Alerts</h2>
              <button type="button" @click="ws.setModule('readiness')" class="text-xs text-[#93B8FF]">Details</button>
            </div>
            <div v-if="!riskAlerts.length" class="text-xs text-[#93A0C0]">
              No active risk alerts.
            </div>
            <div v-for="(alert, idx) in riskAlerts" :key="idx" class="p-2.5 rounded-xl bg-[#FF4D6D]/10 border border-[#FF4D6D]/35 text-xs text-[#FFB3C0]">
              {{ alert }}
            </div>
          </div>
        </div>
      </div>

      <!-- Right Column: Connected Apps Overview + Recent Activity -->
      <div class="lg:col-span-5 space-y-6">
        <div class="rounded-2xl bg-[#080C18] border border-white/10 p-5 space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="text-sm font-grotesk font-bold text-white">Connected Apps</h2>
            <button type="button" @click="ws.setModule('integrations')" class="text-xs text-[#D4FF24] hover:underline">
              Manage ({{ ws.connectedAppsCount }})
            </button>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <button
              v-for="app in ws.integrationsCatalog.slice(0, 6)"
              :key="app.id"
              type="button"
              @click="ws.setModule('integrations')"
              class="p-2.5 rounded-xl bg-[#030407] border border-white/10 hover:border-[#1558C9] flex items-center justify-between text-xs"
            >
              <span class="text-white truncate">{{ app.name }}</span>
              <span class="text-[10px] font-mono-code" :class="app.connected ? 'text-[#D4FF24]' : 'text-[#6F7EA6]'">
                {{ app.connected ? 'Connected' : 'Setup' }}
              </span>
            </button>
          </div>
        </div>

        <div class="rounded-2xl bg-[#080C18] border border-white/10 p-5 space-y-3">
          <div class="flex items-center justify-between">
            <h2 class="text-sm font-grotesk font-bold text-white">Recent Activity</h2>
            <button type="button" @click="ws.setModule('activity')" class="text-xs text-[#93B8FF]">All</button>
          </div>
          <div v-if="!ws.activityLog.length" class="text-xs text-[#93A0C0]">
            Actions like analyzing requests, creating tasks, or uploading files will appear here.
          </div>
          <div v-for="act in ws.activityLog.slice(0, 5)" :key="act.id" class="p-2.5 rounded-xl bg-[#030407] border border-white/10 text-xs">
            <div class="text-white font-medium">{{ act.title }}</div>
            <div class="text-[10px] text-[#93A0C0] mt-0.5">{{ act.category }} • {{ act.at.slice(0, 10) }}</div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue';
import { Plus } from 'lucide-vue-next';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { useBriefStore } from '@/stores/briefStore';

const ws = useWorkspaceStore();
const briefStore = useBriefStore();

const openTasks = computed(() => ws.tasks.filter((t) => t.status !== 'Completed'));

const upcomingTasks = computed(() =>
  [...openTasks.value]
    .filter((t) => t.dueDate)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 4)
);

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

const dailySummaryText = computed(() => {
  if (!ws.projects.length && !briefStore.hasAnalysis) {
    return 'Your workspace is ready. Click "New Client Request" to paste a message, upload screenshots, PDF/DOCX files, or a voice recording.';
  }
  return `Tracking ${ws.projects.length} project(s), ${openTasks.value.length} open task(s), ${briefStore.pendingQuestions.length} open clarification question(s), and ${ws.connectedAppsCount} connected integration(s).`;
});
</script>
