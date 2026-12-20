<template>
  <section class="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
    <div>
      <div class="text-[11px] font-mono-code uppercase tracking-[0.22em] text-[#D4FF24]">
        Connected Accounts &amp; Extensions
      </div>
      <h2 class="text-2xl sm:text-3xl font-grotesk font-bold text-white mt-1">
        Integrations &amp; OAuth Connections
      </h2>
    </div>

    <div v-if="notice" class="p-3.5 rounded-xl bg-[#1558C9]/15 border border-[#1558C9]/45 text-xs text-[#DCE7FF]">
      {{ notice }}
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <!-- Google (Gmail + Google Calendar) -->
      <div class="glass-panel rounded-2xl p-6 space-y-4">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-base font-grotesk font-bold text-white">Google Workspace</h3>
            <p class="text-xs text-[#93A0C0]">Official Gmail API &amp; Google Calendar OAuth 2.0</p>
          </div>
          <span
            class="px-2.5 py-1 rounded-full text-[10px] font-mono-code uppercase"
            :class="ws.oauthStatus.connected.google ? 'bg-[#D4FF24]/15 text-[#D4FF24]' : 'bg-white/10 text-[#93A0C0]'"
          >
            {{ ws.oauthStatus.connected.google ? 'Connected' : 'Not Connected' }}
          </span>
        </div>

        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            @click="startOAuth('google')"
            class="lime-btn px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider"
          >
            Connect Google OAuth
          </button>
          <button
            v-if="ws.oauthStatus.connected.google"
            type="button"
            @click="disconnect('google')"
            class="px-4 py-2 rounded-full text-xs border border-white/15 text-[#FF8FA3]"
          >
            Disconnect
          </button>
        </div>

        <form @submit.prevent="connectToken('google', googleToken)" class="pt-3 border-t border-white/10 flex gap-2">
          <input
            v-model="googleToken"
            type="password"
            placeholder="Or paste Google OAuth Access Token..."
            class="flex-1 rounded-xl bg-[#030407] border border-white/15 px-3 py-2 text-xs text-white"
          />
          <button type="submit" class="px-4 py-2 rounded-xl bg-[#1558C9] text-xs font-semibold text-white">
            Verify
          </button>
        </form>
      </div>

      <!-- Microsoft (Outlook Mail + Calendar) -->
      <div class="glass-panel rounded-2xl p-6 space-y-4">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-base font-grotesk font-bold text-white">Microsoft 365</h3>
            <p class="text-xs text-[#93A0C0]">Official Outlook Mail &amp; Outlook Calendar via Graph API</p>
          </div>
          <span
            class="px-2.5 py-1 rounded-full text-[10px] font-mono-code uppercase"
            :class="ws.oauthStatus.connected.microsoft ? 'bg-[#D4FF24]/15 text-[#D4FF24]' : 'bg-white/10 text-[#93A0C0]'"
          >
            {{ ws.oauthStatus.connected.microsoft ? 'Connected' : 'Not Connected' }}
          </span>
        </div>

        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            @click="startOAuth('microsoft')"
            class="lime-btn px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider"
          >
            Connect Microsoft OAuth
          </button>
          <button
            v-if="ws.oauthStatus.connected.microsoft"
            type="button"
            @click="disconnect('microsoft')"
            class="px-4 py-2 rounded-full text-xs border border-white/15 text-[#FF8FA3]"
          >
            Disconnect
          </button>
        </div>

        <form @submit.prevent="connectToken('microsoft', msToken)" class="pt-3 border-t border-white/10 flex gap-2">
          <input
            v-model="msToken"
            type="password"
            placeholder="Or paste Microsoft Graph Access Token..."
            class="flex-1 rounded-xl bg-[#030407] border border-white/15 px-3 py-2 text-xs text-white"
          />
          <button type="submit" class="px-4 py-2 rounded-xl bg-[#1558C9] text-xs font-semibold text-white">
            Verify
          </button>
        </form>
      </div>
    </div>

    <!-- Browser Extension Card -->
    <div class="glass-panel-lime rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
      <div>
        <div class="text-[10px] font-mono-code uppercase tracking-wider text-[#D4FF24]">Manifest V3 Extension</div>
        <h3 class="text-base font-grotesk font-bold text-white mt-0.5">BriefReady Browser Extension</h3>
        <p class="text-xs text-[#93A0C0] mt-1">
          Included in the repository under <code class="text-[#D4FF24]">extension/</code> to scan selected text inside Gmail, WhatsApp Web, and Slack web.
        </p>
      </div>
      <button
        type="button"
        @click="ws.setModule('clarify')"
        class="px-4 py-2 rounded-full text-xs font-semibold border border-[#D4FF24]/50 text-[#D4FF24] hover:bg-[#D4FF24]/15"
      >
        Open BriefReady Studio
      </button>
    </div>
  </section>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { useWorkspaceStore } from '@/stores/workspaceStore';

const ws = useWorkspaceStore();
const notice = ref('');
const googleToken = ref('');
const msToken = ref('');

onMounted(() => ws.refreshOAuthStatus());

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

async function disconnect(provider) {
  await fetch(`/api/oauth/${provider}/disconnect`, { method: 'POST' });
  await ws.refreshOAuthStatus();
  notice.value = `Disconnected ${provider}.`;
}

async function connectToken(provider, token) {
  if (!token.trim()) return;
  const res = await fetch('/api/email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'connect-token', provider, accessToken: token })
  });
  const data = await res.json();
  if (!res.ok) {
    notice.value = data.error;
    return;
  }
  await ws.refreshOAuthStatus();
  notice.value = `${provider} connected and verified!`;
  googleToken.value = '';
  msToken.value = '';
}
</script>
