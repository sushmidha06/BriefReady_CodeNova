<template>
  <div class="space-y-6">
    <!-- Unified Clarification Mode Switcher -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="text-xl font-grotesk font-bold text-white">Client Clarification &amp; Messaging</h2>
        <p class="text-xs text-[#93A0C0] mt-0.5">
          Draft grouped clarification messages for clients, send over connected apps or copy for WhatsApp, and apply replies directly to your brief.
        </p>
      </div>

      <div class="inline-flex rounded-full bg-[#080C18] border border-white/10 p-1">
        <button
          type="button"
          @click="subView = 'comms'"
          class="px-4 py-1.5 rounded-full text-xs font-medium transition-colors"
          :class="subView === 'comms' ? 'bg-[#BFE268] text-[#030407] font-bold' : 'text-[#B8C7E8] hover:text-white'"
        >
          Client Message &amp; Reply Hub
        </button>
        <button
          type="button"
          @click="subView = 'guided'"
          class="px-4 py-1.5 rounded-full text-xs font-medium transition-colors"
          :class="subView === 'guided' ? 'bg-[#BFE268] text-[#030407] font-bold' : 'text-[#B8C7E8] hover:text-white'"
        >
          Question Matrix ({{ store.pendingQuestions.length }} Open)
        </button>
      </div>
    </div>

    <ClarificationCommsHub v-if="subView === 'comms'" />

    <div v-else class="grid grid-cols-1 lg:grid-cols-12 gap-6">
    <!-- Left: Interactive Clarification Agent (1 high-impact question at a time) -->
    <div class="lg:col-span-5">
      <TiltCard3D accent="lime" :max-tilt="3">
        <div class="p-6 space-y-5">
          <div class="flex items-center justify-between">
            <div>
              <span class="text-[10px] font-mono-code uppercase tracking-[0.22em] text-[#BFE268]">
                Interactive Agent • Guided Mode
              </span>
              <h3 class="text-lg font-grotesk font-semibold text-white mt-0.5">
                Next High-Impact Question
              </h3>
            </div>
            <Bot class="w-5 h-5 text-[#BFE268]" />
          </div>

          <div
            v-if="currentQuestion"
            class="p-5 rounded-2xl bg-[#030407] border border-[#BFE268]/35 space-y-4"
          >
            <div class="flex items-center justify-between gap-2">
              <span
                class="px-2.5 py-0.5 rounded-full text-[10px] font-mono-code uppercase"
                :class="priorityBadge(currentQuestion.priority)"
              >
                {{ currentQuestion.priority }} Priority • {{ currentQuestion.impactArea }}
              </span>
              <span class="text-[11px] font-mono-code text-[#93A0C0]">
                {{ store.pendingQuestions.length }} remaining
              </span>
            </div>

            <p class="text-base font-medium text-white leading-snug">
              {{ currentQuestion.question }}
            </p>

            <!-- Tap-to-answer options -->
            <div v-if="currentQuestion.quickOptions?.length" class="flex flex-wrap gap-1.5">
              <button
                v-for="opt in currentQuestion.quickOptions"
                :key="opt"
                type="button"
                @click="agentAnswer = opt; submitAgentAnswer()"
                class="px-3 py-1 rounded-full text-[11px] border border-[#1558C9]/50 bg-[#080B14] text-[#DCE7FF] hover:border-[#BFE268] hover:text-[#BFE268] transition-colors"
              >
                {{ opt }}
              </button>
            </div>

            <div class="space-y-3">
              <input
                v-model="agentAnswer"
                type="text"
                @keyup.enter="submitAgentAnswer"
                placeholder="Type client response or agreed decision..."
                class="w-full rounded-xl bg-[#080B14] border border-[#1558C9]/50 px-4 py-2.5 text-sm text-white placeholder-[#5B6B92] focus:outline-none focus:border-[#BFE268]"
              />
              <div class="flex items-center justify-between gap-2">
                <button
                  type="button"
                  @click="skipQuestion"
                  class="px-3.5 py-2 rounded-full text-xs text-[#93A0C0] hover:text-white border border-white/10"
                >
                  Skip for Now
                </button>
                <button
                  type="button"
                  @click="submitAgentAnswer"
                  :disabled="!agentAnswer.trim()"
                  class="lime-btn px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wider disabled:opacity-50"
                >
                  Apply & Update Brief
                </button>
              </div>
            </div>
          </div>

          <div
            v-else
            class="p-6 rounded-2xl bg-[#030407] border border-[#BFE268]/45 text-center space-y-2"
          >
            <CheckCircle2 class="w-8 h-8 text-[#BFE268] mx-auto" />
            <div class="text-base font-grotesk font-semibold text-white">
              All Clarification Questions Resolved
            </div>
            <p class="text-xs text-[#93A0C0]">
              Your draft brief and Readiness Score have been updated with every answer.
            </p>
          </div>
        </div>
      </TiltCard3D>
    </div>

    <!-- Right: Full Prioritised Questions Matrix -->
    <div class="lg:col-span-7 glass-panel rounded-2xl p-6 space-y-4">
      <div class="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <span class="text-[10px] font-mono-code uppercase tracking-[0.2em] text-[#4B8BFF]">
            Ranked by Scope, Quote & Deadline Impact
          </span>
          <h3 class="text-lg font-grotesk font-semibold text-white">
            All Clarification Questions ({{ store.analysis.questions.length }})
          </h3>
        </div>
        <span class="text-xs font-mono-code text-[#BFE268]">
          {{ store.answeredQuestions.length }}/{{ store.analysis.questions.length }} Answered
        </span>
      </div>

      <div class="space-y-3 max-h-[430px] overflow-y-auto pr-1">
        <div
          v-for="(q, idx) in store.analysis.questions"
          :key="q.id"
          class="p-4 rounded-xl bg-[#030407] border transition-all space-y-2.5"
          :class="q.answered ? 'border-[#BFE268]/45' : 'border-white/10'"
        >
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <span class="text-xs font-mono-code text-[#93A0C0]">#{{ idx + 1 }}</span>
              <span
                class="px-2 py-0.5 rounded text-[10px] font-mono-code uppercase"
                :class="priorityBadge(q.priority)"
              >
                {{ q.priority }} • {{ q.impactArea }}
              </span>
            </div>
            <span
              class="text-[10px] font-mono-code uppercase"
              :class="q.answered ? 'text-[#BFE268]' : 'text-[#93A0C0]'"
            >
              {{ q.answered ? 'Resolved' : 'Open' }}
            </span>
          </div>

          <div class="text-sm font-medium text-white">{{ q.question }}</div>

          <div class="flex gap-2">
            <input
              type="text"
              :value="q.answer"
              @change="(e) => store.answerQuestion(q.id, e.target.value)"
              placeholder="Enter answer to auto-update brief & readiness..."
              class="flex-1 rounded-lg bg-[#080B14] border border-white/15 px-3 py-1.5 text-xs text-white placeholder-[#5B6B92] focus:outline-none focus:border-[#BFE268]"
            />
          </div>
        </div>
      </div>
    </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import { Bot, CheckCircle2 } from 'lucide-vue-next';
import { useBriefStore } from '@/stores/briefStore';
import TiltCard3D from './TiltCard3D.vue';
import ClarificationCommsHub from './ClarificationCommsHub.vue';

const store = useBriefStore();
const subView = ref('comms');
const agentAnswer = ref('');
const skipOffset = ref(0);

const currentQuestion = computed(() => {
  const open = store.pendingQuestions;
  if (open.length === 0) return null;
  return open[skipOffset.value % open.length];
});

function submitAgentAnswer() {
  if (!currentQuestion.value || !agentAnswer.value.trim()) return;
  store.answerQuestion(currentQuestion.value.id, agentAnswer.value);
  agentAnswer.value = '';
  skipOffset.value = 0;
}

function skipQuestion() {
  skipOffset.value += 1;
}

function priorityBadge(priority) {
  if (priority === 'high') return 'bg-[#FF4D6D]/20 text-[#FF8FA3] border border-[#FF4D6D]/40';
  if (priority === 'medium') return 'bg-[#1558C9]/25 text-[#93B8FF] border border-[#1558C9]/50';
  return 'bg-white/10 text-[#DCE7FF] border border-white/15';
}
</script>
