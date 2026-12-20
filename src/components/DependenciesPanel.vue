<template>
  <div class="glass-panel rounded-2xl p-6 space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-3">
      <div>
        <span class="text-[10px] font-mono-code uppercase tracking-[0.22em] text-[#4B8BFF]">
          Owner & Gate Conditions
        </span>
        <h3 class="text-lg font-grotesk font-semibold text-white">
          Client Dependencies & Deadline Check
        </h3>
        <p class="text-xs text-[#93A0C0] mt-0.5">
          Lists stated or implied external dependencies, owners, and deadline conditions without fabricating delay predictions.
        </p>
      </div>
      <Link2 class="w-5 h-5 text-[#D4FF24]" />
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div
        v-for="dep in store.analysis.dependencies"
        :key="dep.id"
        @mouseenter="dep.quote && store.highlightQuote(dep.quote)"
        @mouseleave="store.clearHighlight()"
        class="p-4 rounded-xl bg-[#030407] border border-[#1558C9]/35 hover:border-[#D4FF24]/50 transition-colors space-y-2.5"
      >
        <div class="flex items-center justify-between gap-2">
          <span class="text-sm font-semibold text-white">{{ dep.dependency }}</span>
          <span
            class="px-2.5 py-0.5 rounded-full text-[10px] font-mono-code uppercase"
            :class="
              dep.owner === 'Client'
                ? 'bg-[#D4FF24]/15 text-[#D4FF24] border border-[#D4FF24]/40'
                : 'bg-[#1558C9]/20 text-[#93B8FF] border border-[#1558C9]/50'
            "
          >
            Owner: {{ dep.owner }}
          </span>
        </div>

        <p class="text-xs text-[#93A0C0] leading-relaxed">
          {{ dep.deadlineCondition }}
        </p>

        <div
          v-if="dep.quote"
          class="px-2.5 py-1 rounded bg-[#1558C9]/15 text-[11px] font-mono-code text-[#B8D0FF]"
        >
          Trigger Evidence: "{{ dep.quote }}"
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { Link2 } from 'lucide-vue-next';
import { useBriefStore } from '@/stores/briefStore';

const store = useBriefStore();
</script>
