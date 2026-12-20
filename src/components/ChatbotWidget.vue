<template>
  <div class="no-print fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
    <!-- Chat Drawer Panel -->
    <transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0 translate-y-4 scale-95"
      enter-to-class="opacity-100 translate-y-0 scale-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100 translate-y-0 scale-100"
      leave-to-class="opacity-0 translate-y-4 scale-95"
    >
      <div
        v-if="open"
        role="dialog"
        aria-label="BriefReady AI Copilot"
        class="w-[calc(100vw-2.5rem)] sm:w-[410px] h-[540px] max-h-[80vh] rounded-3xl glass-panel-lime flex flex-col overflow-hidden shadow-[0_25px_70px_rgba(0,0,0,0.85)]"
      >
        <!-- Header -->
        <div
          class="px-5 py-4 border-b border-white/10 bg-[#050812]/95 flex items-center justify-between gap-3"
        >
          <div class="flex items-center gap-3">
            <div
              class="w-9 h-9 rounded-xl bg-[#1558C9]/25 border border-[#BFE268]/50 flex items-center justify-center shadow-[0_0_16px_rgba(191, 226, 104,0.22)]"
            >
              <Bot class="w-4 h-4 text-[#BFE268]" />
            </div>
            <div>
              <div class="flex items-center gap-2">
                <span class="font-grotesk font-bold text-sm text-white">BriefReady Copilot</span>
                <span class="w-2 h-2 rounded-full bg-[#BFE268] animate-pulse"></span>
              </div>
              <div class="text-[10px] font-mono-code uppercase tracking-[0.18em] text-[#93A0C0]">
                {{ store.hasAnalysis ? `Score: ${store.readinessScore}/100` : 'Evidence-Checked Chat' }}
              </div>
            </div>
          </div>

          <div class="flex items-center gap-1">
            <button
              type="button"
              @click="resetChat"
              class="p-1.5 rounded-lg text-[#93A0C0] hover:text-white hover:bg-white/10"
              title="Clear conversation"
            >
              <Trash2 class="w-4 h-4" />
            </button>
            <button
              type="button"
              @click="$emit('update:open', false)"
              class="p-1.5 rounded-lg text-[#93A0C0] hover:text-white hover:bg-white/10"
              title="Close chat"
            >
              <X class="w-4 h-4" />
            </button>
          </div>
        </div>

        <!-- Messages -->
        <div ref="scrollRef" class="flex-1 overflow-y-auto p-4 space-y-3 bg-[#030407]/75">
          <div
            v-for="(m, idx) in messages"
            :key="idx"
            class="flex flex-col"
            :class="m.role === 'user' ? 'items-end' : 'items-start'"
          >
            <div
              class="max-w-[88%] rounded-2xl px-4 py-3 text-xs leading-relaxed whitespace-pre-wrap break-words"
              :class="
                m.role === 'user'
                  ? 'bg-[#1558C9] text-white rounded-br-sm border border-[#4B8BFF]/40'
                  : 'bg-[#0A0F1D] text-[#E4ECFF] rounded-bl-sm border border-white/10'
              "
            >
              <div v-html="formatMarkdownLite(m.content)"></div>

              <!-- Optional interactive actions returned by assistant -->
              <div v-if="m.analysis || m.draftText || m.suggestedTab" class="flex flex-wrap gap-2 mt-3 pt-2.5 border-t border-white/10">
                <button
                  v-if="m.analysis"
                  type="button"
                  @click="loadIntoWorkspace(m)"
                  class="px-3 py-1 rounded-full text-[11px] font-bold bg-[#BFE268] text-[#030407] hover:bg-[#e5ff6e]"
                >
                  Load into Workspace
                </button>
                <button
                  v-if="m.draftText"
                  type="button"
                  @click="copyText(m.draftText, idx)"
                  class="px-3 py-1 rounded-full text-[11px] font-medium border border-[#BFE268]/50 text-[#BFE268] hover:bg-[#BFE268]/15"
                >
                  {{ copiedIdx === idx ? 'Copied!' : 'Copy Email' }}
                </button>
                <button
                  v-if="m.suggestedTab && store.hasAnalysis"
                  type="button"
                  @click="jumpToTab(m.suggestedTab)"
                  class="px-3 py-1 rounded-full text-[11px] font-medium border border-[#1558C9]/60 text-[#93B8FF] hover:text-white"
                >
                  Open Tab
                </button>
              </div>
            </div>
          </div>

          <div v-if="sending" class="flex items-start">
            <div class="px-4 py-2.5 rounded-2xl bg-[#0A0F1D] border border-[#1558C9]/40 text-xs text-[#93B8FF] flex items-center gap-2">
              <Loader2 class="w-3.5 h-3.5 animate-spin text-[#BFE268]" />
              Checking evidence...
            </div>
          </div>
        </div>

        <!-- Quick Prompts -->
        <div class="px-3.5 py-2 border-t border-white/10 bg-[#050812]/90 flex gap-1.5 overflow-x-auto">
          <button
            v-for="chip in quickPrompts"
            :key="chip"
            type="button"
            @click="sendMessage(chip)"
            :disabled="sending"
            class="shrink-0 px-2.5 py-1 rounded-full text-[10px] font-medium border border-[#1558C9]/45 bg-[#0B1120] text-[#B8C7E8] hover:border-[#BFE268] hover:text-[#BFE268] transition-colors"
          >
            {{ chip }}
          </button>
        </div>

        <!-- Input Bar -->
        <form
          @submit.prevent="sendMessage()"
          class="p-3 border-t border-white/10 bg-[#030407] flex items-center gap-2"
        >
          <input
            v-model="draftInput"
            type="text"
            placeholder="Ask about gaps, readiness, or paste a request..."
            class="flex-1 rounded-xl bg-[#0A0F1D] border border-[#1558C9]/45 px-3.5 py-2.5 text-xs text-white placeholder-[#5B6B92] focus:outline-none focus:border-[#BFE268]"
          />
          <button
            type="submit"
            :disabled="sending || !draftInput.trim()"
            class="lime-btn w-9 h-9 rounded-xl flex items-center justify-center shrink-0 disabled:opacity-50"
            aria-label="Send message"
          >
            <Send class="w-4 h-4" />
          </button>
        </form>
      </div>
    </transition>

    <!-- Floating Chat Launcher Button -->
    <button
      type="button"
      @click="$emit('update:open', !open)"
      class="group relative flex items-center gap-2.5 px-5 py-3.5 rounded-full lime-btn shadow-[0_14px_40px_rgba(191, 226, 104,0.32)]"
      aria-label="Toggle BriefReady Chatbot"
    >
      <MessageSquareCode class="w-4 h-4" />
      <span class="text-xs font-bold uppercase tracking-[0.16em]">
        {{ open ? 'Close Copilot' : 'AI Copilot' }}
      </span>
    </button>
  </div>
