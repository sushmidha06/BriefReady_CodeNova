<template>
  <section class="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
    <!-- Top Welcome & Quick Actions -->
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <div class="text-[11px] font-mono-code uppercase tracking-[0.22em] text-[#D4FF24]">
          Lifecycle Command Center
        </div>
        <h2 class="text-2xl sm:text-3xl font-grotesk font-bold text-white mt-1">
          Multi-Agent Workspace Overview
        </h2>
      </div>

      <div class="flex flex-wrap gap-2.5">
        <button
          type="button"
          @click="ws.setModule('clarify')"
          class="lime-btn px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider"
        >
          + Clarify New Request
        </button>
        <button
          type="button"
          @click="ws.setModule('email')"
          class="px-4 py-2.5 rounded-full text-xs font-medium border border-[#1558C9]/60 bg-[#1558C9]/15 text-white hover:border-[#D4FF24]"
        >
          Open Email Agent
        </button>
      </div>
    </div>

    <!-- KPI Grid -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <TiltCard3D accent="lime">
        <div class="p-5 space-y-1">
          <div class="text-[10px] font-mono-code uppercase tracking-wider text-[#D4FF24]">Active Projects</div>
          <div class="text-3xl font-grotesk font-bold text-white">{{ ws.projects.length }}</div>
          <div class="text-xs text-[#93A0C0]">{{ briefStore.hasAnalysis ? `Readiness: ${briefStore.readinessScore}/100` : 'Ready for brief intake' }}</div>
        </div>
      </TiltCard3D>

      <TiltCard3D accent="cobalt">
        <div class="p-5 space-y-1">
          <div class="text-[10px] font-mono-code uppercase tracking-wider text-[#93B8FF]">Open Tasks</div>
          <div class="text-3xl font-grotesk font-bold text-white">{{ openTasks.length }}</div>
          <div class="text-xs text-[#93A0C0]">{{ completedTasks.length }} completed</div>
        </div>
      </TiltCard3D>

      <TiltCard3D accent="cobalt">
        <div class="p-5 space-y-1">
          <div class="text-[10px] font-mono-code uppercase tracking-wider text-[#93B8FF]">Inbox &amp; Calendar</div>
          <div class="text-3xl font-grotesk font-bold text-white">{{ ws.emails.length }} / {{ ws.calendarEvents.length }}</div>
          <div class="text-xs text-[#93A0C0]">Emails / Scheduled blocks</div>
        </div>
      </TiltCard3D>

      <TiltCard3D accent="lime">
        <div class="p-5 space-y-1">
          <div class="text-[10px] font-mono-code uppercase tracking-wider text-[#D4FF24]">Knowledge Base</div>
          <div class="text-3xl font-grotesk font-bold text-white">{{ ws.ragChunks.length }}</div>
          <div class="text-xs text-[#93A0C0]">Indexed RAG chunks ({{ ws.documents.length }} docs)</div>
        </div>
      </TiltCard3D>
    </div>

    <!-- 10-Stage Lifecycle Progress Card -->
    <div class="glass-panel rounded-2xl p-6 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span class="text-[10px] font-mono-code uppercase tracking-[0.2em] text-[#D4FF24]">
            End-to-End Lifecycle
          </span>
          <h3 class="text-base font-grotesk font-semibold text-white">
            {{ ws.selectedProject ? ws.selectedProject.name : 'Project Execution Pipeline' }}
          </h3>
        </div>
        <span class="text-xs font-mono-code text-[#93B8FF]">
          Stage {{ ws.currentLifecycleStageIndex + 1 }} / {{ LIFECYCLE_STAGES.length }}
        </span>
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-5 gap-2">
        <button
          v-for="(stage, idx) in LIFECYCLE_STAGES"
          :key="stage"
          type="button"
          @click="jumpStage(stage)"
          class="p-3 rounded-xl text-left border transition-all"
          :class="
            idx === ws.currentLifecycleStageIndex
              ? 'border-[#D4FF24] bg-[#D4FF24]/15 text-[#D4FF24]'
              : idx < ws.currentLifecycleStageIndex
                ? 'border-[#1558C9]/50 bg-[#1558C9]/15 text-[#93B8FF]'
                : 'border-white/10 bg-[#030407] text-[#93A0C0] hover:border-[#1558C9]'
          "
        >
          <div class="text-[10px] font-mono-code">0{{ idx + 1 }}</div>
          <div class="text-xs font-semibold mt-0.5 truncate">{{ stage }}</div>
        </button>
      </div>
    </div>

    <!-- Quick Agent Cards -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
      <div class="glass-panel rounded-2xl p-5 space-y-3">
        <div class="text-xs font-mono-code uppercase text-[#D4FF24]">BriefReady Clarifier</div>
        <p class="text-xs text-[#93A0C0]">
          Analyse vague client messages, verify evidence quotes, track scope changes, and export briefs.
        </p>
        <button type="button" @click="ws.setModule('clarify')" class="text-xs font-semibold text-[#D4FF24] hover:underline">
          Open Clarifier →
        </button>
      </div>

      <div class="glass-panel rounded-2xl p-5 space-y-3">
        <div class="text-xs font-mono-code uppercase text-[#93B8FF]">Email &amp; Calendar Agents</div>
        <p class="text-xs text-[#93A0C0]">
          Connect Gmail &amp; Outlook, detect email scope changes, schedule tasks, and resolve calendar conflicts.
        </p>
        <div class="flex gap-4">
          <button type="button" @click="ws.setModule('email')" class="text-xs font-semibold text-[#93B8FF] hover:underline">
            Email Agent →
          </button>
          <button type="button" @click="ws.setModule('calendar')" class="text-xs font-semibold text-[#93B8FF] hover:underline">
            Calendar →
          </button>
        </div>
      </div>

      <div class="glass-panel rounded-2xl p-5 space-y-3">
        <div class="text-xs font-mono-code uppercase text-[#D4FF24]">Meetings &amp; RAG Docs</div>
        <p class="text-xs text-[#93A0C0]">
          Summarize meeting transcripts into tasks, upload PDF/DOCX files, and run semantic RAG queries.
        </p>
        <div class="flex gap-4">
          <button type="button" @click="ws.setModule('meetings')" class="text-xs font-semibold text-[#D4FF24] hover:underline">
            Meetings →
          </button>
          <button type="button" @click="ws.setModule('documents')" class="text-xs font-semibold text-[#D4FF24] hover:underline">
            Docs &amp; RAG →
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue';
import { LIFECYCLE_STAGES, useWorkspaceStore } from '@/stores/workspaceStore';
import { useBriefStore } from '@/stores/briefStore';
import TiltCard3D from './TiltCard3D.vue';

const ws = useWorkspaceStore();
const briefStore = useBriefStore();

const openTasks = computed(() => ws.tasks.filter((t) => t.status !== 'Completed'));
const completedTasks = computed(() => ws.tasks.filter((t) => t.status === 'Completed'));

function jumpStage(stage) {
  if (ws.selectedProject) ws.setProjectStage(ws.selectedProject.id, stage);
  if (['Client Request', 'Requirement Clarification', 'Proposal'].includes(stage)) ws.setModule('clarify');
  else if (stage === 'Email Communication') ws.setModule('email');
  else if (stage === 'Scheduling') ws.setModule('calendar');
  else ws.setModule('projects');
}
</script>
