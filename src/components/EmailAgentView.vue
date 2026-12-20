<template>
  <section class="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
    <!-- Header & OAuth Connections -->
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <div class="text-[11px] font-mono-code uppercase tracking-[0.22em] text-[#BFE268]">
          AI Email Management Agent
        </div>
        <h2 class="text-2xl sm:text-3xl font-grotesk font-bold text-white mt-1">
          Gmail &amp; Outlook Intelligence
        </h2>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          @click="connectOAuth('google')"
          class="px-4 py-2 rounded-full text-xs font-medium border transition-colors"
          :class="
            ws.oauthStatus.connected.google
              ? 'border-[#BFE268] bg-[#BFE268]/15 text-[#BFE268]'
              : 'border-[#1558C9]/60 bg-[#1558C9]/15 text-white hover:border-[#BFE268]'
          "
        >
          {{ ws.oauthStatus.connected.google ? 'Gmail Connected ✓' : 'Connect Gmail OAuth' }}
        </button>

        <button
          type="button"
          @click="connectOAuth('microsoft')"
          class="px-4 py-2 rounded-full text-xs font-medium border transition-colors"
          :class="
            ws.oauthStatus.connected.microsoft
              ? 'border-[#BFE268] bg-[#BFE268]/15 text-[#BFE268]'
              : 'border-[#1558C9]/60 bg-[#1558C9]/15 text-white hover:border-[#BFE268]'
          "
        >
          {{ ws.oauthStatus.connected.microsoft ? 'Outlook Connected ✓' : 'Connect Outlook OAuth' }}
        </button>

        <button
          v-if="ws.oauthStatus.connected.google || ws.oauthStatus.connected.microsoft"
          type="button"
          @click="syncEmails"
          class="lime-btn px-4 py-2 rounded-full text-xs font-bold uppercase"
        >
          Sync Inbox
        </button>

        <button
          type="button"
          @click="showTokenModal = !showTokenModal"
          class="px-3.5 py-2 rounded-full text-xs border border-white/15 text-[#93A0C0] hover:text-white"
        >
          Token / Add Email
        </button>
      </div>
    </div>

    <div v-if="oauthNotice" class="p-3.5 rounded-xl bg-[#1558C9]/15 border border-[#1558C9]/45 text-xs text-[#DCE7FF]">
      {{ oauthNotice }}
    </div>

    <!-- Direct Token / Manual Email Ingest Drawer -->
    <div v-if="showTokenModal" class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <form @submit.prevent="connectDirectToken" class="glass-panel rounded-2xl p-5 space-y-3">
        <div class="text-xs font-mono-code uppercase text-[#BFE268]">Direct API Access Token Connect</div>
        <div class="flex gap-2">
          <select v-model="tokenForm.provider" class="rounded-xl bg-[#030407] border border-white/15 px-3 py-2 text-xs text-white">
            <option value="google">Gmail API Token</option>
            <option value="microsoft">Outlook Graph Token</option>
          </select>
          <input
            v-model="tokenForm.accessToken"
            type="password"
            placeholder="Paste OAuth access token..."
            class="flex-1 rounded-xl bg-[#030407] border border-white/15 px-3 py-2 text-xs text-white"
          />
          <button type="submit" class="lime-btn px-4 py-2 rounded-xl text-xs font-bold uppercase">Verify</button>
        </div>
      </form>

      <form @submit.prevent="ingestEmail" class="glass-panel rounded-2xl p-5 space-y-3">
        <div class="text-xs font-mono-code uppercase text-[#93B8FF]">Ingest / Test Client Email</div>
        <div class="grid grid-cols-2 gap-2">
          <input v-model="newEmail.from" type="text" placeholder="From (client@domain.com)" class="rounded-xl bg-[#030407] border border-white/15 px-3 py-2 text-xs text-white" />
          <input v-model="newEmail.subject" type="text" placeholder="Subject" class="rounded-xl bg-[#030407] border border-white/15 px-3 py-2 text-xs text-white" />
        </div>
        <textarea v-model="newEmail.body" rows="2" placeholder="Email body..." class="w-full rounded-xl bg-[#030407] border border-white/15 px-3 py-2 text-xs text-white"></textarea>
        <button type="submit" class="px-4 py-2 rounded-full text-xs font-semibold bg-[#1558C9] text-white">Add to Inbox</button>
      </form>
    </div>

    <!-- Search & Folder Filters -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex gap-2">
        <button
          v-for="f in ['all', 'inbox', 'sent', 'important']"
          :key="f"
          type="button"
          @click="folderFilter = f"
          class="px-3.5 py-1.5 rounded-full text-xs uppercase font-mono-code border"
          :class="folderFilter === f ? 'border-[#BFE268] bg-[#BFE268]/15 text-[#BFE268]' : 'border-white/15 text-[#93A0C0]'"
        >
          {{ f }}
        </button>
      </div>

      <form @submit.prevent="runNaturalSearch" class="flex gap-2 flex-1 max-w-md">
        <input
          v-model="nlQuery"
          type="text"
          placeholder="Natural language search (e.g., urgent payment friday)..."
          class="flex-1 rounded-full bg-[#030407] border border-[#1558C9]/45 px-4 py-2 text-xs text-white focus:outline-none focus:border-[#BFE268]"
        />
        <button type="submit" class="px-4 py-2 rounded-full text-xs font-semibold bg-[#1558C9] text-white">
          Search
        </button>
      </form>
    </div>

    <!-- Split Inbox List + AI Email Intelligence -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-5 space-y-3">
        <div
          v-for="em in visibleEmails"
          :key="em.id"
          @click="selectEmail(em)"
          class="p-4 rounded-2xl glass-panel cursor-pointer transition-all space-y-2"
          :class="selectedEmail?.id === em.id ? 'border-[#BFE268]' : 'hover:border-[#1558C9]'"
        >
          <div class="flex items-center justify-between gap-2 text-[11px]">
            <span class="font-semibold text-white truncate">{{ em.from }}</span>
            <span v-if="em.category" class="px-2 py-0.5 rounded-full text-[10px] font-mono-code bg-[#1558C9]/25 text-[#93B8FF]">
              {{ em.category.urgency }} • {{ em.category.type }}
            </span>
          </div>
          <div class="text-sm font-semibold text-[#DCE7FF]">{{ em.subject }}</div>
          <p class="text-xs text-[#93A0C0] line-clamp-2">{{ em.body }}</p>
        </div>
      </div>

      <div class="lg:col-span-7 glass-panel rounded-2xl p-6 space-y-5">
        <div v-if="!selectedEmail" class="text-xs text-[#93A0C0] py-12 text-center">
          Select an email to categorize, summarize, detect scope changes, extract tasks, and draft an approved reply.
        </div>

        <template v-else>
          <div class="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <div class="text-xs font-mono-code text-[#93B8FF]">From: {{ selectedEmail.from }}</div>
              <h3 class="text-lg font-grotesk font-bold text-white">{{ selectedEmail.subject }}</h3>
            </div>
            <button
              type="button"
              @click="analyzeSelectedEmail"
              :disabled="analyzingEmail"
              class="lime-btn px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider"
            >
              {{ analyzingEmail ? 'Analysing...' : 'Run Email AI Agent' }}
            </button>
          </div>

          <div class="p-3.5 rounded-xl bg-[#030407] border border-white/10 text-xs text-[#DCE7FF] whitespace-pre-wrap leading-relaxed">
            {{ selectedEmail.body }}
          </div>

          <div v-if="emailIntel" class="space-y-4">
            <!-- Summary & Unanswered Questions -->
            <div class="p-4 rounded-xl bg-[#030407] border border-[#1558C9]/40 space-y-2">
              <div class="text-[10px] font-mono-code uppercase text-[#93B8FF]">Conversation Summary</div>
              <p class="text-xs text-white">{{ emailIntel.summary }}</p>
              <div v-if="emailIntel.unansweredQuestions?.length" class="pt-2">
                <div class="text-[10px] font-mono-code uppercase text-[#BFE268]">Unanswered Questions</div>
                <ul class="text-xs text-[#DFEEB3] list-disc pl-4 mt-1">
                  <li v-for="(q, i) in emailIntel.unansweredQuestions" :key="i">{{ q }}</li>
                </ul>
              </div>
            </div>

            <!-- Deadline Risks & Scope Changes -->
            <div v-if="emailIntel.deadlineRisks?.length || emailIntel.scopeChange?.items?.length" class="p-4 rounded-xl bg-[#FF4D6D]/10 border border-[#FF4D6D]/40 space-y-2">
              <div class="text-[10px] font-mono-code uppercase text-[#FF8FA3]">Scope Change &amp; Deadline Risk</div>
              <div v-for="(r, i) in emailIntel.deadlineRisks" :key="i" class="text-xs text-[#FFB3C0]">• {{ r }}</div>
              <div v-for="sc in emailIntel.scopeChange?.items || []" :key="sc.id" class="text-xs text-white">
                • [{{ sc.changeType }}] {{ sc.topic }} <span v-if="sc.updatedQuote">("{{ sc.updatedQuote }}")</span>
              </div>
            </div>

            <!-- Suggested Tasks -> Convert -->
            <div v-if="emailIntel.suggestedTasks?.length" class="p-4 rounded-xl bg-[#030407] border border-[#BFE268]/35 space-y-2.5">
              <div class="flex items-center justify-between">
                <span class="text-[10px] font-mono-code uppercase text-[#BFE268]">
                  Suggested Tasks ({{ emailIntel.suggestedTasks.length }})
                </span>
                <button
                  type="button"
                  @click="createTasksFromEmail"
                  class="px-3 py-1 rounded-full text-[11px] font-bold bg-[#BFE268] text-[#030407]"
                >
                  Add Tasks to Project
                </button>
              </div>
              <div v-for="st in emailIntel.suggestedTasks" :key="st.id" class="text-xs text-[#DCE7FF]">
                • {{ st.title }} <span v-if="st.deadlineHint" class="text-[#93B8FF]">({{ st.deadlineHint }})</span>
              </div>
            </div>

            <!-- Edit & Approve Reply Before Sending -->
            <div class="p-4 rounded-xl bg-[#030407] border border-white/15 space-y-3">
              <div class="flex items-center justify-between">
                <span class="text-[10px] font-mono-code uppercase text-[#BFE268]">
                  Draft Client Reply (Edit &amp; Approve Before Sending)
                </span>
                <span class="text-[10px] text-[#93A0C0]">{{ emailIntel.followUpReminder }}</span>
              </div>
              <textarea
                v-model="draftReplyText"
                rows="6"
                class="w-full rounded-xl bg-[#080B14] border border-[#1558C9]/45 p-3 text-xs text-white focus:outline-none focus:border-[#BFE268]"
              ></textarea>
              <div class="flex items-center justify-between gap-3">
                <span v-if="sendResult" class="text-xs text-[#BFE268]">{{ sendResult }}</span>
                <button
                  type="button"
                  @click="approveAndSendReply"
                  class="ml-auto lime-btn px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wider"
                >
                  Approve &amp; Send Reply
                </button>
              </div>
            </div>
          </div>
        </template>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useWorkspaceStore } from '@/stores/workspaceStore';

