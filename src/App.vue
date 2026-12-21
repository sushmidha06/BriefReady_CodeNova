<template>
  <ClientAnswerPage
    v-if="clientPayload"
    :payload="clientPayload"
    :can-return-to-builder="store.hasAnalysis"
    @exit-client-mode="clientPayload = null"
    @apply-answers="applyClientAnswers"
  />

  <AuthGlassPage
    v-else-if="authMode"
    :initial-mode="authMode"
    @close="authMode = null"
    @guest="onAuthenticated"
    @authenticated="onAuthenticated"
  />

  <div v-else-if="showLanding" class="min-h-screen bg-[#030407] text-[#F5F7FF] flex flex-col">
    <HeroSection
      @start-analyse="enterWorkspace('clarify')"
      @open-module="enterWorkspace"
      @try-demo="runLiveDemo"
      @open-auth="(m) => (authMode = m)"
    />
    <FeaturesCarousel3D @open-feature="enterWorkspace" />
    <ArchitectureFooter @open-module="enterWorkspace" />
    <ChatbotWidget v-model:open="chatOpen" />
  </div>

  <div v-else class="flex h-screen overflow-hidden bg-[#030407] text-[#F5F7FF]">
    <SidebarNav
      :mobile-open="mobileSidebarOpen"
      @close-mobile="mobileSidebarOpen = false"
      @open-landing="showLanding = true"
    />

    <div class="flex-1 flex flex-col min-w-0 overflow-hidden">
      <Navbar
        :has-analysis="store.hasAnalysis"
        @open-export="exportOpen = true"
        @open-landing="showLanding = true"
        @open-auth="(m) => (authMode = m)"
        @toggle-mobile="mobileSidebarOpen = !mobileSidebarOpen"
      />

      <main id="workspace-hub" class="flex-1 overflow-y-auto">
        <HomeDashboardView v-if="ws.activeModule === 'home'" />

        <!-- BriefReady Core Request Analyzer + Results -->
        <template v-else-if="ws.activeModule === 'clarify'">
          <JourneyBar />
          <RequestWorkspace />
          <AnalysisDashboard @open-export="exportOpen = true" @preview-client="openClientPreview" />
        </template>

        <!-- Direct Sidebar Sub-Pages for BriefReady Tools (preserving every feature) -->
        <div v-else-if="isBriefReadySubModule" class="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
          <div v-if="!store.hasAnalysis" class="rounded-2xl bg-[#080C18] border border-white/10 p-10 text-center space-y-3">
            <h2 class="text-lg font-grotesk font-bold text-white">No Active Brief Analyzed Yet</h2>
            <p class="text-xs text-[#93A0C0] max-w-md mx-auto">
              Analyze a client message, screenshot, PDF/DOCX, or voice note first to use this tool.
            </p>
            <button type="button" @click="ws.setModule('clarify')" class="lime-btn px-5 py-2.5 rounded-full text-xs font-bold uppercase">
              Analyze Client Request
            </button>
          </div>
          <template v-else>
            <ClarificationAgent v-if="ws.activeModule === 'clarification-agent'" />
            <ScopeChangeTracker v-else-if="ws.activeModule === 'scope-change'" />
            <div v-else-if="ws.activeModule === 'readiness'" class="space-y-6">
              <div class="max-w-md">
                <ReadinessOrb3D :score="store.readinessScore" :status="store.readinessStatus" />
              </div>
              <ConflictsAndWarnings />
            </div>
            <TraceabilityMatrix v-else-if="ws.activeModule === 'traceability'" />
          </template>
        </div>

        <!-- Workspace & Communication & Productivity Modules -->
        <ProjectWorkspace v-else-if="ws.activeModule === 'projects' || ws.activeModule === 'tasks'" />
        <CalendarAgentView v-else-if="ws.activeModule === 'calendar'" />
        <ClientsView v-else-if="ws.activeModule === 'clients'" />
        <KnowledgeHubView v-else-if="ws.activeModule === 'documents'" />
        <EmailAgentView v-else-if="ws.activeModule === 'email'" />
        <MessagesView v-else-if="ws.activeModule === 'messages'" />
        <MeetingAssistantView v-else-if="ws.activeModule === 'meetings'" />
        <FollowUpsView v-else-if="ws.activeModule === 'follow-ups'" />
        <IntegrationsView v-else-if="ws.activeModule === 'integrations'" />
        <ProductivityPagesView
          v-else-if="['briefs', 'automations', 'activity', 'reports'].includes(ws.activeModule)"
          :mode="ws.activeModule"
        />

      </main>
    </div>

    <ExportModal :open="exportOpen" @close="exportOpen = false" @preview-client="openClientPreview" />
    <ChatbotWidget v-model:open="chatOpen" />
  </div>
