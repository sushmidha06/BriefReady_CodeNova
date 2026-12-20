<template>
  <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
    <!-- Left: Updated Client Message Input -->
    <div class="lg:col-span-5 glass-panel rounded-2xl p-6 space-y-4">
      <div class="border-b border-white/10 pb-3">
        <h3 class="text-lg font-grotesk font-semibold text-white">
          Scope Change Tracker
        </h3>
        <p class="text-xs text-[#93A0C0] mt-1">
          Compare a follow-up client reply against the original request and draft a change note.
        </p>
      </div>

      <div>
        <label class="block text-xs uppercase tracking-wider text-[#93A0C0] mb-1.5">
          Updated Client Reply / Revised Scope
        </label>
        <textarea
          v-model="store.updatedClientText"
          rows="6"
          placeholder="Paste the updated client reply here..."
          class="w-full rounded-xl bg-[#030407] border border-[#1558C9]/45 px-4 py-3 text-sm text-white leading-relaxed focus:outline-none focus:border-[#D4FF24]"
        ></textarea>
      </div>

      <div v-if="store.scopeChangeError" class="text-xs text-[#FF8FA3]">
        {{ store.scopeChangeError }}
      </div>

      <button
        type="button"
        @click="store.runScopeChange()"
        :disabled="store.scopeChangeLoading"
        class="lime-btn w-full py-3 rounded-full text-xs font-bold uppercase tracking-[0.18em] flex items-center justify-center gap-2"
      >
        <ArrowLeftRight class="w-4 h-4" />
        {{ store.scopeChangeLoading ? 'Comparing Versions...' : 'Compare Scope Versions' }}
      </button>
    </div>

    <!-- Right: Added / Removed / Changed Evidence Diff + Polite Change-Request Note -->
    <div class="lg:col-span-7 glass-panel rounded-2xl p-6 space-y-4">
      <div class="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <span class="text-[10px] font-mono-code uppercase tracking-[0.2em] text-[#4B8BFF]">
            Verified Dual-Version Quotes
          </span>
          <h3 class="text-lg font-grotesk font-semibold text-white">Scope Diff Results</h3>
        </div>
        <span
          v-if="store.scopeChangeResult"
          class="text-xs font-mono-code text-[#D4FF24]"
        >
          {{ store.scopeChangeResult.quoteGuard.verifiedCount }} Quotes Verified
        </span>
      </div>

      <div
        v-if="!store.scopeChangeResult"
        class="p-8 text-center text-xs text-[#93A0C0] border border-dashed border-white/15 rounded-xl"
      >
        Click <strong class="text-white">Compare Scope Versions</strong> to inspect Added,
        Removed, and Changed requirements with exact quotes from both messages.
      </div>

      <div v-else class="space-y-4">
        <div class="p-3 rounded-xl bg-[#1558C9]/15 border border-[#1558C9]/40 text-xs text-[#DCE7FF]">
          {{ store.scopeChangeResult.summary }}
        </div>

        <!-- Inline Word-Level Diff (powered by 'diff') -->
        <div
          v-if="store.scopeChangeResult.textDiff?.length"
          class="p-4 rounded-xl bg-[#030407] border border-white/15 space-y-2"
        >
          <div class="text-[10px] font-mono-code uppercase tracking-wider text-[#93B8FF]">
            Word-Level Text Diff
          </div>
          <p class="text-xs leading-relaxed">
            <span
              v-for="(part, idx) in store.scopeChangeResult.textDiff"
              :key="idx"
              :class="
                part.added
                  ? 'bg-[#D4FF24]/20 text-[#D4FF24] px-0.5 rounded'
                  : part.removed
                    ? 'bg-[#FF4D6D]/20 text-[#FF8FA3] line-through px-0.5 rounded'
                    : 'text-[#B8C7E8]'
              "
            >{{ part.value }}</span>
          </p>
        </div>

        <div
          v-for="item in store.scopeChangeResult.items"
          :key="item.id"
          class="p-4 rounded-xl bg-[#030407] border border-white/15 space-y-2.5"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-sm font-semibold text-white">{{ item.topic }}</span>
            <span
              class="px-2.5 py-0.5 rounded-full text-[10px] font-mono-code uppercase"
              :class="badgeClass(item.changeType)"
            >
              {{ item.changeType }}
            </span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-mono-code">
            <div
              v-if="item.previousQuote"
              class="p-2.5 rounded-lg bg-[#FF4D6D]/10 border border-[#FF4D6D]/30 text-[#FFB3C0]"
            >
              Original: "{{ item.previousQuote }}"
            </div>
            <div
              v-if="item.updatedQuote"
              class="p-2.5 rounded-lg bg-[#D4FF24]/10 border border-[#D4FF24]/30 text-[#ECFF9B]"
            >
              Updated: "{{ item.updatedQuote }}"
            </div>
          </div>

          <p class="text-xs text-[#93A0C0]">{{ item.impact }}</p>
        </div>

        <!-- Polite Change-Request Note -->
        <div
          v-if="store.scopeChangeResult.changeRequestNote"
          class="p-4 rounded-xl bg-[#030407] border border-[#D4FF24]/40 space-y-2.5"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-[10px] font-mono-code uppercase tracking-wider text-[#D4FF24]">
              Polite Change-Request Note (Ready to Send)
            </span>
            <button
              type="button"
              @click="copyNote"
              class="px-3 py-1 rounded-full text-[11px] font-semibold bg-[#D4FF24]/15 border border-[#D4FF24]/50 text-[#D4FF24] hover:bg-[#D4FF24] hover:text-[#030407] transition-colors"
            >
              {{ copiedNote ? 'Copied!' : 'Copy Note' }}
            </button>
          </div>
          <pre class="text-xs text-[#DCE7FF] whitespace-pre-wrap font-sans leading-relaxed">{{
            store.scopeChangeResult.changeRequestNote
          }}</pre>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { ArrowLeftRight } from 'lucide-vue-next';
import { useBriefStore } from '@/stores/briefStore';

const store = useBriefStore();
const copiedNote = ref(false);

function badgeClass(type) {
  if (type === 'Added') return 'bg-[#D4FF24]/15 text-[#D4FF24] border border-[#D4FF24]/45';
  if (type === 'Removed') return 'bg-[#FF4D6D]/20 text-[#FF8FA3] border border-[#FF4D6D]/45';
  return 'bg-[#1558C9]/25 text-[#93B8FF] border border-[#1558C9]/50';
}

async function copyNote() {
  if (!store.scopeChangeResult?.changeRequestNote) return;
  await navigator.clipboard.writeText(store.scopeChangeResult.changeRequestNote);
  copiedNote.value = true;
  setTimeout(() => { copiedNote.value = false; }, 1600);
}
</script>
