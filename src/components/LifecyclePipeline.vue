<template>
  <div class="no-print border-b border-white/10 bg-[#050812]/90">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-col gap-3">
      <!-- Module Switcher + Active Project Selector -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-1.5" role="navigation" aria-label="Multi-Agent Modules">
          <button
            v-for="mod in modules"
            :key="mod.id"
            type="button"
            @click="ws.setModule(mod.id)"
            class="px-3.5 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 border transition-all"
            :class="
              ws.activeModule === mod.id
                ? 'bg-[#BFE268] text-[#030407] border-[#BFE268] font-bold shadow-[0_0_16px_rgba(191, 226, 104,0.28)]'
                : 'bg-[#080C18] text-[#B8C7E8] border-white/10 hover:border-[#1558C9]'
            "
          >
            <component :is="mod.icon" class="w-3.5 h-3.5" />
            {{ mod.label }}
            <span
              v-if="mod.count > 0"
              class="px-1.5 rounded-full text-[10px] font-mono-code"
              :class="ws.activeModule === mod.id ? 'bg-[#030407]/20 text-[#030407]' : 'bg-[#1558C9]/30 text-white'"
            >
              {{ mod.count }}
            </span>
          </button>
        </div>

        <div class="flex items-center gap-2">
          <select
            v-if="ws.projects.length"
            :value="ws.selectedProject?.id || ''"
            @change="(e) => ws.selectProject(e.target.value)"
            class="rounded-full bg-[#030407] border border-[#1558C9]/50 px-3.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#BFE268]"
          >
            <option v-for="p in ws.projects" :key="p.id" :value="p.id">
              Project: {{ p.name }} ({{ p.stage }})
            </option>
          </select>

          <button
            v-if="briefStore.hasAnalysis && ws.activeModule === 'clarify'"
            type="button"
            @click="quickLaunchProject"
            class="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#1558C9] text-white hover:bg-[#236ce6] transition-colors"
          >
            + Launch Project &amp; Tasks
          </button>
        </div>
      </div>

      <!-- 10-Stage Lifecycle Progress Strip -->
      <div class="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          v-for="(stage, idx) in LIFECYCLE_STAGES"
          :key="stage"
          type="button"
          @click="onStageClick(stage)"
          class="shrink-0 px-2.5 py-1 rounded-full text-[10px] font-mono-code border transition-colors"
          :class="
            idx === activeIdx
              ? 'border-[#BFE268] bg-[#BFE268]/15 text-[#BFE268]'
              : idx < activeIdx
                ? 'border-[#1558C9]/50 bg-[#1558C9]/15 text-[#93B8FF]'
                : 'border-white/10 text-[#6F7EA6] hover:text-white'
          "
        >
          {{ idx + 1 }}. {{ stage }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { BookOpen, Calendar, FileCheck2, FolderKanban, Mail, Users } from 'lucide-vue-next';
import { LIFECYCLE_STAGES, useWorkspaceStore } from '@/stores/workspaceStore';
import { useBriefStore } from '@/stores/briefStore';

const ws = useWorkspaceStore();
const briefStore = useBriefStore();

const modules = computed(() => [
  { id: 'clarify', label: 'Clarify (BriefReady)', icon: FileCheck2, count: 0 },
  { id: 'projects', label: 'Projects & Tasks', icon: FolderKanban, count: ws.tasks.length },
  { id: 'email', label: 'Email Agent', icon: Mail, count: ws.emails.length },
  { id: 'calendar', label: 'Calendar', icon: Calendar, count: ws.calendarEvents.length },
  { id: 'meetings', label: 'Meetings', icon: Users, count: ws.meetings.length },
  { id: 'documents', label: 'Docs & RAG', icon: BookOpen, count: ws.documents.length }
]);

const activeIdx = computed(() => {
  if (ws.selectedProject) return ws.currentLifecycleStageIndex;
  return briefStore.hasAnalysis ? 1 : 0;
});

async function quickLaunchProject() {
  if (!briefStore.analysis) return;
  await ws.createProjectFromBriefReady({
    analysis: briefStore.analysis,
    requestText: briefStore.requestText,
    clientName: briefStore.projectContext || 'Client'
  });
  ws.setModule('projects');
}

function onStageClick(stage) {
  if (ws.selectedProject) {
    ws.setProjectStage(ws.selectedProject.id, stage);
  }
  if (stage === 'Requirement Clarification' || stage === 'Client Request' || stage === 'Proposal') {
    ws.setModule('clarify');
  } else if (stage === 'Email Communication') {
    ws.setModule('email');
  } else if (stage === 'Scheduling') {
    ws.setModule('calendar');
  } else {
    ws.setModule('projects');
  }
}
</script>
