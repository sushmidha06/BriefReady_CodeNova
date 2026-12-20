<template>
  <footer class="no-print border-t border-white/10 bg-[#030407]" :class="compact ? 'py-4' : 'py-10'">
    <div v-if="compact" class="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#93A0C0]">
      <span>© 2026 BriefReady • Evidence-Checked Freelancer Workspace</span>
      <button type="button" @click="scrollTop" class="font-mono-code hover:text-white transition-colors">
        Back to top ↑
      </button>
    </div>

    <div v-else class="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
      <div class="grid grid-cols-1 md:grid-cols-12 gap-8">
        <div class="md:col-span-5 space-y-3">
          <div class="flex items-center gap-3">
            <div class="w-8 h-8 rounded-xl bg-[#0B1120] border border-[#1558C9]/60 flex items-center justify-center">
              <span class="w-2.5 h-2.5 rounded-sm bg-[#BFE268] rotate-45 block shadow-[0_0_12px_#BFE268]"></span>
            </div>
            <div>
              <div class="font-grotesk font-bold tracking-[0.18em] text-sm uppercase text-white">BriefReady</div>
              <div class="text-[10px] tracking-[0.2em] uppercase text-[#93A0C0]">Multi-Agent Productivity OS</div>
            </div>
          </div>
          <p class="text-xs text-[#93A0C0] leading-relaxed max-w-sm">
            Evidence-checked requirement clarification, task planning, email &amp; calendar automation,
            meeting summaries, and RAG document intelligence.
          </p>
        </div>

        <div class="md:col-span-3 space-y-2.5">
          <div class="text-[10px] font-mono-code uppercase tracking-[0.22em] text-[#BFE268]">Workspace</div>
          <ul class="space-y-1.5 text-xs text-[#A8B4D4]">
            <li><button type="button" @click="go('home')" class="hover:text-[#BFE268] transition-colors">Home Dashboard</button></li>
            <li><button type="button" @click="go('clarify')" class="hover:text-[#BFE268] transition-colors">BriefReady Clarifier</button></li>
            <li><button type="button" @click="go('projects')" class="hover:text-[#BFE268] transition-colors">Projects &amp; Tasks</button></li>
            <li><button type="button" @click="go('integrations')" class="hover:text-[#BFE268] transition-colors">Integrations</button></li>
          </ul>
        </div>

        <div class="md:col-span-4 space-y-2.5">
          <div class="text-[10px] font-mono-code uppercase tracking-[0.22em] text-[#4B8BFF]">Core Safeguards</div>
          <ul class="space-y-1.5 text-xs text-[#A8B4D4]">
            <li>100% Evidence Quote Guard</li>
            <li>Human Approval Before Email &amp; Calendar Writes</li>
            <li>Zero Server Retention for Pasted Requests</li>
            <li>Notion, Trello, Markdown &amp; PDF Export</li>
          </ul>
        </div>
      </div>

      <div class="pt-5 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[#93A0C0]">
        <span>© 2026 BriefReady. All rights reserved.</span>
        <button type="button" @click="scrollTop" class="font-mono-code hover:text-white transition-colors">
          Back to top ↑
        </button>
      </div>
    </div>
  </footer>
</template>

<script setup>
import { useWorkspaceStore } from '@/stores/workspaceStore';

defineProps({
  compact: { type: Boolean, default: false }
});

const emit = defineEmits(['openModule']);

const ws = useWorkspaceStore();

function scrollTop() {
  const el = document.getElementById('workspace-hub');
  if (el) el.scrollTo({ top: 0, behavior: 'smooth' });
  else window.scrollTo({ top: 0, behavior: 'smooth' });
}

function go(mod) {
  ws.setModule(mod);
  emit('openModule', mod);
  scrollTop();
}
</script>
