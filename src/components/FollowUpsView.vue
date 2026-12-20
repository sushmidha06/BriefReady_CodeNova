<template>
  <section class="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
    <div>
      <h1 class="text-2xl font-grotesk font-bold text-white">Follow-ups &amp; Pending Questions</h1>
      <p class="text-sm text-[#93A0C0] mt-1">Track client follow-ups and unanswered clarification questions in one place.</p>
    </div>

    <form @submit.prevent="addFollowUp" class="rounded-2xl bg-[#080C18] border border-white/10 p-5 grid grid-cols-1 sm:grid-cols-12 gap-3">
      <input v-model="form.client" type="text" placeholder="Client" class="sm:col-span-3 rounded-xl bg-[#030407] border border-white/15 px-3 py-2 text-xs text-white" />
      <input v-model="form.topic" type="text" placeholder="Follow-up topic or question..." class="sm:col-span-5 rounded-xl bg-[#030407] border border-white/15 px-3 py-2 text-xs text-white" />
      <input v-model="form.dueDate" type="date" class="sm:col-span-2 rounded-xl bg-[#030407] border border-white/15 px-3 py-2 text-xs text-white" />
      <button type="submit" class="sm:col-span-2 lime-btn rounded-xl text-xs font-bold uppercase">Add</button>
    </form>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div class="rounded-2xl bg-[#080C18] border border-white/10 p-5 space-y-3">
        <h2 class="text-sm font-grotesk font-bold text-white">Scheduled Follow-ups ({{ ws.followUps.length }})</h2>
        <div v-if="!ws.followUps.length" class="text-xs text-[#93A0C0]">No follow-ups scheduled yet.</div>
        <div v-for="f in ws.followUps" :key="f.id" class="p-3.5 rounded-xl bg-[#030407] border border-white/10 flex items-center justify-between gap-3">
          <label class="flex items-start gap-2.5 cursor-pointer">
            <input type="checkbox" :checked="f.done" @change="ws.toggleFollowUp(f.id)" class="mt-0.5 accent-[#D4FF24]" />
            <div>
              <div class="text-xs font-semibold" :class="f.done ? 'line-through text-[#6F7EA6]' : 'text-white'">{{ f.topic }}</div>
              <div class="text-[11px] text-[#93A0C0]">{{ f.client }} • Due {{ f.dueDate }}</div>
            </div>
          </label>
        </div>
      </div>

      <div class="rounded-2xl bg-[#080C18] border border-white/10 p-5 space-y-3">
        <h2 class="text-sm font-grotesk font-bold text-white">Open BriefReady Questions ({{ briefStore.pendingQuestions.length }})</h2>
        <div v-if="!briefStore.pendingQuestions.length" class="text-xs text-[#93A0C0]">
          No pending clarification questions from the active brief.
        </div>
        <div v-for="q in briefStore.pendingQuestions" :key="q.id" class="p-3.5 rounded-xl bg-[#030407] border border-white/10 space-y-1">
          <span class="text-[10px] font-mono-code uppercase text-[#D4FF24]">{{ q.priority }} • {{ q.impactArea }}</span>
          <div class="text-xs text-white">{{ q.question }}</div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { reactive } from 'vue';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { useBriefStore } from '@/stores/briefStore';

const ws = useWorkspaceStore();
const briefStore = useBriefStore();
const form = reactive({
  client: '',
  topic: '',
  dueDate: new Date(Date.now() + 2 * 24 * 3600 * 1000).toISOString().slice(0, 10)
});

function addFollowUp() {
  if (!form.topic.trim()) return;
  ws.addFollowUp({ client: form.client || 'Client', topic: form.topic, dueDate: form.dueDate });
  form.topic = '';
}
</script>
