<template>
  <section class="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-grotesk font-bold text-white">Clients</h1>
        <p class="text-sm text-[#93A0C0] mt-1">Manage client contacts and view their briefs, projects, and invoices.</p>
      </div>
      <button type="button" @click="showForm = !showForm" class="lime-btn px-5 py-2.5 rounded-full text-xs font-bold uppercase">
        + Add Client
      </button>
    </div>

    <form v-if="showForm" @submit.prevent="saveClient" class="rounded-2xl bg-[#080C18] border border-white/15 p-5 grid grid-cols-1 sm:grid-cols-4 gap-3">
      <input v-model="form.name" type="text" placeholder="Client Name *" class="rounded-xl bg-[#030407] border border-white/15 px-3 py-2 text-xs text-white" />
      <input v-model="form.email" type="email" placeholder="Email" class="rounded-xl bg-[#030407] border border-white/15 px-3 py-2 text-xs text-white" />
      <input v-model="form.company" type="text" placeholder="Company" class="rounded-xl bg-[#030407] border border-white/15 px-3 py-2 text-xs text-white" />
      <button type="submit" class="lime-btn rounded-xl text-xs font-bold uppercase">Save Client</button>
    </form>

    <div v-if="!ws.clients.length" class="rounded-2xl bg-[#080C18] border border-white/10 p-10 text-center space-y-2">
      <p class="text-sm text-white font-medium">No clients added yet</p>
      <p class="text-xs text-[#93A0C0]">Clients are added automatically when you create a project from BriefReady or add them above.</p>
    </div>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <div v-for="c in ws.clients" :key="c.id" class="rounded-2xl bg-[#080C18] border border-white/10 p-5 space-y-3">
        <div class="flex items-start justify-between">
          <div>
            <h3 class="text-base font-grotesk font-bold text-white">{{ c.name }}</h3>
            <div class="text-xs text-[#93B8FF]">{{ c.company || 'Independent Client' }}</div>
            <div v-if="c.email" class="text-xs text-[#93A0C0] mt-0.5">{{ c.email }}</div>
          </div>
          <button type="button" @click="ws.removeClient(c.id)" class="text-xs text-[#93A0C0] hover:text-[#FF8FA3]">Remove</button>
        </div>

        <div class="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-[#93A0C0]">
          <span>{{ clientProjectCount(c.name) }} project(s)</span>
          <button type="button" @click="ws.setModule('clarify')" class="text-[#BFE268] hover:underline">New Brief →</button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { reactive, ref } from 'vue';
import { useWorkspaceStore } from '@/stores/workspaceStore';

const ws = useWorkspaceStore();
const showForm = ref(false);
const form = reactive({ name: '', email: '', company: '' });

function saveClient() {
  if (!form.name.trim()) return;
  ws.upsertClient({ ...form });
  form.name = '';
  form.email = '';
  form.company = '';
  showForm.value = false;
}

function clientProjectCount(name) {
  return ws.projects.filter((p) => (p.client || '').toLowerCase() === name.toLowerCase()).length;
}
</script>
