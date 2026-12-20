<template>
  <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <!-- Column 1: Confirmed (Explicitly stated + verbatim quote) -->
    <div class="glass-panel rounded-2xl p-5 flex flex-col gap-4 border-[#D4FF24]/30">
      <div class="flex items-center justify-between border-b border-white/10 pb-3">
        <div class="flex items-center gap-2">
          <CheckCircle2 class="w-4 h-4 text-[#D4FF24]" />
          <h3 class="font-grotesk font-semibold text-white text-sm uppercase tracking-wider">
            Confirmed
          </h3>
        </div>
        <span class="px-2.5 py-0.5 rounded-full text-xs font-mono-code bg-[#D4FF24]/15 text-[#D4FF24]">
          {{ store.analysis.confirmed.length }}
        </span>
      </div>

      <p class="text-xs text-[#93A0C0]">
        Explicitly stated by the client with a verified verbatim quote. Click to edit or reject.
      </p>

      <div v-if="store.analysis.confirmed.length === 0" class="text-xs text-[#93A0C0] italic py-4">
        No explicit deliverables confirmed yet.
      </div>

      <div
        v-for="item in store.analysis.confirmed"
        :key="item.id"
        @mouseenter="store.highlightQuote(item.quote)"
        @mouseleave="store.clearHighlight()"
        class="p-4 rounded-xl bg-[#030407]/90 border transition-all space-y-2.5"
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

    <!-- Column 2: Unclear (Ambiguous wording + Tap-to-answer options + Adaptive feedback) -->
    <div class="glass-panel rounded-2xl p-5 flex flex-col gap-4 border-[#1558C9]/45">
      <div class="flex items-center justify-between border-b border-white/10 pb-3">
        <div class="flex items-center gap-2">
          <HelpCircle class="w-4 h-4 text-[#4B8BFF]" />
          <h3 class="font-grotesk font-semibold text-white text-sm uppercase tracking-wider">
            Unclear
          </h3>
        </div>
        <span class="px-2.5 py-0.5 rounded-full text-xs font-mono-code bg-[#1558C9]/25 text-[#93B8FF]">
          {{ store.analysis.unclear.length }}
        </span>
      </div>

      <p class="text-xs text-[#93A0C0]">
        Mentioned by client but ambiguous. Tap a preset or type a measurable definition.
      </p>

      <div v-if="store.analysis.unclear.length === 0" class="text-xs text-[#93A0C0] italic py-4">
        No ambiguous terms flagged.
      </div>

      <div
        v-for="item in store.analysis.unclear"
        :key="item.id"
        @mouseenter="store.highlightQuote(item.quote)"
        @mouseleave="store.clearHighlight()"
        class="p-4 rounded-xl bg-[#030407]/90 border transition-all space-y-2.5"
        :class="
          item.userStatus === 'clarified'
            ? 'border-[#D4FF24]/45'
            : item.userStatus === 'rejected'
              ? 'border-white/10 opacity-50'
              : 'border-[#1558C9]/45 hover:border-[#4B8BFF]'
        "
      >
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

        <!-- Tap-to-answer options -->
        <div v-if="item.quickOptions?.length" class="flex flex-wrap gap-1.5 pt-1">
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

        <div class="flex gap-2 pt-1">
          <input
            type="text"
            :value="item.resolvedValue || ''"
            @change="(e) => store.promoteUnclearToClarified(item.id, e.target.value)"
            placeholder="Or define custom measurable spec..."
            class="flex-1 rounded-lg bg-[#080B14] border border-white/15 px-3 py-1.5 text-xs text-white placeholder-[#5B6B92] focus:outline-none focus:border-[#D4FF24]"
          />
        </div>
      </div>
    </div>

    <!-- Column 3: Missing (Planning gaps, never fabricated as requirements) -->
    <div class="glass-panel rounded-2xl p-5 flex flex-col gap-4 border-[#FF4D6D]/30">
      <div class="flex items-center justify-between border-b border-white/10 pb-3">
        <div class="flex items-center gap-2">
          <AlertTriangle class="w-4 h-4 text-[#FF6B86]" />
          <h3 class="font-grotesk font-semibold text-white text-sm uppercase tracking-wider">
            Missing Decisions
          </h3>
        </div>
        <span class="px-2.5 py-0.5 rounded-full text-xs font-mono-code bg-[#FF4D6D]/20 text-[#FF8FA3]">
          {{ store.analysis.missing.length }}
        </span>
      </div>

      <p class="text-xs text-[#93A0C0]">
        Absent planning decisions. Shown explicitly as gaps—never guessed or assumed.
      </p>

      <div v-if="store.analysis.missing.length === 0" class="text-xs text-[#D4FF24] py-4">
        All core planning decisions were addressed in the request.
      </div>

      <div
        v-for="item in store.analysis.missing"
        :key="item.id"
        class="p-4 rounded-xl bg-[#030407]/90 border space-y-2.5"
        :class="
          item.userStatus !== 'missing' ? 'border-[#D4FF24]/45' : 'border-[#FF4D6D]/35'
        "
      >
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

        <div class="flex items-center gap-2 pt-1">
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
</script>
