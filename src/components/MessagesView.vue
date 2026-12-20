<template>
  <section class="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-grotesk font-bold text-white">Client Messages (Slack, Discord &amp; Teams)</h1>
        <p class="text-sm text-[#93A0C0] mt-1">
          Paste or import project chat discussions to summarize decisions, extract requirements, and detect unanswered questions.
        </p>
      </div>
      <button type="button" @click="ws.setModule('integrations')" class="px-4 py-2 rounded-full text-xs border border-[#1558C9]/60 bg-[#1558C9]/15 text-white hover:border-[#D4FF24]">
        Connect Slack / Discord / Teams
      </button>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form @submit.prevent="submitMessage" class="lg:col-span-5 rounded-2xl bg-[#080C18] border border-white/10 p-5 space-y-3">
        <div class="text-xs font-mono-code uppercase text-[#93B8FF]">Import Conversation</div>
        <div class="grid grid-cols-2 gap-2">
          <select v-model="form.platform" class="rounded-xl bg-[#030407] border border-white/15 px-3 py-2 text-xs text-white">
            <option>Slack</option>
            <option>Discord</option>
            <option>Microsoft Teams</option>
            <option>WhatsApp</option>
          </select>
          <input v-model="form.channel" type="text" placeholder="#project-channel" class="rounded-xl bg-[#030407] border border-white/15 px-3 py-2 text-xs text-white" />
        </div>
        <input v-model="form.sender" type="text" placeholder="Client name / handle" class="w-full rounded-xl bg-[#030407] border border-white/15 px-3 py-2 text-xs text-white" />
        <textarea v-model="form.text" rows="5" placeholder="Paste chat messages or client thread..." class="w-full rounded-xl bg-[#030407] border border-white/15 p-3 text-xs text-white"></textarea>
        <button type="submit" class="lime-btn w-full py-2.5 rounded-full text-xs font-bold uppercase">
          Analyze &amp; Save Conversation
        </button>
      </form>

      <div class="lg:col-span-7 space-y-3">
        <div v-if="!ws.messages.length" class="rounded-2xl bg-[#080C18] border border-white/10 p-10 text-center text-xs text-[#93A0C0]">
          No chat threads imported yet. Paste a Slack, Discord, or Teams conversation on the left to extract requirements and tasks.
        </div>

        <div v-for="m in ws.messages" :key="m.id" class="rounded-2xl bg-[#080C18] border border-white/10 p-5 space-y-3">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-semibold text-white">{{ m.platform }} • {{ m.channel }} ({{ m.sender }})</span>
            <span class="text-[10px] font-mono-code text-[#93B8FF]">{{ m.createdAt.slice(0, 10) }}</span>
          </div>
          <p class="text-xs text-[#DCE7FF] bg-[#030407] p-3 rounded-xl border border-white/10 whitespace-pre-wrap">{{ m.text }}</p>
          <div v-if="m.analysis" class="space-y-2 text-xs">
            <div class="text-[#D4FF24]">Readiness: {{ m.analysis.readiness.score }}/100 • Confirmed: {{ m.analysis.confirmed.length }} • Unclear: {{ m.analysis.unclear.length }}</div>
            <div class="flex flex-wrap gap-2">
              <button type="button" @click="convertToTasks(m)" class="px-3.5 py-1.5 rounded-full text-[11px] font-bold bg-[#D4FF24] text-[#030407]">
                Convert Deliverables to Tasks
              </button>
              <button type="button" @click="ws.setModule('clarification-agent')" class="px-3.5 py-1.5 rounded-full text-[11px] border border-[#1558C9]/60 text-[#CFE0FF] hover:border-[#D4FF24]">
                Open Clarification Hub
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { reactive } from 'vue';
import { useWorkspaceStore } from '@/stores/workspaceStore';

const ws = useWorkspaceStore();
const form = reactive({ platform: 'Slack', channel: '#website-build', sender: 'Client', text: '' });

async function submitMessage() {
  if (!form.text.trim()) return;
  const item = ws.addChatThread({ ...form });
  try {
    const res = await fetch('/api/analyse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestText: form.text, projectContext: `${form.platform} ${form.channel}` })
    });
    if (res.ok) {
      item.analysis = await res.json();
      ws.persist();
    }
  } catch { /* ignore */ }
  form.text = '';
}

function convertToTasks(m) {
  for (const d of m.analysis?.brief?.deliverables || []) {
    ws.addTask({ title: d.task || d.title, evidenceQuote: d.quote || null });
  }
  m.resolved = true;
  ws.persist();
  ws.setModule('tasks');
}
</script>
