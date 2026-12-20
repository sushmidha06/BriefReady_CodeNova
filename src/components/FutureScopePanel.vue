<template>
  <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
    <!-- Left: Client Answer Link + Mixed Language + Adaptive Learning -->
    <div class="lg:col-span-6 space-y-6">
      <div class="glass-panel rounded-2xl p-6 space-y-4">
        <div class="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <span class="text-[10px] font-mono-code uppercase tracking-[0.2em] text-[#D4FF24]">
              Client Answer Page • Zero Sign-Up
            </span>
            <h3 class="text-lg font-grotesk font-semibold text-white">
              Shareable Client Tap-to-Answer Link
            </h3>
          </div>
          <ExternalLink class="w-5 h-5 text-[#D4FF24]" />
        </div>
        <p class="text-xs text-[#93A0C0] leading-relaxed">
          Generate a stateless link containing only your confirmed summary and open questions. Your
          client taps answers in seconds with no login or account required.
        </p>
        <div class="flex flex-wrap gap-3">
          <button
            type="button"
            @click="copyLink"
            class="lime-btn px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider"
          >
            {{ copiedLink ? 'Copied Client Link!' : 'Copy Shareable Link' }}
          </button>
          <button
            type="button"
            @click="$emit('previewClient')"
            class="px-5 py-2.5 rounded-full text-xs font-semibold border border-[#1558C9]/60 bg-[#1558C9]/15 text-white hover:border-[#D4FF24]"
          >
            Open Client Answer Preview
          </button>
        </div>
      </div>

      <div class="glass-panel rounded-2xl p-6 space-y-4">
        <div class="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <span class="text-[10px] font-mono-code uppercase tracking-[0.2em] text-[#4B8BFF]">
              Mixed-Language &amp; Adaptive Feedback
            </span>
            <h3 class="text-lg font-grotesk font-semibold text-white">
              Language Detection &amp; Rule Learning
            </h3>
          </div>
          <Languages class="w-5 h-5 text-[#4B8BFF]" />
        </div>

        <div class="grid grid-cols-2 gap-3 text-xs">
          <div class="p-3.5 rounded-xl bg-[#030407] border border-white/10">
            <div class="text-[#93A0C0]">Mixed-Language Match</div>
            <div class="text-base font-grotesk font-bold mt-1" :class="store.analysis.engine.mixedLanguageDetected ? 'text-[#D4FF24]' : 'text-white'">
              {{ store.analysis.engine.mixedLanguageDetected ? 'Detected (Tamil/Hindi)' : 'English Standard' }}
            </div>
          </div>
          <div class="p-3.5 rounded-xl bg-[#030407] border border-white/10">
            <div class="text-[#93A0C0]">Adaptive Feedback</div>
            <div class="text-base font-grotesk font-bold text-[#93B8FF] mt-1">
              +{{ store.feedbackStats.acceptedCount }} / -{{ store.feedbackStats.rejectedCount }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Right: Browser Extension (Manifest V3) & Team Library Sharing -->
    <div class="lg:col-span-6 space-y-6">
      <div class="glass-panel-lime rounded-2xl p-6 space-y-4">
        <div class="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <span class="text-[10px] font-mono-code uppercase tracking-[0.2em] text-[#D4FF24]">
              Manifest V3 Ready • Gmail &amp; WhatsApp Web
            </span>
            <h3 class="text-lg font-grotesk font-semibold text-white">
              BriefReady Browser Extension
            </h3>
          </div>
          <Puzzle class="w-5 h-5 text-[#D4FF24]" />
        </div>

        <p class="text-xs text-[#DCE7FF] leading-relaxed">
          Highlight any client message inside Gmail, WhatsApp Web, or Slack web and click the
          <strong>BriefReady Extension</strong> icon to run Evidence Quote Guard analysis directly
          without leaving your inbox.
        </p>

        <div class="p-3.5 rounded-xl bg-[#030407] border border-[#1558C9]/40 text-xs font-mono-code text-[#B8D0FF] space-y-1">
          <div>1. Open <span class="text-[#D4FF24]">chrome://extensions</span> &amp; enable Developer Mode</div>
          <div>2. Click <span class="text-[#D4FF24]">Load unpacked</span> → select <span class="text-white">BriefReady/extension</span></div>
          <div>3. Select text on any email/chat &amp; click BriefReady</div>
        </div>
      </div>

      <div class="glass-panel rounded-2xl p-6 space-y-4">
        <div class="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <span class="text-[10px] font-mono-code uppercase tracking-[0.2em] text-[#4B8BFF]">
              Team Rule Sharing
            </span>
            <h3 class="text-lg font-grotesk font-semibold text-white">
              Export / Share Team Library JSON
            </h3>
          </div>
          <Users class="w-5 h-5 text-[#4B8BFF]" />
        </div>

        <div class="flex flex-wrap gap-3">
          <button
            type="button"
            @click="downloadTeamLibrary"
            class="px-4 py-2 rounded-full text-xs font-medium border border-[#1558C9]/60 bg-[#1558C9]/15 text-[#DCE7FF] hover:border-[#D4FF24]"
          >
            Download Team Library (.json)
          </button>
          <span class="text-xs text-[#93A0C0] self-center">
            Active preset: <strong class="text-white">{{ store.projectType }}</strong> •
            {{ store.customVagueTerms.length }} custom term(s)
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { ExternalLink, Languages, Puzzle, Users } from 'lucide-vue-next';
import { useBriefStore } from '@/stores/briefStore';

defineEmits(['previewClient']);

const store = useBriefStore();
const copiedLink = ref(false);

async function copyLink() {
  const url = store.buildClientAnswerLink();
  if (!url) return;
  await navigator.clipboard.writeText(url);
  copiedLink.value = true;
  setTimeout(() => { copiedLink.value = false; }, 1800);
}

function downloadTeamLibrary() {
  const payload = JSON.stringify(
    {
      projectType: store.projectType,
      customVagueTerms: store.customVagueTerms,
      suppressedRuleIds: store.suppressedRuleIds
    },
    null,
    2
  );
  const blob = new Blob([payload], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `briefready-team-library-${store.projectType}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
</script>
