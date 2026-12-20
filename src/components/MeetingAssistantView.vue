<template>
  <section class="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <div class="text-[11px] font-mono-code uppercase tracking-[0.22em] text-[#D4FF24]">
          AI Meeting Assistant
        </div>
        <h2 class="text-2xl sm:text-3xl font-grotesk font-bold text-white mt-1">
          Agendas, Transcripts &amp; Action Extraction
        </h2>
      </div>

      <button
        type="button"
        @click="generateAgenda"
        class="px-5 py-2.5 rounded-full text-xs font-semibold border border-[#1558C9]/60 bg-[#1558C9]/15 text-white hover:border-[#D4FF24]"
      >
        Generate Meeting Agenda
      </button>
    </div>

    <div v-if="agendaResult" class="glass-panel rounded-2xl p-5 space-y-2.5">
      <div class="flex items-center justify-between">
        <span class="text-xs font-mono-code uppercase text-[#D4FF24]">{{ agendaResult.title }}</span>
        <button type="button" @click="agendaResult = null" class="text-xs text-[#93A0C0]">Close</button>
      </div>
      <pre class="text-xs text-[#DCE7FF] whitespace-pre-wrap font-sans leading-relaxed">{{ agendaResult.markdown }}</pre>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <!-- Upload / Paste Notes or Transcript -->
      <div class="lg:col-span-5 glass-panel rounded-2xl p-6 space-y-4">
        <div class="text-xs font-mono-code uppercase text-[#93B8FF]">
          Upload Notes / Transcript (.txt, .md, .vtt, .srt)
        </div>
        <input
          v-model="meetingTitle"
          type="text"
          placeholder="Meeting title..."
          class="w-full rounded-xl bg-[#030407] border border-[#1558C9]/45 px-3.5 py-2 text-xs text-white"
        />
        <input
          type="file"
          accept=".txt,.md,.vtt,.srt"
          @change="handleTranscriptUpload"
          class="block w-full text-xs text-[#93A0C0] file:mr-3 file:py-1.5 file:px-3 file:rounded-full file:border-0 file:bg-[#1558C9]/25 file:text-[#93B8FF]"
        />
        <textarea
          v-model="notesText"
          rows="7"
          placeholder="Paste meeting notes or transcript here..."
          class="w-full rounded-xl bg-[#030407] border border-[#1558C9]/45 p-3.5 text-xs text-white leading-relaxed"
        ></textarea>
        <button
          type="button"
          @click="summarizeNotes"
          :disabled="summarizing"
          class="lime-btn w-full py-3 rounded-full text-xs font-bold uppercase tracking-wider"
        >
          {{ summarizing ? 'Extracting Decisions & Tasks...' : 'Summarize & Extract Action Items' }}
        </button>
      </div>

      <!-- Extracted Summary, Decisions, Tasks & Follow-up Email -->
      <div class="lg:col-span-7 glass-panel rounded-2xl p-6 space-y-4">
        <div v-if="!latestSummary" class="text-xs text-[#93A0C0] py-12 text-center">
          Upload a transcript or paste meeting notes to extract decisions, deadlines, tasks, and a follow-up email.
        </div>

        <template v-else>
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
            <h3 class="text-lg font-grotesk font-bold text-white">{{ latestSummary.title }}</h3>
            <div class="flex gap-2">
              <button
                type="button"
                @click="convertActionItemsToTasks"
                class="lime-btn px-4 py-1.5 rounded-full text-[11px] font-bold uppercase"
              >
                Convert to Tasks
              </button>
              <button
                type="button"
                @click="sendFollowUpToEmailAgent"
                class="px-4 py-1.5 rounded-full text-[11px] border border-[#1558C9]/60 bg-[#1558C9]/15 text-white hover:border-[#D4FF24]"
              >
                Open Follow-Up Email
              </button>
            </div>
          </div>

          <p class="text-xs text-[#DCE7FF] leading-relaxed">{{ latestSummary.summary }}</p>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="p-3.5 rounded-xl bg-[#030407] border border-white/10 space-y-1.5">
              <div class="text-[10px] font-mono-code uppercase text-[#D4FF24]">Decisions</div>
              <div v-for="(d, i) in latestSummary.decisions" :key="i" class="text-xs text-white">• {{ d }}</div>
            </div>
            <div class="p-3.5 rounded-xl bg-[#030407] border border-white/10 space-y-1.5">
              <div class="text-[10px] font-mono-code uppercase text-[#FF8FA3]">Unresolved Questions</div>
              <div v-for="(q, i) in latestSummary.unresolvedQuestions" :key="i" class="text-xs text-[#FFB3C0]">• {{ q }}</div>
            </div>
          </div>

          <div class="p-3.5 rounded-xl bg-[#030407] border border-[#1558C9]/35 space-y-1.5">
            <div class="text-[10px] font-mono-code uppercase text-[#93B8FF]">Extracted Action Items</div>
            <div v-for="(a, i) in latestSummary.actionItems" :key="i" class="text-xs text-[#DCE7FF]">
              • {{ a.title }} <span v-if="a.dueDate" class="text-[#D4FF24]">({{ a.dueDate }})</span>
            </div>
          </div>

          <div v-if="actionStatus" class="text-xs text-[#D4FF24]">{{ actionStatus }}</div>
        </template>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref } from 'vue';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { useBriefStore } from '@/stores/briefStore';

