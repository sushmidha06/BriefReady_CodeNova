<template>
  <ClientAnswerPage
    v-if="clientPayload"
    :payload="clientPayload"
    :can-return-to-builder="store.hasAnalysis"
    @exit-client-mode="clientPayload = null"
    @apply-answers="applyClientAnswers"
  />

  <div v-else class="flex h-screen overflow-hidden bg-[#030407] text-[#F5F7FF]">
    <SidebarNav :mobile-open="mobileSidebarOpen" @close-mobile="mobileSidebarOpen = false" />

    <div class="flex-1 flex flex-col min-w-0 overflow-hidden">
      <Navbar
        :has-analysis="store.hasAnalysis"
        @open-export="exportOpen = true"
        @open-chat="chatOpen = true"
        @toggle-mobile="mobileSidebarOpen = !mobileSidebarOpen"
      />

      <main id="workspace-hub" class="flex-1 overflow-y-auto">
        <PlatformDashboardView v-if="ws.activeModule === 'dashboard'" />

        <template v-else-if="ws.activeModule === 'clarify'">
          <HeroSection @try-demo="runPdfDemo" />
          <RequestWorkspace />
          <AnalysisDashboard @open-export="exportOpen = true" @preview-client="openClientPreview" />
        </template>

        <ProjectWorkspace v-else-if="ws.activeModule === 'projects'" />
        <EmailAgentView v-else-if="ws.activeModule === 'email'" />
        <CalendarAgentView v-else-if="ws.activeModule === 'calendar'" />
        <MeetingAssistantView v-else-if="ws.activeModule === 'meetings'" />
        <KnowledgeHubView v-else-if="ws.activeModule === 'documents'" />
        <IntegrationsView v-else-if="ws.activeModule === 'integrations'" />

        <ArchitectureFooter />
      </main>
    </div>

    <ExportModal :open="exportOpen" @close="exportOpen = false" @preview-client="openClientPreview" />
    <ChatbotWidget v-model:open="chatOpen" />
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { PRESET_REQUESTS, useBriefStore } from '@/stores/briefStore';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import SidebarNav from '@/components/SidebarNav.vue';
import Navbar from '@/components/Navbar.vue';
import PlatformDashboardView from '@/components/PlatformDashboardView.vue';
import HeroSection from '@/components/HeroSection.vue';
import RequestWorkspace from '@/components/RequestWorkspace.vue';
import AnalysisDashboard from '@/components/AnalysisDashboard.vue';
import ProjectWorkspace from '@/components/ProjectWorkspace.vue';
import EmailAgentView from '@/components/EmailAgentView.vue';
import CalendarAgentView from '@/components/CalendarAgentView.vue';
import MeetingAssistantView from '@/components/MeetingAssistantView.vue';
import KnowledgeHubView from '@/components/KnowledgeHubView.vue';
import IntegrationsView from '@/components/IntegrationsView.vue';
import ArchitectureFooter from '@/components/ArchitectureFooter.vue';
import ExportModal from '@/components/ExportModal.vue';
import ChatbotWidget from '@/components/ChatbotWidget.vue';
import ClientAnswerPage from '@/components/ClientAnswerPage.vue';

const store = useBriefStore();
const ws = useWorkspaceStore();
const exportOpen = ref(false);
const chatOpen = ref(false);
const mobileSidebarOpen = ref(false);
const clientPayload = ref(null);

onMounted(() => {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('clientMode') === '1' && params.get('brief')) {
      const b64 = params.get('brief').replace(/-/g, '+').replace(/_/g, '/');
      const json = decodeURIComponent(escape(atob(b64)));
      clientPayload.value = JSON.parse(json);
    } else if (params.get('oauth')) {
      ws.setModule('integrations');
      ws.refreshOAuthStatus();
    }
  } catch {
    clientPayload.value = null;
  }
});

function openClientPreview() {
  if (!store.analysis) return;
  clientPayload.value = {
    title: store.analysis.brief.projectTitle,
    confirmed: store.analysis.confirmed
      .filter((c) => c.userStatus !== 'rejected')
      .map((c) => ({ point: c.point, quote: c.quote })),
    questions: store.analysis.questions.map((q) => ({
      id: q.id,
      question: q.question,
      impactArea: q.impactArea,
      quickOptions: q.quickOptions || [],
      answer: q.answer || ''
    }))
  };
}

function applyClientAnswers(answeredQuestions) {
  for (const q of answeredQuestions) {
    if (q.id && q.answer?.trim()) {
      store.answerQuestion(q.id, q.answer);
    }
  }
  clientPayload.value = null;
}

async function runPdfDemo() {
  ws.setModule('clarify');
  store.loadPreset(PRESET_REQUESTS[0]);
  await store.runAnalysis();
  const el = document.getElementById('workspace');
  if (el) el.scrollIntoView({ behavior: 'smooth' });
}
</script>
