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
          placeholder="Search integrations..."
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

    <!-- 1-Click Google Workspace Connect Banner -->
    <div
      v-if="googleOAuthReady"
      class="rounded-2xl bg-[#080C18] border p-5 flex flex-wrap items-center justify-between gap-4"
      :class="googleConnectedCount === 4 ? 'border-[#BFE268]/50' : 'border-[#1558C9]/45'"
    >
      <div class="space-y-1">
        <div class="flex items-center gap-2">
          <span class="text-sm font-grotesk font-bold text-white">Google Workspace (1-Click Connect)</span>
          <span
            class="px-2 py-0.5 rounded-full text-[10px] font-mono-code uppercase"
            :class="googleConnectedCount > 0 ? 'bg-[#BFE268]/15 text-[#BFE268]' : 'bg-white/10 text-[#93A0C0]'"
          >
            {{ googleConnectedCount }}/4 connected
          </span>
        </div>
        <p class="text-xs text-[#93A0C0]">
          Connects Gmail, Google Calendar, Google Drive &amp; Google Meet together in one step. Make sure to check all permission boxes on Google's screen.
        </p>
      </div>
      <div class="flex items-center gap-2">
        <button
          type="button"
          :disabled="connectingGoogle"
          @click="startOAuth('google')"
          class="lime-btn px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wider disabled:opacity-50"
        >
          {{
            connectingGoogle
              ? 'Redirecting...'
              : googleConnectedCount === 4
                ? 'Reconnect Google Workspace'
                : 'Connect All Google Apps'
          }}
        </button>
      </div>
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

          <div class="flex items-center justify-between gap-2 text-[11px] text-[#5A6580]" :title="app.scopes.join(', ')">
            <span>{{ app.scopes.length }} permission{{ app.scopes.length === 1 ? '' : 's' }}</span>
            <a
              v-if="app.id === 'github'"
              href="https://github.com/settings/tokens/new?scopes=repo,read:user&description=BriefReady"
              target="_blank"
              rel="noopener noreferrer"
              class="text-[#93B8FF] hover:text-[#BFE268]"
            >
              Create token ↗
            </a>
            <a
              v-else-if="app.id === 'discord'"
              href="https://discord.com/developers/applications"
              target="_blank"
              rel="noopener noreferrer"
              class="text-[#93B8FF] hover:text-[#BFE268]"
            >
              Developer Portal ↗
            </a>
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
            <div
              v-if="cardFeedback[app.id]"
              class="text-[11px] rounded-lg px-2.5 py-1.5 border"
              :class="
                cardFeedback[app.id].type === 'error'
                  ? 'bg-[#FF4D6D]/10 border-[#FF4D6D]/40 text-[#FF8FA3]'
                  : 'bg-emerald-500/10 border-emerald-400/40 text-emerald-300'
              "
            >
              {{ cardFeedback[app.id].text }}
            </div>
            <div v-if="app.id === 'discord'" class="text-[10px] text-[#7D8FB8]">
              Use a <strong class="text-[#DCE7FF]">Bot Token</strong> (Developer Portal → App → Bot → Reset Token).
            </div>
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
const connectingGoogle = ref(false);
const tokenInputs = reactive({});
const showToken = reactive({});
const cardFeedback = reactive({});
// OAuth apps get one primary "Connect" button; the token field is an opt-in fallback
const isOAuthApp = (app) => (app.authType === 'oauth_google' || app.authType === 'oauth_microsoft') && app.oauthConfigured;
const syncPreview = ref([]);
const syncAppId = ref('');

const googleApps = computed(() => ws.integrationsCatalog.filter((a) => a.authType === 'oauth_google'));
const googleOAuthReady = computed(() => googleApps.value.some((a) => a.oauthConfigured));
const googleConnectedCount = computed(() => googleApps.value.filter((a) => a.connected).length);

onMounted(() => {
  ws.refreshIntegrations();
  try {
    const params = new URLSearchParams(window.location.search);
    const oauthErr = params.get('oauth_error');
    if (oauthErr) {
      notice.value = `Google connection failed: ${oauthErr}. Try clicking "Connect All Google Apps" again and make sure all checkboxes are ticked.`;
    } else if (params.get('oauth') === 'google') {
      notice.value = 'Google Workspace connected! Your Gmail, Calendar, Drive, and Meet permissions are ready.';
    }
  } catch { /* ignore */ }
});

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
  if (provider === 'google') connectingGoogle.value = true;
  try {
    const res = await fetch(`/api/oauth/${provider}/url`);
    const data = await res.json();
    if (res.ok && data.url) {
      window.location.href = data.url;
      return;
    }
    notice.value = data.error || 'Could not start OAuth connection.';
  } catch {
    notice.value = 'Network error starting OAuth connection. Check that the API server is running.';
  } finally {
    connectingGoogle.value = false;
  }
}

async function connectApp(app) {
  const cred = String(tokenInputs[app.id] || '').trim();
  cardFeedback[app.id] = null;
  if (!cred) {
    const msg = `Enter ${app.tokenHint} to verify and connect ${app.name}.`;
    notice.value = msg;
    cardFeedback[app.id] = { type: 'error', text: msg };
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
      const msg = data.error || `Could not verify ${app.name} credential.`;
      notice.value = msg;
      cardFeedback[app.id] = { type: 'error', text: msg };
      return;
    }
    tokenInputs[app.id] = '';
    await ws.refreshIntegrations();
    const stillConnected = Boolean(ws.integrationsCatalog.find((a) => a.id === app.id)?.connected);
    if (!stillConnected) {
      const msg = `${app.name} verified, but the browser could not save the session cookie. Disconnect unused apps or retry.`;
      notice.value = msg;
      cardFeedback[app.id] = { type: 'error', text: msg };
      return;
    }
    ws.logActivity(`Connected ${app.name} (${data.accountLabel})`, 'Integrations');
    const okMsg = `${app.name} connected as ${data.accountLabel}.`;
    notice.value = okMsg;
    cardFeedback[app.id] = { type: 'success', text: okMsg };
  } catch {
    const msg = `Network error connecting ${app.name}. Check that the API server is running.`;
    notice.value = msg;
    cardFeedback[app.id] = { type: 'error', text: msg };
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
