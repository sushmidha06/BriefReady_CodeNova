<template>
  <div class="space-y-6">
    <!-- Top Workflow Ribbon -->
    <div class="rounded-2xl bg-[#080C18] border border-white/10 p-4 flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-2 text-[11px] font-mono-code">
        <span class="px-2.5 py-1 rounded-full bg-[#BFE268]/15 text-[#BFE268] border border-[#BFE268]/30">
          {{ store.pendingQuestions.length }} Open Question(s)
        </span>
        <span class="text-[#7D8FB8]">
          Analyze Request → Draft Client Message → Preview &amp; Confirm Send → Apply Client Reply → Update Brief
        </span>
      </div>
      <div class="text-xs font-mono-code text-[#93B8FF]">
        Readiness: <span class="text-white font-bold">{{ store.readinessScore }}/100</span>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <!-- Left: Step 1 & 2 — Generate, Edit & Send Clarification Message -->
      <div class="lg:col-span-6 rounded-2xl bg-[#080C18] border border-white/10 p-6 space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span class="text-[10px] font-mono-code uppercase tracking-[0.2em] text-[#BFE268]">
              Step 1 &amp; 2 • Generate, Customize &amp; Send
            </span>
            <h3 class="text-lg font-grotesk font-semibold text-white">
              Client Clarification Message
            </h3>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <select
              v-model="tone"
              @change="rebuildDraft(false)"
              class="rounded-xl bg-[#030407] border border-white/15 px-2.5 py-1.5 text-xs text-white"
              title="Message tone"
            >
              <option value="friendly">Friendly Tone</option>
              <option value="formal">Formal Tone</option>
              <option value="concise">Concise Tone</option>
            </select>

            <button
              type="button"
              @click="toggleShorten"
              class="px-3 py-1.5 rounded-xl text-xs border transition-colors"
              :class="lengthMode === 'short' ? 'border-[#BFE268] bg-[#BFE268]/15 text-[#BFE268]' : 'border-white/15 bg-[#030407] text-[#CFE0FF] hover:border-[#1558C9]'"
            >
              {{ lengthMode === 'short' ? 'Shortened ✓' : 'Shorten' }}
            </button>

            <button
              type="button"
              @click="rebuildDraft(true)"
              :disabled="regenerating"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs border border-white/15 bg-[#030407] text-[#CFE0FF] hover:border-[#BFE268] disabled:opacity-50"
            >
              <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': regenerating }" />
              {{ regenerating ? 'Updating...' : 'Regenerate' }}
            </button>
          </div>
        </div>

        <!-- Grouped Topics Pill Preview -->
        <div v-if="groupedTopics.length" class="flex flex-wrap gap-1.5">
          <span
            v-for="g in groupedTopics"
            :key="g.id"
            class="px-2.5 py-1 rounded-full text-[10px] font-mono-code bg-[#030407] border border-[#1558C9]/40 text-[#93B8FF]"
          >
            {{ g.title }} ({{ g.items.length }})
          </span>
        </div>

        <!-- Channel Selector -->
        <div class="space-y-2">
          <div class="text-[10px] font-mono-code uppercase tracking-[0.16em] text-[#93A0C0]">
            Communication Channel
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              v-for="ch in channels"
              :key="ch.id"
              type="button"
              @click="selectChannel(ch.id)"
              class="p-2.5 rounded-xl border text-left transition-colors"
              :class="
                selectedChannel === ch.id
                  ? 'bg-[#1558C9]/25 border-[#BFE268] text-white'
                  : 'bg-[#030407] border-white/10 text-[#9FB0D6] hover:border-white/25'
              "
            >
              <div class="flex items-center justify-between gap-1">
                <span class="text-xs font-semibold">{{ ch.label }}</span>
                <span
                  class="w-2 h-2 rounded-full"
                  :class="
                    ch.noAuth
                      ? 'bg-[#BFE268]'
                      : isAppConnected(ch.id)
                        ? 'bg-emerald-400'
                        : 'bg-[#5B6B92]'
                  "
                  :title="ch.noAuth ? 'Ready (Copy & Paste)' : isAppConnected(ch.id) ? 'Connected' : 'Not Connected'"
                ></span>
              </div>
              <div class="text-[10px] text-[#7D8FB8] mt-0.5 truncate">
                {{
                  ch.noAuth
                    ? 'Copy & Paste'
                    : isAppConnected(ch.id)
                      ? 'Connected'
                      : ch.id === 'gmail'
                        ? 'Ready (Web / OAuth)'
                        : 'Setup needed'
                }}
              </div>
            </button>
          </div>
        </div>

        <!-- Optional Client Greeting Name -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-[10px] font-mono-code uppercase text-[#93A0C0] mb-1">
              Client Name
            </label>
            <input
              v-model="clientName"
              @input="rebuildDraft(false)"
              type="text"
              placeholder="e.g. Sarah"
              class="w-full rounded-xl bg-[#030407] border border-white/15 px-3 py-2 text-xs text-white focus:outline-none focus:border-[#BFE268]"
            />
          </div>

          <!-- Email Subject OR Connected Target -->
          <div v-if="selectedChannel === 'gmail'">
            <label class="block text-[10px] font-mono-code uppercase text-[#93A0C0] mb-1">
              Client Email Recipient
            </label>
            <input
              v-model="recipientEmail"
              list="briefready-client-emails"
              type="email"
              placeholder="client@company.com"
              class="w-full rounded-xl bg-[#030407] border border-white/15 px-3 py-2 text-xs text-white focus:outline-none focus:border-[#BFE268]"
            />
            <datalist id="briefready-client-emails">
              <option v-for="c in emailClients" :key="c.id" :value="c.email">{{ c.name }}</option>
            </datalist>
          </div>

          <div v-else-if="selectedChannel === 'discord'">
            <label class="block text-[10px] font-mono-code uppercase text-[#93A0C0] mb-1">
              Discord Channel
            </label>
            <div class="flex gap-1.5">
              <select
                v-if="channelOptions.length"
                v-model="selectedTargetChannel"
                class="flex-1 rounded-xl bg-[#030407] border border-white/15 px-3 py-2 text-xs text-white"
              >
                <option value="">Select conversation...</option>
                <option v-for="opt in channelOptions" :key="opt.id" :value="opt.id">{{ opt.label }}</option>
              </select>
              <input
                v-else
                v-model="selectedTargetChannel"
                type="text"
                placeholder="Discord Channel ID"
                class="flex-1 rounded-xl bg-[#030407] border border-white/15 px-3 py-2 text-xs text-white"
              />
              <button
                type="button"
                @click="loadTargetChannels"
                :disabled="!isAppConnected('discord') || loadingChannels"
                class="px-3 py-2 rounded-xl text-[11px] border border-[#1558C9]/60 text-[#CFE0FF] hover:border-[#BFE268] disabled:opacity-40"
              >
                {{ loadingChannels ? '...' : 'Load' }}
              </button>
            </div>
          </div>

          <div v-else class="flex items-end">
            <div class="w-full rounded-xl bg-[#030407] border border-[#BFE268]/30 px-3 py-2 text-[11px] text-[#BFE268]">
              WhatsApp ready — no account connection required.
            </div>
          </div>
        </div>

        <!-- Subject Line (Email only) -->
        <div v-if="selectedChannel === 'gmail'">
          <label class="block text-[10px] font-mono-code uppercase text-[#93A0C0] mb-1">
            Email Subject
          </label>
          <input
            v-model="draftSubject"
            type="text"
            class="w-full rounded-xl bg-[#030407] border border-white/15 px-3 py-2 text-xs text-white focus:outline-none focus:border-[#BFE268]"
          />
        </div>

        <!-- Connection Notice for disconnected Gmail / Discord -->
        <div
          v-if="selectedChannel === 'gmail' && !isAppConnected('gmail')"
          class="p-3 rounded-xl bg-[#030407] border border-[#1558C9]/40 flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <span class="text-[#B8C7E8]">
            No OAuth needed — click <strong class="text-white">Open in Gmail ↗</strong> or <strong class="text-white">Email App</strong> below to send pre-filled for free, or connect Gmail for direct in-app sending.
          </span>
          <button
            type="button"
            @click="ws.setModule('integrations')"
            class="px-3 py-1 rounded-full bg-[#1558C9]/25 border border-[#1558C9]/60 text-[#CFE0FF] hover:border-[#BFE268]"
          >
            Connect Gmail
          </button>
        </div>

        <div
          v-else-if="selectedChannel !== 'whatsapp' && !isAppConnected(selectedChannel)"
          class="p-3 rounded-xl bg-[#030407] border border-amber-400/30 flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <span class="text-amber-300">
            {{ channelLabel(selectedChannel) }} is not connected yet. Connect it to send directly from BriefReady, or copy this message below.
          </span>
          <button
            type="button"
            @click="ws.setModule('integrations')"
            class="px-3 py-1 rounded-full bg-[#1558C9]/25 border border-[#1558C9]/60 text-[#CFE0FF] hover:border-[#BFE268]"
          >
            Connect {{ channelLabel(selectedChannel) }}
          </button>
        </div>

        <!-- Editable Draft Message -->
        <div>
          <div class="flex items-center justify-between mb-1">
            <label class="text-[10px] font-mono-code uppercase text-[#93A0C0]">
              Editable Message Preview
            </label>
            <span class="text-[10px] font-mono-code text-[#7D8FB8]">
              {{ draftMessage.length }} chars
            </span>
          </div>
          <textarea
            v-model="draftMessage"
            rows="10"
            class="w-full rounded-xl bg-[#030407] border border-[#1558C9]/50 p-3.5 text-xs text-[#E8EEFF] leading-relaxed focus:outline-none focus:border-[#BFE268]"
          ></textarea>
        </div>

        <!-- Action Bar -->
        <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            @click="copyDraftMessage"
            class="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/15 bg-[#030407] text-xs font-medium text-[#DCE7FF] hover:border-[#BFE268]"
          >
            <Check v-if="copied" class="w-3.5 h-3.5 text-[#BFE268]" />
            <Copy v-else class="w-3.5 h-3.5" />
            {{ copied ? 'Copied Message ✓' : 'Copy Message' }}
          </button>

          <a
            v-if="selectedChannel === 'whatsapp'"
            :href="`https://wa.me/?text=${encodeURIComponent(draftMessage)}`"
            target="_blank"
            rel="noopener noreferrer"
            class="lime-btn inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wider"
          >
            <ExternalLink class="w-3.5 h-3.5" />
            Open in WhatsApp
          </a>

          <div v-else-if="selectedChannel === 'gmail' && !isAppConnected('gmail')" class="flex flex-wrap items-center gap-2">
            <a
              :href="mailtoHref"
              class="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-white/15 bg-[#030407] text-xs font-medium text-[#DCE7FF] hover:border-[#BFE268]"
            >
              <ExternalLink class="w-3.5 h-3.5" />
              Email App
            </a>
            <a
              :href="gmailComposeHref"
              target="_blank"
              rel="noopener noreferrer"
              class="lime-btn inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wider"
            >
              <ExternalLink class="w-3.5 h-3.5" />
              Open in Gmail
            </a>
          </div>

          <button
            v-else
            type="button"
            @click="openSendConfirmation"
            :disabled="!isAppConnected(selectedChannel) || !draftMessage.trim()"
            class="lime-btn inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wider disabled:opacity-40"
          >
            <Send class="w-3.5 h-3.5" />
            Preview &amp; Send via {{ channelLabel(selectedChannel) }}
          </button>
        </div>

        <!-- Explicit Confirmation Gate Before Any Real API Dispatch -->
        <div
          v-if="confirmSendOpen"
          class="p-4 rounded-2xl bg-[#030407] border border-[#BFE268]/60 space-y-3"
        >
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-[#BFE268] uppercase tracking-wider">
              Confirm Before Sending
            </span>
            <button type="button" @click="confirmSendOpen = false" class="text-xs text-[#93A0C0] hover:text-white">
              Cancel
            </button>
          </div>
          <div class="text-xs text-[#DCE7FF] space-y-1">
            <div><span class="text-[#7D8FB8]">Channel:</span> {{ channelLabel(selectedChannel) }}</div>
            <div><span class="text-[#7D8FB8]">To:</span> {{ sendTargetValue || 'Missing target!' }}</div>
            <div v-if="selectedChannel === 'gmail'">
              <span class="text-[#7D8FB8]">Subject:</span> {{ draftSubject }}
            </div>
          </div>
          <div class="max-h-36 overflow-y-auto p-3 rounded-xl bg-[#080C18] border border-white/10 text-xs text-[#B8C7E8] whitespace-pre-wrap">
            {{ draftMessage }}
          </div>
          <div class="flex justify-end gap-2">
            <button
              type="button"
              @click="confirmSendOpen = false"
              class="px-4 py-1.5 rounded-full text-xs border border-white/15 text-[#93A0C0]"
            >
              Edit More
            </button>
            <button
              type="button"
              @click="executeConfirmedSend"
              :disabled="sending || !sendTargetValue"
              class="lime-btn px-5 py-1.5 rounded-full text-xs font-bold uppercase disabled:opacity-50"
            >
              {{ sending ? 'Sending...' : 'Confirm & Send Now' }}
            </button>
          </div>
        </div>

        <!-- Real Send Feedback -->
        <div
          v-if="sendFeedback"
          class="p-3 rounded-xl border text-xs"
          :class="
            sendFeedback.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-400/40 text-emerald-300'
              : 'bg-[#FF4D6D]/10 border-[#FF4D6D]/40 text-[#FF8FA3]'
          "
        >
          {{ sendFeedback.text }}
        </div>
      </div>

      <!-- Right: Step 3 — Receive Client Reply & Update Brief -->
      <div class="lg:col-span-6 rounded-2xl bg-[#080C18] border border-white/10 p-6 space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span class="text-[10px] font-mono-code uppercase tracking-[0.2em] text-[#93B8FF]">
              Step 3 • Receive Reply &amp; Update Brief
            </span>
            <h3 class="text-lg font-grotesk font-semibold text-white">
              Client Reply Extractor
            </h3>
          </div>

          <select
            v-if="importableMessages.length"
            @change="importExistingReply"
            class="rounded-xl bg-[#030407] border border-white/15 px-3 py-1.5 text-xs text-[#CFE0FF] max-w-[220px]"
          >
            <option value="">Import synced email/chat reply...</option>
            <option v-for="m in importableMessages" :key="m.id" :value="m.id">
              {{ m.label }}
            </option>
          </select>
        </div>

        <p class="text-xs text-[#93A0C0]">
          Paste the client's reply from Email, Discord, or WhatsApp. BriefReady extracts only explicitly stated answers and recalculates your Readiness Score without assuming unanswered questions.
        </p>

        <textarea
          v-model="replyText"
          rows="6"
          placeholder="Example: Sure! Our budget is $4,500 and we need the site live by June 15. Let's use Next.js on Vercel with a clean dark UI. We will provide all copy and photos. We are not sure about blog yet."
          class="w-full rounded-xl bg-[#030407] border border-white/15 p-3.5 text-xs text-white placeholder-[#5B6B92] focus:outline-none focus:border-[#BFE268]"
        ></textarea>

        <div class="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            @click="analyzeClientReply"
            :disabled="!replyText.trim()"
            class="px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wider bg-[#1558C9] text-white hover:bg-[#1e66de] disabled:opacity-40 transition-colors"
          >
            Extract Answers from Reply
          </button>

          <span v-if="replyPreview" class="text-[11px] font-mono-code text-[#BFE268]">
            {{ replyPreview.summary }}
          </span>
        </div>

        <!-- Extracted Reply Preview -->
        <div v-if="replyPreview" class="space-y-4 border-t border-white/10 pt-4">
          <div v-if="replyPreview.matchedAnswers.length" class="space-y-2.5">
            <div class="text-[10px] font-mono-code uppercase tracking-[0.16em] text-[#BFE268]">
              Confirmed Answers Matched ({{ replyPreview.matchedAnswers.length }})
            </div>
            <div
              v-for="m in replyPreview.matchedAnswers"
              :key="m.questionId"
              class="p-3 rounded-xl bg-[#030407] border border-[#BFE268]/35 space-y-2"
            >
              <label class="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  v-model="selectedMatchIds"
                  :value="m.questionId"
                  class="mt-0.5 accent-[#BFE268]"
                />
                <div class="flex-1 space-y-1">
                  <div class="text-xs font-semibold text-white">
                    {{ m.impactArea }}: {{ m.question }}
                  </div>
                  <div class="text-[11px] text-[#93A0C0] italic">
                    Reply quote: "{{ m.replyQuote }}"
                  </div>
                  <input
                    v-model="m.extractedAnswer"
                    type="text"
                    class="w-full rounded-lg bg-[#080C18] border border-white/15 px-2.5 py-1 text-xs text-[#BFE268]"
                  />
                </div>
              </label>
            </div>
          </div>

          <div v-if="replyPreview.newDeliverables.length" class="space-y-2">
            <div class="text-[10px] font-mono-code uppercase tracking-[0.16em] text-[#93B8FF]">
              New Deliverables Found in Reply ({{ replyPreview.newDeliverables.length }})
            </div>
            <div
              v-for="d in replyPreview.newDeliverables"
              :key="d.id"
              class="p-2.5 rounded-xl bg-[#030407] border border-[#1558C9]/40 text-xs text-[#DCE7FF]"
            >
              <span class="font-semibold text-white">{{ d.title }}</span> — <span class="text-[#93A0C0]">"{{ d.quote }}"</span>
            </div>
          </div>

          <div
            v-if="replyPreview.stillUnansweredQuestions.length"
            class="p-3 rounded-xl bg-[#030407] border border-[#FF4D6D]/30 text-xs text-[#FF8FA3]"
          >
            {{ replyPreview.stillUnansweredQuestions.length }} open question(s) were NOT answered in this reply and will remain unresolved.
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2">
            <label v-if="ws.selectedProject" class="flex items-center gap-2 text-xs text-[#B8C7E8]">
              <input type="checkbox" v-model="syncToProjectTasks" class="accent-[#BFE268]" />
              Also sync deliverables/deadline to "{{ ws.selectedProject.name }}"
            </label>

            <button
              type="button"
              @click="applyExtractedReply"
              :disabled="!selectedMatchIds.length && !replyPreview.newDeliverables.length"
              class="lime-btn px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider disabled:opacity-40"
            >
              Apply Answers &amp; Update Brief
            </button>
          </div>
        </div>

        <div
          v-if="applyFeedback"
          class="p-3 rounded-xl bg-emerald-500/10 border border-emerald-400/40 text-xs text-emerald-300"
        >
          {{ applyFeedback }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { Check, Copy, ExternalLink, RefreshCw, Send } from 'lucide-vue-next';
import { useBriefStore } from '@/stores/briefStore';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import {
  extractReplyUpdates,
  generateClarificationMessage
} from '@shared/clarificationMessaging.js';

const store = useBriefStore();
const ws = useWorkspaceStore();

const channels = [
  { id: 'whatsapp', label: 'WhatsApp', noAuth: true },
  { id: 'gmail', label: 'Gmail', noAuth: false },
  { id: 'discord', label: 'Discord', noAuth: false }
];

const selectedChannel = ref('whatsapp');
const tone = ref('friendly');
const lengthMode = ref('standard');
const clientName = ref(ws.selectedProject?.clientName || '');
const recipientEmail = ref('');
const selectedTargetChannel = ref('');
const channelOptions = ref([]);
const loadingChannels = ref(false);

const draftSubject = ref('');
const draftMessage = ref('');
const groupedTopics = ref([]);
const regenerating = ref(false);
const copied = ref(false);

const confirmSendOpen = ref(false);
const sending = ref(false);
const sendFeedback = ref(null);

const replyText = ref('');
const replyPreview = ref(null);
const selectedMatchIds = ref([]);
const syncToProjectTasks = ref(true);
const applyFeedback = ref('');

const emailClients = computed(() => ws.clients.filter((c) => c.email));

const importableMessages = computed(() => {
  const list = [];
  for (const e of ws.emails || []) {
    list.push({
      id: `email-${e.id}`,
      label: `Email: ${e.subject || e.from || 'Inbox'}`,
      body: e.body || e.snippet || ''
    });
  }
  for (const m of ws.messages || []) {
    list.push({
      id: `msg-${m.id}`,
      label: `${m.platform}: ${m.sender || m.channel}`,
      body: m.text || ''
    });
  }
  return list.slice(0, 12);
});

const sendTargetValue = computed(() => {
  if (selectedChannel.value === 'gmail') {
    return recipientEmail.value.trim();
  }
  return selectedTargetChannel.value.trim();
});

const mailtoHref = computed(() => {
  const to = encodeURIComponent(recipientEmail.value.trim());
  const su = encodeURIComponent(draftSubject.value || 'Project Clarification');
  const body = encodeURIComponent(draftMessage.value || '');
  return `mailto:${to}?subject=${su}&body=${body}`;
});

const gmailComposeHref = computed(() => {
  const to = encodeURIComponent(recipientEmail.value.trim());
  const su = encodeURIComponent(draftSubject.value || 'Project Clarification');
  const body = encodeURIComponent(draftMessage.value || '');
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${to}&su=${su}&body=${body}`;
});

function channelLabel(id) {
  return channels.find((c) => c.id === id)?.label || id;
}

function isAppConnected(appId) {
  return Boolean(ws.integrationsCatalog.find((a) => a.id === appId)?.connected);
}

async function rebuildDraft(useServerAi = false) {
  if (!store.analysis) return;
  const payload = {
    analysis: store.analysis,
    channel: selectedChannel.value === 'gmail' ? 'email' : selectedChannel.value,
    tone: tone.value,
    length: lengthMode.value,
    clientName: clientName.value
  };

  if (useServerAi) {
    regenerating.value = true;
    try {
      const res = await fetch('/api/integrations/clarification-draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const data = await res.json();
        draftSubject.value = data.subject;
        draftMessage.value = data.message;
        groupedTopics.value = data.groups || [];
        return;
      }
    } catch {
      /* fall back cleanly to local deterministic builder */
    } finally {
      regenerating.value = false;
    }
  }

  const localDraft = generateClarificationMessage(payload);
  draftSubject.value = localDraft.subject;
  draftMessage.value = localDraft.message;
  groupedTopics.value = localDraft.groups || [];
}

function selectChannel(id) {
  selectedChannel.value = id;
  confirmSendOpen.value = false;
  sendFeedback.value = null;
  channelOptions.value = [];
  selectedTargetChannel.value = '';
  rebuildDraft(false);
  if (id === 'discord' && isAppConnected(id)) {
    loadTargetChannels();
  }
}

function toggleShorten() {
  lengthMode.value = lengthMode.value === 'short' ? 'standard' : 'short';
  rebuildDraft(false);
}

async function loadTargetChannels() {
  if (selectedChannel.value !== 'discord') return;
  loadingChannels.value = true;
  sendFeedback.value = null;
  try {
    const res = await fetch(`/api/integrations/channels?appId=${encodeURIComponent(selectedChannel.value)}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Could not load channels.');
    channelOptions.value = data.channels || [];
    if (channelOptions.value.length && !selectedTargetChannel.value) {
      selectedTargetChannel.value = channelOptions.value[0].id;
    }
  } catch (e) {
    sendFeedback.value = { type: 'error', text: e.message };
  } finally {
    loadingChannels.value = false;
  }
}

async function copyDraftMessage() {
  try {
    await navigator.clipboard.writeText(draftMessage.value);
    copied.value = true;
    setTimeout(() => {
      copied.value = false;
    }, 2000);
  } catch {
    sendFeedback.value = { type: 'error', text: 'Clipboard blocked by browser; copy the text directly from the box.' };
  }
}

function openSendConfirmation() {
  sendFeedback.value = null;
  if (!sendTargetValue.value) {
    sendFeedback.value = {
      type: 'error',
      text:
        selectedChannel.value === 'gmail'
          ? 'Enter a client recipient email address before sending.'
          : 'Select or enter a target Discord channel before sending.'
    };
    return;
  }
  confirmSendOpen.value = true;
}

async function executeConfirmedSend() {
  sending.value = true;
  sendFeedback.value = null;
  try {
    const res = await fetch('/api/integrations/send-message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        appId: selectedChannel.value,
        approved: true,
        target: sendTargetValue.value,
        subject: draftSubject.value,
        message: draftMessage.value
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Message failed to send.');

    confirmSendOpen.value = false;
    sendFeedback.value = {
      type: 'success',
      text: `Clarification message sent cleanly via ${channelLabel(selectedChannel.value)} to ${sendTargetValue.value}.`
    };
    ws.addFollowUp({
      title: `Clarification sent via ${channelLabel(selectedChannel.value)}: ${store.analysis?.brief?.projectTitle || 'Brief'}`,
      client: clientName.value || sendTargetValue.value,
      channel: channelLabel(selectedChannel.value),
      dueDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10)
    });
    ws.logActivity(
      `Sent clarification via ${channelLabel(selectedChannel.value)}`,
      'Clarification',
      sendTargetValue.value
    );
  } catch (e) {
    sendFeedback.value = { type: 'error', text: e.message };
  } finally {
    sending.value = false;
  }
}

function importExistingReply(e) {
  const id = e.target.value;
  if (!id) return;
  const found = importableMessages.value.find((m) => m.id === id);
  if (found) replyText.value = found.body;
}

function analyzeClientReply() {
  applyFeedback.value = '';
  const extracted = extractReplyUpdates({
    replyText: replyText.value,
    analysis: store.analysis
  });
  replyPreview.value = extracted;
  selectedMatchIds.value = extracted.matchedAnswers.map((m) => m.questionId);
}

function applyExtractedReply() {
  if (!replyPreview.value) return;
  const chosenMatches = replyPreview.value.matchedAnswers.filter((m) =>
    selectedMatchIds.value.includes(m.questionId)
  );
  const result = store.applyClientReplyUpdates({
    matchedAnswers: chosenMatches,
    newDeliverables: replyPreview.value.newDeliverables
  });

  if (syncToProjectTasks.value && ws.selectedProject) {
    for (const del of replyPreview.value.newDeliverables) {
      ws.addTask({
        projectId: ws.selectedProject.id,
        title: del.title,
        description: del.task,
        evidenceQuote: del.quote,
        priority: 'high'
      });
    }
    if (replyPreview.value.detectedDeadline) {
      ws.selectedProject.dueDate = replyPreview.value.detectedDeadline;
      ws.persist();
    }
  }

  ws.logActivity(
    `Updated brief from client reply (${result.appliedCount} answers, readiness ${result.previousScore} -> ${result.newScore})`,
    'Clarification'
  );

  applyFeedback.value = `Applied ${result.appliedCount} confirmed answer(s) and ${result.addedDeliverablesCount} deliverable(s). Readiness Score updated: ${result.previousScore} → ${result.newScore}/100.`;
  replyPreview.value = null;
  replyText.value = '';
  rebuildDraft(false);
}

onMounted(() => {
  ws.refreshIntegrations();
  rebuildDraft(false);
});

watch(
  () => [store.analysis?.engine?.analyzedAt, store.pendingQuestions.length],
  () => rebuildDraft(false)
);
</script>