</template>

<script setup>
import { nextTick, ref, watch } from 'vue';
import { Bot, Loader2, MessageSquareCode, Send, Trash2, X } from 'lucide-vue-next';
import { useBriefStore } from '@/stores/briefStore';
import { useWorkspaceStore } from '@/stores/workspaceStore';

const props = defineProps({
  open: { type: Boolean, default: false }
});

const emit = defineEmits(['update:open']);

const store = useBriefStore();
const ws = useWorkspaceStore();
const scrollRef = ref(null);
const draftInput = ref('');
const sending = ref(false);
const copiedIdx = ref(-1);

const quickPrompts = [
  "What's missing?",
  'Check project tasks & next actions',
  'Suggest free calendar slots',
  'Draft client reply email'
];

const initialGreeting = () => ({
  role: 'assistant',
  content:
    "Hi! I'm **BriefReady Copilot**. Ask me about missing decisions, Readiness deductions, client dependencies, or paste a client request with `Analyse: ...`."
});

const messages = ref([initialGreeting()]);

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatMarkdownLite(text) {
  const escaped = escapeHtml(String(text || ''));
  return escaped
    .replace(/```([\s\S]*?)```/g, '<pre class="mt-2 p-2.5 rounded-xl bg-[#030407] border border-[#1558C9]/40 font-mono-code text-[11px] text-[#DCE7FF] overflow-x-auto whitespace-pre-wrap">$1</pre>')
    .replace(/`([^`]+)`/g, '<code class="px-1 py-0.5 rounded bg-[#1558C9]/25 text-[#BFE268] font-mono-code text-[11px]">$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong class="text-white font-semibold">$1</strong>');
}

async function scrollToBottom() {
  await nextTick();
  if (scrollRef.value) {
    scrollRef.value.scrollTop = scrollRef.value.scrollHeight;
  }
}

watch(() => props.open, (isOpen) => {
  if (isOpen) scrollToBottom();
});

function resetChat() {
  messages.value = [initialGreeting()];
}

function loadIntoWorkspace(msgObj) {
  if (msgObj.analyzedRequestText) {
    store.requestText = msgObj.analyzedRequestText;
  }
  if (msgObj.analysis) {
    store.analysis = msgObj.analysis;
    store.activeTab = 'classifications';
    const el = document.getElementById('workspace');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }
}

function jumpToTab(tabId) {
  store.activeTab = tabId;
  const el = document.getElementById('workspace');
  if (el) el.scrollIntoView({ behavior: 'smooth' });
}

async function copyText(text, idx) {
  try {
    await navigator.clipboard.writeText(text);
    copiedIdx.value = idx;
    setTimeout(() => { copiedIdx.value = -1; }, 1600);
  } catch {
    copiedIdx.value = -1;
  }
}

async function sendMessage(presetText) {
  const text = (presetText ?? draftInput.value).trim();
  if (!text || sending.value) return;

  if (!presetText) draftInput.value = '';
  messages.value.push({ role: 'user', content: text });
  sending.value = true;
  await scrollToBottom();

  try {
    const history = messages.value
      .slice(0, -1)
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content }));

    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: text,
        history,
        currentRequestText: store.requestText || '',
        currentAnalysis: store.analysis || null,
        workspaceContext: {
          selectedProject: ws.selectedProject,
          tasks: ws.tasks,
          calendarEvents: ws.calendarEvents,
          ragChunks: ws.ragChunks
        }
      })
    });
    const data = await res.json();
    if (!res.ok) {
      messages.value.push({
        role: 'assistant',
        content: data.error || 'Sorry, something went wrong.'
      });
    } else {
      if (data.suggestedModule) {
        ws.setModule(data.suggestedModule);
      }
      messages.value.push({
        role: 'assistant',
        content: data.reply,
        analysis: data.analysis || null,
        analyzedRequestText: data.analyzedRequestText || '',
        draftText: data.draftText || '',
        suggestedTab: data.suggestedTab || ''
      });
    }
  } catch {
    messages.value.push({
      role: 'assistant',
      content: 'Could not reach `/api/chat`. Check that the BriefReady server is running.'
    });
  } finally {
    sending.value = false;
    await scrollToBottom();
  }
}
</script>