const ws = useWorkspaceStore();
const briefStore = useBriefStore();

const meetingTitle = ref('Client Kickoff & Scope Review');
const notesText = ref(
  'We agreed to launch Phase 1 with 5 pages and Stripe checkout.\nAction: Send updated brand logo kit by 2026-05-15.\nAction: Build OAuth login module.\nOpen question: Which hosting provider should we use?'
);
const agendaResult = ref(null);
const latestSummary = ref(ws.meetings[0] || null);
const summarizing = ref(false);
const actionStatus = ref('');

async function generateAgenda() {
  const res = await fetch('/api/meetings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'agenda',
      project: ws.selectedProject,
      tasks: ws.selectedProjectTasks,
      unresolvedQuestions: briefStore.pendingQuestions
    })
  });
  if (res.ok) agendaResult.value = await res.json();
}

function handleTranscriptUpload(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  meetingTitle.value = file.name.replace(/\.[^.]+$/, '');
  const reader = new FileReader();
  reader.onload = () => {
    notesText.value = String(reader.result || '');
  };
  reader.readAsText(file);
}

async function summarizeNotes() {
  if (!notesText.value.trim()) return;
  summarizing.value = true;
  actionStatus.value = '';
  try {
    const res = await fetch('/api/meetings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'summarize',
        title: meetingTitle.value,
        notesText: notesText.value,
        projectId: ws.selectedProject?.id || null,
        projectName: ws.selectedProject?.name || ''
      })
    });
    const data = await res.json();
    if (res.ok) {
      latestSummary.value = data;
      ws.saveMeetingSummary(data);
      actionStatus.value = 'Summary saved & indexed into Project Knowledge (RAG).';
    }
  } finally {
    summarizing.value = false;
  }
}

function convertActionItemsToTasks() {
  if (!latestSummary.value?.actionItems) return;
  for (const a of latestSummary.value.actionItems) {
    ws.addTask({
      title: a.title,
      priority: a.priority || 'medium'
    });
  }
  actionStatus.value = `Converted ${latestSummary.value.actionItems.length} action item(s) into Project Tasks.`;
}

function sendFollowUpToEmailAgent() {
  if (!latestSummary.value?.followUpEmail) return;
  ws.addEmailToWorkspace({
    folder: 'sent',
    from: 'me@studio.dev',
    subject: `Follow-up: ${latestSummary.value.title}`,
    body: latestSummary.value.followUpEmail
  });
  ws.setModule('email');
}
</script>
