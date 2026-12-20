<template>
  <section class="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
    <!-- Project Briefs Library -->
    <template v-if="mode === 'briefs'">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-grotesk font-bold text-white">Saved Project Briefs</h1>
          <p class="text-sm text-[#93A0C0] mt-1">Review, reopen, or export your verified project briefs.</p>
        </div>
        <button
          v-if="briefStore.hasAnalysis"
          type="button"
          @click="ws.saveBriefToLibrary({ analysis: briefStore.analysis, requestText: briefStore.requestText, clientName: briefStore.projectContext || 'Client' })"
          class="lime-btn px-5 py-2.5 rounded-full text-xs font-bold uppercase"
        >
          Save Active Brief
        </button>
      </div>

      <div v-if="!ws.briefs.length" class="rounded-2xl bg-[#080C18] border border-white/10 p-10 text-center text-xs text-[#93A0C0]">
        No saved briefs yet. Analyze a client request and save it here for quick access.
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div v-for="b in ws.briefs" :key="b.id" class="rounded-2xl bg-[#080C18] border border-white/10 p-5 space-y-3">
          <div class="flex items-start justify-between gap-2">
            <div>
              <h3 class="text-base font-grotesk font-bold text-white">{{ b.title }}</h3>
              <div class="text-xs text-[#93B8FF]">{{ b.clientName }} • Readiness {{ b.analysis?.readiness?.score ?? 0 }}/100</div>
            </div>
            <button type="button" @click="loadBrief(b)" class="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#1558C9] text-white">
              Open
            </button>
          </div>
          <p class="text-xs text-[#93A0C0] line-clamp-2">{{ b.requestText }}</p>
        </div>
      </div>
    </template>

    <!-- Automation Center -->
    <template v-else-if="mode === 'automations'">
      <div>
        <h1 class="text-2xl font-grotesk font-bold text-white">Automation Center</h1>
        <p class="text-sm text-[#93A0C0] mt-1">Configure automatic workflows between BriefReady, Email, Tasks, and Knowledge RAG.</p>
      </div>
      <div class="space-y-3">
        <div v-for="auto in ws.automations" :key="auto.id" class="rounded-2xl bg-[#080C18] border border-white/10 p-5 flex items-center justify-between gap-4">
          <div>
            <div class="text-sm font-semibold text-white">{{ auto.name }}</div>
            <div class="text-xs text-[#93A0C0] mt-0.5">{{ auto.trigger }} → {{ auto.action }}</div>
          </div>
          <button
            type="button"
            @click="ws.toggleAutomation(auto.id)"
            class="px-4 py-1.5 rounded-full text-xs font-bold uppercase"
            :class="auto.enabled ? 'bg-[#D4FF24] text-[#030407]' : 'bg-white/10 text-[#93A0C0]'"
          >
            {{ auto.enabled ? 'Enabled' : 'Paused' }}
          </button>
        </div>
      </div>
    </template>

    <!-- Activity History -->
    <template v-else-if="mode === 'activity'">
      <div>
        <h1 class="text-2xl font-grotesk font-bold text-white">Activity History</h1>
        <p class="text-sm text-[#93A0C0] mt-1">Audit trail of brief analyses, task updates, meetings, and integrations.</p>
      </div>
      <div v-if="!ws.activityLog.length" class="rounded-2xl bg-[#080C18] border border-white/10 p-10 text-center text-xs text-[#93A0C0]">
        No workspace activity recorded yet.
      </div>
      <div v-else class="space-y-2.5">
        <div v-for="act in ws.activityLog" :key="act.id" class="rounded-xl bg-[#080C18] border border-white/10 p-4 flex items-center justify-between gap-4 text-xs">
          <div>
            <span class="px-2 py-0.5 rounded bg-[#1558C9]/25 text-[#93B8FF] font-mono-code mr-2">{{ act.category }}</span>
            <span class="text-white font-medium">{{ act.title }}</span>
          </div>
          <span class="text-[#93A0C0] font-mono-code shrink-0">{{ act.at.replace('T', ' ').slice(0, 16) }}</span>
        </div>
      </div>
    </template>

    <!-- Reports -->
    <template v-else-if="mode === 'reports'">
      <div>
        <h1 class="text-2xl font-grotesk font-bold text-white">Project &amp; Readiness Reports</h1>
        <p class="text-sm text-[#93A0C0] mt-1">Overview of project completion, task statuses, and brief readiness.</p>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="rounded-2xl bg-[#080C18] border border-white/10 p-5">
          <div class="text-xs text-[#93A0C0]">Total Tasks Completed</div>
          <div class="text-3xl font-grotesk font-bold text-[#D4FF24] mt-1">
            {{ ws.tasks.filter((t) => t.status === 'Completed').length }} / {{ ws.tasks.length }}
          </div>
        </div>
        <div class="rounded-2xl bg-[#080C18] border border-white/10 p-5">
          <div class="text-xs text-[#93A0C0]">Blocked Tasks</div>
          <div class="text-3xl font-grotesk font-bold text-[#FF8FA3] mt-1">
            {{ ws.tasks.filter((t) => t.status === 'Blocked').length }}
          </div>
        </div>
        <div class="rounded-2xl bg-[#080C18] border border-white/10 p-5">
          <div class="text-xs text-[#93A0C0]">Total Billed / Paid</div>
          <div class="text-3xl font-grotesk font-bold text-white mt-1">
            ${{ ws.invoices.reduce((s, i) => s + Number(i.amount || 0), 0) }}
          </div>
        </div>
      </div>
    </template>
  </section>
</template>

<script setup>
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { useBriefStore } from '@/stores/briefStore';

defineProps({
  mode: { type: String, required: true }
});

const ws = useWorkspaceStore();
const briefStore = useBriefStore();

function loadBrief(b) {
  briefStore.requestText = b.requestText;
  briefStore.projectContext = b.clientName || '';
  briefStore.analysis = b.analysis;
  ws.setModule('clarify');
}
</script>
