<template>
  <header
    class="no-print sticky top-0 z-40 border-b border-white/10 bg-[#030407]/80 backdrop-blur-xl"
  >
    <div class="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
      <!-- Brand mark -->
      <a href="#top" class="flex items-center gap-3 group focus:outline-none">
        <div
          class="w-9 h-9 rounded-xl bg-[#0B1120] border border-[#1558C9]/60 flex items-center justify-center relative overflow-hidden group-hover:border-[#D4FF24] transition-colors"
        >
          <span class="w-3 h-3 rounded-sm bg-[#D4FF24] rotate-45 block shadow-[0_0_12px_#D4FF24]"></span>
        </div>
        <div>
          <span class="font-grotesk font-bold tracking-[0.18em] text-sm uppercase text-white block leading-none">
            BriefReady
          </span>
          <span class="text-[10px] tracking-[0.22em] uppercase text-[#93A0C0]">
            Evidence AI
          </span>
        </div>
      </a>

      <!-- Minimal uppercase navigation matching reference aesthetic -->
      <nav class="hidden md:flex items-center gap-8 text-[11px] font-medium uppercase tracking-[0.22em] text-[#A8B4D4]">
        <a href="#workspace" class="hover:text-[#D4FF24] transition-colors">Analyse</a>
        <a href="#features" class="hover:text-[#D4FF24] transition-colors">Capabilities</a>
        <a href="#architecture" class="hover:text-[#D4FF24] transition-colors">Architecture</a>
        <a href="#safety" class="hover:text-[#D4FF24] transition-colors">AI Guard</a>
      </nav>

      <!-- Actions -->
      <div class="flex items-center gap-3">
        <button
          type="button"
          @click="$emit('openChat')"
          class="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#1558C9]/60 bg-[#1558C9]/15 text-xs font-medium text-[#CFE0FF] hover:border-[#D4FF24] hover:text-[#D4FF24] transition-colors"
        >
          <MessageSquareCode class="w-3.5 h-3.5" />
          AI Chat
        </button>

        <button
          v-if="hasAnalysis"
          type="button"
          @click="$emit('openExport')"
          class="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#1558C9]/60 bg-[#1558C9]/15 text-xs font-medium text-[#CFE0FF] hover:border-[#D4FF24] hover:text-[#D4FF24] transition-colors"
        >
          <Download class="w-3.5 h-3.5" />
          Export Brief
        </button>

        <a
          href="#workspace"
          class="lime-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-[11px] font-bold uppercase tracking-[0.16em]"
        >
          Start Brief
          <ArrowRight class="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  </header>
</template>

<script setup>
import { ArrowRight, Download, MessageSquareCode } from 'lucide-vue-next';

defineProps({
  hasAnalysis: { type: Boolean, default: false }
});

defineEmits(['openExport', 'openChat']);
</script>
