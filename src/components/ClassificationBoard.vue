<template>
  <div class="space-y-6">
    <!-- 1. CONFIRMED (Explicitly stated + verbatim quote) -->
    <section class="glass-panel rounded-2xl p-5 flex flex-col gap-4 border-[#D4FF24]/30">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div class="flex items-center gap-2.5">
          <CheckCircle2 class="w-4 h-4 text-[#D4FF24]" />
          <h3 class="font-grotesk font-semibold text-white text-sm uppercase tracking-wider">
            1. Confirmed Requirements
          </h3>
          <span class="px-2.5 py-0.5 rounded-full text-xs font-mono-code bg-[#D4FF24]/15 text-[#D4FF24]">
            {{ store.analysis.confirmed.length }}
          </span>
        </div>
        <p class="text-xs text-[#93A0C0]">
          Explicitly stated by the client with a verified verbatim quote. Hover to highlight, click to edit or reject.
        </p>
      </div>

      <div v-if="store.analysis.confirmed.length === 0" class="text-xs text-[#93A0C0] italic py-3">
        No explicit deliverables confirmed yet.
      </div>

      <div
        v-else
        class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 max-h-[340px] overflow-y-auto pr-1.5"
      >
        <div
          v-for="item in store.analysis.confirmed"
          :key="item.id"
          @mouseenter="store.highlightQuote(item.quote)"
          @mouseleave="store.clearHighlight()"
          class="p-4 rounded-xl bg-[#030407]/90 border transition-all flex flex-col justify-between gap-2.5"
          :class="
            item.userStatus === 'rejected'
              ? 'border-white/10 opacity-50'
              : 'border-[#D4FF24]/30 hover:border-[#D4FF24]'
          "
        >
          <div class="flex items-start justify-between gap-2">
            <div class="flex-1">
              <span class="text-[10px] font-mono-code uppercase tracking-wider text-[#D4FF24]">
                {{ item.category }} • {{ item.userStatus }}
              </span>
              <input
                v-if="editingId === item.id"
                v-model="editDraft"
                @keyup.enter="saveEdit(item.id)"
                @blur="saveEdit(item.id)"
                class="mt-1 w-full bg-[#080B14] border border-[#D4FF24] rounded-lg px-2.5 py-1 text-sm text-white"
              />
              <div v-else class="text-sm font-semibold text-white mt-0.5">
                {{ item.point }}
              </div>
            </div>

            <div class="flex items-center gap-1">
              <button
                type="button"
                @click="startEdit(item)"
                class="p-1.5 rounded-lg text-[#93A0C0] hover:text-[#D4FF24] hover:bg-white/5"
                title="Edit requirement label"
              >
                <Pencil class="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                @click="
                  store.updateConfirmedStatus(
                    item.id,
                    item.userStatus === 'rejected' ? 'accepted' : 'rejected'
                  )
                "
                class="p-1.5 rounded-lg text-[#93A0C0] hover:text-[#FF6B86] hover:bg-white/5"
                :title="item.userStatus === 'rejected' ? 'Restore item' : 'Reject item'"
              >
                <XCircle class="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div
            class="px-3 py-2 rounded-lg bg-[#D4FF24]/10 border border-[#D4FF24]/25 text-xs font-mono-code text-[#ECFF9B]"
          >
            Evidence: "{{ item.quote }}"
          </div>
        </div>
      </div>
    </section>

    <!-- 2. UNCLEAR (Ambiguous wording + Tap-to-answer chips) -->
    <section class="glass-panel rounded-2xl p-5 flex flex-col gap-4 border-[#1558C9]/45">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div class="flex items-center gap-2.5">
          <HelpCircle class="w-4 h-4 text-[#4B8BFF]" />
          <h3 class="font-grotesk font-semibold text-white text-sm uppercase tracking-wider">
            2. Unclear Expressions
          </h3>
          <span class="px-2.5 py-0.5 rounded-full text-xs font-mono-code bg-[#1558C9]/25 text-[#93B8FF]">
            {{ store.analysis.unclear.length }}
          </span>
        </div>
        <p class="text-xs text-[#93A0C0]">
          Mentioned by client but ambiguous. Tap a preset chip or type a measurable definition.
        </p>
      </div>

      <div v-if="store.analysis.unclear.length === 0" class="text-xs text-[#93A0C0] italic py-3">
        No ambiguous terms flagged.
      </div>

      <div
        v-else
        class="grid grid-cols-1 md:grid-cols-2 gap-3.5 max-h-[380px] overflow-y-auto pr-1.5"
      >
        <div
          v-for="item in store.analysis.unclear"
          :key="item.id"
          @mouseenter="store.highlightQuote(item.quote)"
          @mouseleave="store.clearHighlight()"
          class="p-4 rounded-xl bg-[#030407]/90 border transition-all flex flex-col justify-between gap-2.5"
          :class="
            item.userStatus === 'clarified'
              ? 'border-[#D4FF24]/45'
              : item.userStatus === 'rejected'
                ? 'border-white/10 opacity-50'
                : 'border-[#1558C9]/45 hover:border-[#4B8BFF]'
          "
        >
          <div class="space-y-2.5">
            <div class="flex items-start justify-between gap-2">
              <div>
                <span class="text-[10px] font-mono-code uppercase tracking-wider text-[#93B8FF]">
                  {{ item.userStatus === 'clarified' ? 'Clarified' : 'Needs Clarity' }}
                </span>
                <div class="text-sm font-semibold text-white mt-0.5">{{ item.point }}</div>
              </div>
              <div class="flex items-center gap-1">
                <button
                  v-if="item.ruleTag && item.userStatus !== 'rejected'"
                  type="button"
                  @click="store.rejectUnclear(item.id, true)"
                  class="px-2 py-1 rounded text-[10px] font-mono-code text-[#93A0C0] hover:text-[#FF8FA3] border border-white/10"
                  title="Reject and teach BriefReady to suppress this rule"
                >
                  Suppress
                </button>
                <button
                  type="button"
                  @click="store.rejectUnclear(item.id, false)"
                  class="p-1.5 rounded-lg text-[#93A0C0] hover:text-[#FF6B86]"
                  title="Dismiss or restore unclear item"
                >
                  <XCircle class="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div
              class="px-3 py-1.5 rounded-lg bg-[#1558C9]/15 border border-[#1558C9]/40 text-xs font-mono-code text-[#B8D0FF]"
            >
              Quote: "{{ item.quote }}"
            </div>

            <p class="text-xs text-[#93A0C0] leading-relaxed">{{ item.reason }}</p>
          </div>

          <div class="space-y-2 pt-1">
            <!-- Tap-to-answer options -->
            <div v-if="item.quickOptions?.length" class="flex flex-wrap gap-1.5">
              <button
                v-for="opt in item.quickOptions"
                :key="opt"
                type="button"
                @click="store.promoteUnclearToClarified(item.id, opt)"
                class="px-2.5 py-1 rounded-full text-[10px] border transition-colors"
                :class="
                  item.resolvedValue === opt
                    ? 'border-[#D4FF24] bg-[#D4FF24]/15 text-[#D4FF24]'
                    : 'border-white/15 bg-[#080B14] text-[#B8C7E8] hover:border-[#D4FF24]'
                "
              >
                {{ opt }}
              </button>
            </div>

            <input
              type="text"
              :value="item.resolvedValue || ''"
              @change="(e) => store.promoteUnclearToClarified(item.id, e.target.value)"
              placeholder="Or define custom measurable spec..."
              class="w-full rounded-lg bg-[#080B14] border border-white/15 px-3 py-1.5 text-xs text-white placeholder-[#5B6B92] focus:outline-none focus:border-[#D4FF24]"
            />
          </div>
        </div>
      </div>
    </section>

    <!-- 3. MISSING DECISIONS (Planning gaps, never fabricated as requirements) -->
    <section class="glass-panel rounded-2xl p-5 flex flex-col gap-4 border-[#FF4D6D]/30">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div class="flex items-center gap-2.5">
          <AlertTriangle class="w-4 h-4 text-[#FF6B86]" />
          <h3 class="font-grotesk font-semibold text-white text-sm uppercase tracking-wider">
            3. Missing Decisions
          </h3>
          <span class="px-2.5 py-0.5 rounded-full text-xs font-mono-code bg-[#FF4D6D]/20 text-[#FF8FA3]">
            {{ store.analysis.missing.length }}
          </span>
        </div>
        <p class="text-xs text-[#93A0C0]">
          Absent planning decisions shown explicitly as gaps—tap a chip or record an answer when confirmed.
        </p>
      </div>

      <div v-if="store.analysis.missing.length === 0" class="text-xs text-[#D4FF24] py-3">
        All core planning decisions were addressed in the request.
      </div>

      <div
        v-else
        class="grid grid-cols-1 md:grid-cols-2 gap-3.5 max-h-[420px] overflow-y-auto pr-1.5"
      >
        <div
          v-for="item in store.analysis.missing"
          :key="item.id"
          class="p-4 rounded-xl bg-[#030407]/90 border flex flex-col justify-between gap-2.5"
          :class="
            item.userStatus !== 'missing' ? 'border-[#D4FF24]/45' : 'border-[#FF4D6D]/35'
          "
        >
          <div class="space-y-2">
            <div class="flex items-center justify-between gap-2">
              <span
                class="px-2 py-0.5 rounded text-[10px] font-mono-code uppercase"
                :class="
                  item.impact === 'high'
                    ? 'bg-[#FF4D6D]/20 text-[#FF8FA3]'
                    : 'bg-[#1558C9]/25 text-[#93B8FF]'
                "
              >
                {{ item.impact }} impact • {{ item.category }}
              </span>
              <span class="text-[10px] font-mono-code uppercase text-[#93A0C0]">
                {{ item.userStatus }}
              </span>
            </div>

            <div class="text-sm font-semibold text-white">{{ item.decision }}</div>
            <p class="text-xs text-[#93A0C0] leading-relaxed">{{ item.reason }}</p>
          </div>

          <div class="space-y-2 pt-1">
            <div v-if="missingChips(item.id).length" class="flex flex-wrap gap-1.5">
              <button
                v-for="opt in missingChips(item.id)"
                :key="opt"
                type="button"
                @click="store.resolveMissingDecision(item.id, opt, 'answered')"
                class="px-2.5 py-1 rounded-full text-[10px] border transition-colors"
                :class="
                  item.resolvedValue === opt
                    ? 'border-[#D4FF24] bg-[#D4FF24]/15 text-[#D4FF24]'
                    : 'border-white/15 bg-[#080B14] text-[#B8C7E8] hover:border-[#D4FF24]'
                "
              >
                {{ opt }}
              </button>
            </div>

            <div class="flex items-center gap-2">
              <input
                type="text"
                :value="item.resolvedValue || ''"
                @change="(e) => store.resolveMissingDecision(item.id, e.target.value, 'answered')"
                placeholder="Record client answer..."
                class="flex-1 rounded-lg bg-[#080B14] border border-white/15 px-3 py-1.5 text-xs text-white placeholder-[#5B6B92] focus:outline-none focus:border-[#D4FF24]"
              />
              <button
                type="button"
                @click="store.resolveMissingDecision(item.id, 'N/A', 'not_applicable')"
                class="px-2.5 py-1.5 rounded-lg text-[10px] font-mono-code uppercase border border-white/15 text-[#93A0C0] hover:text-white"
                title="Mark as not applicable"
              >
                N/A
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { AlertTriangle, CheckCircle2, HelpCircle, Pencil, XCircle } from 'lucide-vue-next';
import { useBriefStore } from '@/stores/briefStore';

const store = useBriefStore();
const editingId = ref(null);
const editDraft = ref('');

function startEdit(item) {
  editingId.value = item.id;
  editDraft.value = item.point;
}

function saveEdit(id) {
  if (editingId.value === id) {
    store.updateConfirmedPoint(id, editDraft.value);
    editingId.value = null;
  }
}

function missingChips(missingId) {
  const q = (store.analysis?.questions || []).find((item) => item.relatedItemId === missingId);
  return q?.quickOptions || [];
}
</script>
