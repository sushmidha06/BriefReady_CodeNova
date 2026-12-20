<template>
  <div class="min-h-screen flex flex-col bg-[#030407] text-[#F5F7FF]">
    <Navbar :has-analysis="store.hasAnalysis" @open-export="exportOpen = true" @open-chat="chatOpen = true" />

    <main class="flex-1">
      <HeroSection @try-demo="runPdfDemo" />
      <RequestWorkspace />
      <AnalysisDashboard @open-export="exportOpen = true" />
      <ArchitectureFooter />
    </main>

    <ExportModal :open="exportOpen" @close="exportOpen = false" />
    <ChatbotWidget v-model:open="chatOpen" />
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { PRESET_REQUESTS, useBriefStore } from '@/stores/briefStore';
import Navbar from '@/components/Navbar.vue';
import HeroSection from '@/components/HeroSection.vue';
import RequestWorkspace from '@/components/RequestWorkspace.vue';
import AnalysisDashboard from '@/components/AnalysisDashboard.vue';
import ArchitectureFooter from '@/components/ArchitectureFooter.vue';
import ExportModal from '@/components/ExportModal.vue';
import ChatbotWidget from '@/components/ChatbotWidget.vue';

const store = useBriefStore();
const exportOpen = ref(false);
const chatOpen = ref(false);

async function runPdfDemo() {
  store.loadPreset(PRESET_REQUESTS[0]);
  await store.runAnalysis();
  const el = document.getElementById('workspace');
  if (el) el.scrollIntoView({ behavior: 'smooth' });
}
</script>
