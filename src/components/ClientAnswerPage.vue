<template>
  <div class="min-h-screen bg-[#030407] text-[#F5F7FF] py-10 px-4 sm:px-6">
    <div class="max-w-3xl mx-auto space-y-6">
      <!-- Top Bar -->
      <div class="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div class="flex items-center gap-3">
          <div class="w-9 h-9 rounded-xl bg-[#0B1120] border border-[#1558C9]/60 flex items-center justify-center">
            <span class="w-3 h-3 rounded-sm bg-[#D4FF24] rotate-45 block shadow-[0_0_12px_#D4FF24]"></span>
          </div>
          <div>
            <div class="text-[10px] font-mono-code uppercase tracking-[0.22em] text-[#D4FF24]">
              Client Quick Clarification • No Sign-Up Required
            </div>
            <h1 class="text-xl font-grotesk font-bold text-white">{{ payload.title }}</h1>
          </div>
        </div>

        <button
          v-if="canReturnToBuilder"
          type="button"
          @click="$emit('exitClientMode')"
          class="px-4 py-2 rounded-full text-xs border border-white/15 text-[#DCE7FF] hover:border-[#D4FF24]"
        >
          Back to Builder View
        </button>
      </div>

      <!-- Confirmed Summary -->
      <div class="glass-panel rounded-2xl p-5 space-y-3">
        <div class="text-xs font-mono-code uppercase tracking-wider text-[#D4FF24]">
          What We Understood From Your Message
        </div>
        <div class="flex flex-wrap gap-2">
          <span
            v-for="(c, idx) in payload.confirmed"
            :key="idx"
            class="px-3 py-1.5 rounded-full text-xs bg-[#D4FF24]/15 border border-[#D4FF24]/40 text-[#ECFF9B]"
          >
            ✓ {{ c.point }} ("{{ c.quote }}")
          </span>
        </div>
      </div>

      <!-- Tap-to-Answer Questions -->
      <div class="space-y-4">
        <div class="text-xs font-mono-code uppercase tracking-wider text-[#93B8FF]">
          Tap an option or type a short answer ({{ answeredCount }}/{{ localQuestions.length }} answered)
        </div>

        <div
          v-for="(q, idx) in localQuestions"
          :key="q.id || idx"
          class="glass-panel rounded-2xl p-5 space-y-3"
          :class="q.answer ? 'border-[#D4FF24]/50' : ''"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-[10px] font-mono-code uppercase text-[#93B8FF]">
              Question {{ idx + 1 }} • {{ q.impactArea }}
            </span>
            <span v-if="q.answer" class="text-[10px] font-mono-code text-[#D4FF24]">✓ Answered</span>
          </div>

          <div class="text-base font-medium text-white">{{ q.question }}</div>

          <div v-if="q.quickOptions?.length" class="flex flex-wrap gap-2">
            <button
              v-for="opt in q.quickOptions"
              :key="opt"
              type="button"
              @click="q.answer = opt"
              class="px-3.5 py-1.5 rounded-full text-xs border transition-colors"
              :class="
                q.answer === opt
                  ? 'border-[#D4FF24] bg-[#D4FF24] text-[#030407] font-bold'
                  : 'border-[#1558C9]/50 bg-[#080B14] text-[#DCE7FF] hover:border-[#D4FF24]'
              "
            >
              {{ opt }}
            </button>
          </div>

          <input
            v-model="q.answer"
            type="text"
            placeholder="Type your answer..."
            class="w-full rounded-xl bg-[#030407] border border-white/15 px-4 py-2.5 text-sm text-white placeholder-[#5B6B92] focus:outline-none focus:border-[#D4FF24]"
          />
        </div>
      </div>

      <!-- Generate Signed-Off Reply -->
      <div class="glass-panel-lime rounded-2xl p-5 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div class="text-sm font-grotesk font-semibold text-white">Ready to Send Back</div>
            <p class="text-xs text-[#93A0C0]">
              Copy your answers and paste into WhatsApp/email, or apply directly if previewing.
            </p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button
              type="button"
              @click="copyReply"
              class="lime-btn px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider"
            >
              {{ copied ? 'Copied Answers!' : 'Copy Answers' }}
            </button>
            <button
              v-if="canReturnToBuilder"
              type="button"
              @click="$emit('applyAnswers', localQuestions)"
              class="px-5 py-2.5 rounded-full text-xs font-semibold border border-[#D4FF24] text-[#D4FF24] hover:bg-[#D4FF24]/15"
            >
              Apply to BriefReady
            </button>
          </div>
        </div>

        <pre class="p-3.5 rounded-xl bg-[#030407] border border-white/10 text-xs font-mono-code text-[#DCE7FF] whitespace-pre-wrap">{{ formattedReply }}</pre>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue';

const props = defineProps({
  payload: {
    type: Object,
    required: true
  },
  canReturnToBuilder: {
    type: Boolean,
    default: false
  }
});

defineEmits(['exitClientMode', 'applyAnswers']);

const localQuestions = reactive(
  (props.payload.questions || []).map((q) => ({ ...q, answer: q.answer || '' }))
);
const copied = ref(false);

const answeredCount = computed(() => localQuestions.filter((q) => q.answer.trim()).length);

const formattedReply = computed(() => {
  const lines = [`Clarifications for: ${props.payload.title}`, ''];
  localQuestions.forEach((q, i) => {
    lines.push(`${i + 1}. ${q.question}`);
    lines.push(`   Answer: ${q.answer.trim() || 'Pending'}`);
  });
  return lines.join('\n');
});

async function copyReply() {
  await navigator.clipboard.writeText(formattedReply.value);
  copied.value = true;
  setTimeout(() => { copied.value = false; }, 1800);
}
</script>