const ws = useWorkspaceStore();

const showTokenModal = ref(false);
const oauthNotice = ref('');
const folderFilter = ref('all');
const nlQuery = ref('');
const searchResults = ref(null);
const selectedEmail = ref(ws.emails[0] || null);
const analyzingEmail = ref(false);
const emailIntel = ref(null);
const draftReplyText = ref('');
const sendResult = ref('');

const tokenForm = reactive({ provider: 'google', accessToken: '' });
const newEmail = reactive({
  from: 'client@startup.io',
  subject: 'Add booking feature & launch Friday',
  body: 'Can you complete the website by Friday and add a payment page?'
});

onMounted(async () => {
  await ws.refreshOAuthStatus();
  await recategorize();
});

const visibleEmails = computed(() => {
  const base = searchResults.value || ws.emails;
  if (folderFilter.value === 'all') return base;
  if (folderFilter.value === 'important') return base.filter((e) => e.important || e.category?.urgency === 'high');
  return base.filter((e) => e.folder === folderFilter.value);
});

async function recategorize() {
  try {
    const res = await fetch('/api/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'categorize', emails: ws.emails, projects: ws.projects })
    });
    const data = await res.json();
    if (res.ok && data.emails) {
      ws.emails = data.emails;
    }
  } catch { /* ignore */ }
}