</template>

<script setup>
import { computed, onMounted, ref, defineAsyncComponent } from 'vue';
import { useBriefStore } from '@/stores/briefStore';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import SidebarNav from '@/components/SidebarNav.vue';
import JourneyBar from '@/components/JourneyBar.vue';
import AuthGlassPage from '@/components/AuthGlassPage.vue';
import HeroSection from '@/components/HeroSection.vue';
import FeaturesCarousel3D from '@/components/FeaturesCarousel3D.vue';
import Navbar from '@/components/Navbar.vue';
import HomeDashboardView from '@/components/HomeDashboardView.vue';
import RequestWorkspace from '@/components/RequestWorkspace.vue';
import AnalysisDashboard from '@/components/AnalysisDashboard.vue';
import ClarificationAgent from '@/components/ClarificationAgent.vue';
import ScopeChangeTracker from '@/components/ScopeChangeTracker.vue';
import ConflictsAndWarnings from '@/components/ConflictsAndWarnings.vue';
const ReadinessOrb3D = defineAsyncComponent(() => import('@/components/ReadinessOrb3D.vue'));
import TraceabilityMatrix from '@/components/TraceabilityMatrix.vue';
import ProjectWorkspace from '@/components/ProjectWorkspace.vue';
import CalendarAgentView from '@/components/CalendarAgentView.vue';
import ClientsView from '@/components/ClientsView.vue';
import KnowledgeHubView from '@/components/KnowledgeHubView.vue';
import EmailAgentView from '@/components/EmailAgentView.vue';
import MessagesView from '@/components/MessagesView.vue';
import MeetingAssistantView from '@/components/MeetingAssistantView.vue';
import FollowUpsView from '@/components/FollowUpsView.vue';
import IntegrationsView from '@/components/IntegrationsView.vue';
import ProductivityPagesView from '@/components/ProductivityPagesView.vue';
import ArchitectureFooter from '@/components/ArchitectureFooter.vue';
import ExportModal from '@/components/ExportModal.vue';
import ChatbotWidget from '@/components/ChatbotWidget.vue';
import ClientAnswerPage from '@/components/ClientAnswerPage.vue';

const store = useBriefStore();
const ws = useWorkspaceStore();
const showLanding = ref(true);
const authMode = ref(null);
const exportOpen = ref(false);
const chatOpen = ref(false);
const mobileSidebarOpen = ref(false);
const clientPayload = ref(null);

const isBriefReadySubModule = computed(() =>
  ['clarification-agent', 'scope-change', 'readiness', 'traceability'].includes(ws.activeModule)
);

function enterWorkspace(mod = 'home') {
  ws.setModule(mod || 'home');
  showLanding.value = false;
}

function onAuthenticated() {
  authMode.value = null;
  ws.setModule('clarify');
  showLanding.value = false;
}

async function runLiveDemo() {
  showLanding.value = false;
  ws.setModule('clarify');
  await store.runAnalysis();
}

onMounted(() => {
  ws.refreshIntegrations();
  ws.fetchAuthSession();
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('clientMode') === '1' && params.get('brief')) {
      const b64 = params.get('brief').replace(/-/g, '+').replace(/_/g, '/');
      const json = decodeURIComponent(escape(atob(b64)));
      clientPayload.value = JSON.parse(json);
    } else if (params.get('oauth')) {
      showLanding.value = false;
      ws.setModule('integrations');
    } else if (params.get('view') === 'workspace') {
      showLanding.value = false;
      const mod = params.get('module');
      if (mod && /^[a-z-]{2,30}$/.test(mod)) ws.setModule(mod);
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
</script>
