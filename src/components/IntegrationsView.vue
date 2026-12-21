<template>
  <section class="page">
    <!-- Header + Search & Category Filter -->
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="page-title">Integrations</h1>
        <p class="page-subtitle">
          Connect the tools you already use. Only verified connections show as connected.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <input
          v-model="search"
          type="text"
          placeholder="Search 17 integrations..."
          class="rounded-full bg-[#080C18] border border-white/15 px-4 py-2 text-xs text-white placeholder-[#5B6B92] focus:outline-none focus:border-[#BFE268]"
        />
        <select
          v-model="categoryFilter"
          class="rounded-full bg-[#080C18] border border-white/15 px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#BFE268]"
        >
          <option value="All">All Categories</option>
          <option v-for="cat in categories" :key="cat" :value="cat">{{ cat }}</option>
        </select>
      </div>
    </div>

    <div v-if="notice" class="p-3.5 rounded-xl bg-[#1558C9]/15 border border-[#1558C9]/45 text-xs text-[#DCE7FF]">
      {{ notice }}
    </div>

    <!-- Integrations Grid -->
    <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      <div
        v-for="app in filteredApps"
        :key="app.id"
        class="rounded-2xl bg-[#080C18] border p-5 flex flex-col justify-between gap-4"
        :class="app.connected ? 'border-[#BFE268]/50' : 'border-white/10'"
      >
        <div class="space-y-3">
          <div class="flex items-start justify-between gap-3">
            <div>
              <div class="flex items-center gap-2">
                <span class="text-base font-grotesk font-bold text-white">{{ app.name }}</span>
                <span class="text-[10px] font-mono-code uppercase px-2 py-0.5 rounded bg-white/5 text-[#93A0C0]">
                  {{ app.category }}
                </span>
              </div>
              <div v-if="app.accountLabel" class="text-xs text-[#BFE268] mt-0.5">
                Account: {{ app.accountLabel }}
              </div>
            </div>

            <span
              class="px-2.5 py-1 rounded-full text-[10px] font-mono-code uppercase shrink-0"
              :class="app.connected ? 'bg-[#BFE268]/15 text-[#BFE268]' : 'bg-white/10 text-[#93A0C0]'"
            >
              {{ app.connected ? 'Connected' : 'Not Connected' }}
            </span>
          </div>

          <ul class="space-y-1 text-xs text-[#93A0C0]">
            <li v-for="(feat, i) in app.enables" :key="i">• {{ feat }}</li>
          </ul>

          <div class="text-[11px] text-[#5A6580]" :title="app.scopes.join(', ')">
            {{ app.scopes.length }} permission{{ app.scopes.length === 1 ? '' : 's' }}
          </div>
        </div>

        <!-- Connection Controls -->
        <div class="pt-3 border-t border-white/10 space-y-2">
          <div v-if="!app.connected" class="space-y-2">
            <button
              v-if="isOAuthApp(app)"
              type="button"
              @click="startOAuth(app.authType === 'oauth_google' ? 'google' : 'microsoft')"
              class="w-full py-2 rounded-full text-xs font-semibold bg-[#1558C9] text-white hover:bg-[#236ce6]"
            >
              Connect {{ app.name }}
            </button>
            <button
              v-if="isOAuthApp(app) && !showToken[app.id]"
              type="button"
              @click="showToken[app.id] = true"
              class="w-full text-[11px] text-[#5A6580] hover:text-[#93A0C0]"
            >
              Use an access token instead
            </button>

            <form v-if="!isOAuthApp(app) || showToken[app.id]" @submit.prevent="connectApp(app)" class="flex gap-1.5">
              <input
                v-model="tokenInputs[app.id]"
                type="password"
                :placeholder="app.tokenHint"
                class="flex-1 min-w-0 rounded-xl bg-[#030407] border border-white/15 px-3 py-1.5 text-xs text-white placeholder-[#5B6B92]"
              />
              <button
                type="submit"
                :disabled="busyApp === app.id"
                class="lime-btn px-3.5 py-1.5 rounded-xl text-[11px] font-bold uppercase shrink-0"
              >
                {{ busyApp === app.id ? '...' : 'Connect' }}
              </button>
            </form>
          </div>

          <div v-else class="flex flex-wrap items-center justify-between gap-2">
            <button
              v-if="['github', 'notion', 'gmail', 'outlook'].includes(app.id)"
              type="button"
              @click="syncApp(app.id)"
              class="px-3.5 py-1.5 rounded-full text-xs bg-[#1558C9]/25 border border-[#1558C9]/50 text-[#93B8FF] hover:text-white"
            >
              Sync now
            </button>
            <button
              type="button"
              @click="disconnectApp(app.id)"
              class="px-3.5 py-1.5 rounded-full text-xs border border-white/15 text-[#FF8FA3] hover:border-[#FF8FA3]"
            >
              Disconnect
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Synced Data Preview -->
    <div v-if="syncPreview.length" class="rounded-2xl bg-[#080C18] border border-[#BFE268]/40 p-5 space-y-3">
      <div class="text-xs font-mono-code uppercase text-[#BFE268]">Synced Items from {{ syncAppId }}</div>
      <pre class="max-h-56 overflow-y-auto text-xs font-mono-code text-[#DCE7FF] bg-[#030407] p-3.5 rounded-xl border border-white/10">{{ JSON.stringify(syncPreview, null, 2) }}</pre>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useWorkspaceStore } from '@/stores/workspaceStore';