async function connectOAuth(provider) {
  oauthNotice.value = '';
  const res = await fetch(`/api/oauth/${provider}/url`);
  const data = await res.json();
  if (data.url) {
    window.location.href = data.url;
  } else {
    oauthNotice.value = data.error;
    showTokenModal.value = true;
  }
}

async function connectDirectToken() {
  oauthNotice.value = '';
  const res = await fetch('/api/email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'connect-token', ...tokenForm })
  });
  const data = await res.json();
  if (!res.ok) {
    oauthNotice.value = data.error;
    return;
  }
  await ws.refreshOAuthStatus();
  oauthNotice.value = `${tokenForm.provider} connected and verified!`;
  tokenForm.accessToken = '';
}

async function syncEmails() {
  const res = await fetch('/api/email?action=sync');
  const data = await res.json();
  if (data.emails?.length) {
    ws.emails = [...data.emails, ...ws.emails.filter((e) => e.provider === 'workspace')];
    await recategorize();
    ws.persist();
  }
}

async function ingestEmail() {
  if (!newEmail.body.trim()) return;
  const em = ws.addEmailToWorkspace(newEmail);
  await recategorize();
  selectEmail(em);
}

async function runNaturalSearch() {
  if (!nlQuery.value.trim()) {
    searchResults.value = null;
    return;
  }
  const res = await fetch('/api/email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'search', emails: ws.emails, query: nlQuery.value })
  });
  const data = await res.json();
  searchResults.value = data.emails || [];
}

