<template>
  <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
    <!-- Left: Requirement Conflict Detector + Scope Creep Early Warning -->
    <div class="lg:col-span-7 space-y-6">
      <!-- Requirement Conflict Detector -->
      <div class="glass-panel rounded-2xl p-6 space-y-4">
        <div class="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <span class="text-[10px] font-mono-code uppercase tracking-[0.2em] text-[#FF8FA3]">
              Dual-Evidence Conflict Check
            </span>
            <h3 class="text-lg font-grotesk font-semibold text-white">
              Requirement Conflict Detector ({{ store.analysis.conflicts.length }})
            </h3>
          </div>
          <GitCompare class="w-5 h-5 text-[#FF8FA3]" />
        </div>

        <div
          v-if="store.analysis.conflicts.length === 0"
          class="p-4 rounded-xl bg-[#030407] border border-[#BFE268]/30 text-xs text-[#BFE268] flex items-center gap-2"
        >
          <CheckCircle2 class="w-4 h-4" />
          No contradictory statements detected in the current client message.
        </div>

        <div
          v-for="conflict in store.analysis.conflicts"
          :key="conflict.id"
          class="p-4 rounded-xl bg-[#030407] border space-y-3"
          :class="conflict.resolved ? 'border-[#BFE268]/45 opacity-75' : 'border-[#FF4D6D]/45'"
        >
          <div class="flex items-start justify-between gap-3">
            <div>
              <span class="text-[10px] font-mono-code uppercase text-[#FF8FA3]">
                {{ conflict.severity }} conflict
              </span>
              <h4 class="text-sm font-semibold text-white">{{ conflict.title }}</h4>
            </div>
            <button
              type="button"
              @click="store.toggleConflictResolved(conflict.id)"
              class="px-3 py-1 rounded-full text-[11px] font-mono-code border transition-colors"
              :class="
                conflict.resolved
                  ? 'border-[#BFE268] text-[#BFE268] bg-[#BFE268]/15'
                  : 'border-white/20 text-[#DCE7FF] hover:border-[#BFE268]'
              "
            >
              {{ conflict.resolved ? 'Aligned' : 'Mark Resolved' }}
            </button>
          </div>

          <p class="text-xs text-[#93A0C0]">{{ conflict.description }}</p>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div
              @mouseenter="store.highlightQuote(conflict.quoteA)"
              @mouseleave="store.clearHighlight()"
              class="p-2.5 rounded-lg bg-[#1558C9]/15 border border-[#1558C9]/40 text-xs font-mono-code text-[#B8D0FF] cursor-pointer"
            >
              Statement A: "{{ conflict.quoteA }}"
            </div>
            <div
              @mouseenter="store.highlightQuote(conflict.quoteB)"
              @mouseleave="store.clearHighlight()"
              class="p-2.5 rounded-lg bg-[#FF4D6D]/15 border border-[#FF4D6D]/40 text-xs font-mono-code text-[#FFB3C0] cursor-pointer"
            >
              Statement B: "{{ conflict.quoteB }}"
            </div>
          </div>
        </div>
      </div>

      <!-- Scope Creep Early Warning -->
      <div class="glass-panel rounded-2xl p-6 space-y-4">
        <div class="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <span class="text-[10px] font-mono-code uppercase tracking-[0.2em] text-[#BFE268]">
              Risk Signal Detection
            </span>
            <h3 class="text-lg font-grotesk font-semibold text-white">
              Scope Creep Early Warning ({{ store.analysis.scopeWarnings.length }})
            </h3>
          </div>
          <Flame class="w-5 h-5 text-[#BFE268]" />
        </div>

        <div
          v-if="store.analysis.scopeWarnings.length === 0"
          class="p-4 rounded-xl bg-[#030407] border border-white/10 text-xs text-[#93A0C0]"
        >
          No open-ended revision or catch-all scope creep signals detected.
        </div>

        <div
          v-for="warn in store.analysis.scopeWarnings"
          :key="warn.id"
          @mouseenter="store.highlightQuote(warn.quote)"
          @mouseleave="store.clearHighlight()"
          class="p-4 rounded-xl bg-[#030407] border border-[#BFE268]/30 space-y-2"
        >
          <div class="flex items-center justify-between">
            <span class="text-sm font-semibold text-white">{{ warn.signal }}</span>
            <span class="text-[10px] font-mono-code uppercase text-[#BFE268]">
              {{ warn.severity }} risk
            </span>
          </div>
          <div class="px-2.5 py-1.5 rounded bg-[#BFE268]/10 text-xs font-mono-code text-[#DFEEB3]">
            Trigger Quote: "{{ warn.quote }}"
          </div>
          <p class="text-xs text-[#93A0C0]">{{ warn.explanation }}</p>
        </div>
      </div>
    </div>

    <!-- Right: Transparent Rule-Based Readiness & Risk Breakdown -->
    <div class="lg:col-span-5 glass-panel rounded-2xl p-6 space-y-4">
      <div class="border-b border-white/10 pb-3">
        <span class="text-[10px] font-mono-code uppercase tracking-[0.2em] text-[#4B8BFF]">
          Rule-Based Audit
        </span>
        <h3 class="text-lg font-grotesk font-semibold text-white">
          Readiness & Risk Breakdown
        </h3>
      </div>

      <div class="p-4 rounded-xl bg-[#030407] border border-[#1558C9]/35 flex items-center justify-between">
        <div>
          <div class="text-xs text-[#93A0C0]">Calculated Status</div>
          <div class="text-base font-grotesk font-bold text-white mt-0.5">
            {{ store.analysis.readiness.status }}
          </div>
        </div>
        <div class="text-3xl font-grotesk font-bold text-[#BFE268]">
          {{ store.analysis.readiness.score }}%
        </div>
      </div>

      <div class="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
        <div
          v-if="store.analysis.readiness.risks.length === 0"
          class="p-4 rounded-xl bg-[#BFE268]/10 border border-[#BFE268]/35 text-xs text-[#BFE268]"
        >
          Zero active risk deductions! This brief is clear and ready for formal estimation.
        </div>

        <div
          v-for="(risk, idx) in store.analysis.readiness.risks"
          :key="idx"
          class="p-3.5 rounded-xl bg-[#030407] border border-white/10 space-y-1"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-semibold text-white">{{ risk.label }}</span>
            <span class="text-xs font-mono-code text-[#FF8FA3]">-{{ risk.deduction }} pts</span>
          </div>
          <p class="text-xs text-[#93A0C0]">{{ risk.reason }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { CheckCircle2, Flame, GitCompare } from 'lucide-vue-next';
import { useBriefStore } from '@/stores/briefStore';

const store = useBriefStore();
</script>