const ws = useWorkspaceStore();
const search = ref('');
const categoryFilter = ref('All');
const notice = ref('');
const busyApp = ref('');
const tokenInputs = reactive({});
const showToken = reactive({});
// OAuth apps get one primary "Connect" button; the token field is an opt-in fallback
const isOAuthApp = (app) => (app.authType === 'oauth_google' || app.authType === 'oauth_microsoft') && app.oauthConfigured;
const syncPreview = ref([]);
const syncAppId = ref('');

onMounted(() => ws.refreshIntegrations());

const categories = computed(() => [...new Set(ws.integrationsCatalog.map((a) => a.category))]);

const filteredApps = computed(() => {
  const q = search.value.trim().toLowerCase();
  return ws.integrationsCatalog.filter((app) => {
    const matchCat = categoryFilter.value === 'All' || app.category === categoryFilter.value;
    const matchQ = !q || app.name.toLowerCase().includes(q) || app.category.toLowerCase().includes(q);
    return matchCat && matchQ;
  });
});

async function startOAuth(provider) {
  notice.value = '';
  const res = await fetch(`/api/oauth/${provider}/url`);
  const data = await res.json();
  if (data.url) {
    window.location.href = data.url;
  } else {
    notice.value = data.error;
  }
}

async function connectApp(app) {
  const cred = tokenInputs[app.id];
  if (!cred || !cred.trim()) {
    notice.value = `Enter ${app.tokenHint} to verify and connect ${app.name}.`;
    return;
  }
  busyApp.value = app.id;
  notice.value = '';
  try {
    const res = await fetch('/api/integrations/connect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ appId: app.id, credential: cred })
    });
    const data = await res.json();
    if (!res.ok) {
      notice.value = data.error || `Could not verify ${app.name} credential.`;
      return;
    }
    tokenInputs[app.id] = '';
    await ws.refreshIntegrations();
    ws.logActivity(`Connected ${app.name} (${data.accountLabel})`, 'Integrations');
    notice.value = `${app.name} connected as ${data.accountLabel}.`;
  } finally {
    busyApp.value = '';
  }
}

async function disconnectApp(appId) {
  await fetch('/api/integrations/disconnect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ appId })
  });
  await ws.refreshIntegrations();
  ws.logActivity(`Disconnected ${appId}`, 'Integrations');
  notice.value = `Disconnected ${appId}.`;
}

async function syncApp(appId) {
  notice.value = '';
  const res = await fetch('/api/integrations/sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ appId })
  });
  const data = await res.json();
  if (!res.ok) {
    notice.value = data.error || 'Sync failed.';
    return;
  }
  syncAppId.value = appId;
  syncPreview.value = data.items || [];
  ws.logActivity(`Synced ${syncPreview.value.length} item(s) from ${appId}`, 'Integrations');
}
</script>