function selectEmail(em) {
  selectedEmail.value = em;
  emailIntel.value = null;
  sendResult.value = '';
}

async function analyzeSelectedEmail() {
  if (!selectedEmail.value) return;
  analyzingEmail.value = true;
  sendResult.value = '';
  try {
    const res = await fetch('/api/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'analyze',
        email: selectedEmail.value,
        project: ws.selectedProject,
        projects: ws.projects
      })
    });
    const data = await res.json();
    emailIntel.value = data;
    draftReplyText.value = data.draftReply || '';
  } finally {
    analyzingEmail.value = false;
  }
}

function createTasksFromEmail() {
  if (!emailIntel.value?.suggestedTasks) return;
  for (const st of emailIntel.value.suggestedTasks) {
    ws.addTask({
      title: st.title,
      evidenceQuote: st.evidenceQuote,
      priority: st.priority
    });
  }
  sendResult.value = `Added ${emailIntel.value.suggestedTasks.length} task(s) to Projects & Tasks!`;
}

async function approveAndSendReply() {
  if (!selectedEmail.value || !draftReplyText.value.trim()) return;
  const res = await fetch('/api/email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'send',
      provider: selectedEmail.value.provider,
      to: selectedEmail.value.from,
      subject: `Re: ${selectedEmail.value.subject}`,
      text: draftReplyText.value,
      approved: true
    })
  });
  const data = await res.json();
  ws.addEmailToWorkspace({
    folder: 'sent',
    from: 'me@studio.dev',
    to: selectedEmail.value.from,
    subject: `Re: ${selectedEmail.value.subject}`,
    body: draftReplyText.value
  });
  sendResult.value = data.message || 'Approved & sent!';
}
</script>
