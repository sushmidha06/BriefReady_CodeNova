<template>
  <TiltCard3D accent="lime" :max-tilt="2.5">
    <div class="p-6 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span class="text-[10px] font-mono-code uppercase tracking-[0.2em] text-[#BFE268]">
            Original Source Text • Live Quote Spotlight
          </span>
          <h3 class="text-lg font-grotesk font-semibold text-white mt-0.5">
            Side-by-Side Evidence View
          </h3>
        </div>

        <div class="flex items-center gap-2">
          <span
            class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono-code bg-[#BFE268]/15 border border-[#BFE268]/45 text-[#BFE268]"
          >
            <CheckCircle2 class="w-3.5 h-3.5" />
            Quote Guard: {{ store.analysis.quoteGuard.verifiedCount }}/{{
              store.analysis.quoteGuard.totalQuotesChecked
            }}
            Verified
          </span>
        </div>
      </div>

      <!-- Highlighted Source Text Box -->
      <div
        class="p-4 rounded-xl bg-[#030407] border border-[#1558C9]/35 text-sm leading-7 text-[#DCE7FF] font-normal whitespace-pre-wrap break-words"
      >
        <template v-for="(segment, idx) in highlightedSegments" :key="idx">
          <mark
            v-if="segment.type !== 'plain'"
            class="px-1.5 py-0.5 rounded-md font-medium transition-all cursor-pointer"
            :class="segmentClass(segment)"
            :title="segment.label"
            @mouseenter="store.highlightQuote(segment.text)"
            @mouseleave="store.clearHighlight()"
          >
            {{ segment.text }}
          </mark>
          <span v-else>{{ segment.text }}</span>
        </template>
      </div>

      <!-- Legend (icons + text, not relying on color alone) -->
      <div class="flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#93A0C0]">
        <div class="flex flex-wrap items-center gap-4">
          <span class="inline-flex items-center gap-1.5">
            <span class="w-2.5 h-2.5 rounded-sm bg-[#BFE268]/30 border border-[#BFE268]"></span>
            Confirmed Quote
          </span>
          <span class="inline-flex items-center gap-1.5">
            <span class="w-2.5 h-2.5 rounded-sm bg-[#1558C9]/35 border border-[#4B8BFF]"></span>
            Unclear / Ambiguous
          </span>
          <span class="inline-flex items-center gap-1.5">
            <span class="w-2.5 h-2.5 rounded-sm bg-[#FF4D6D]/30 border border-[#FF4D6D]"></span>
            Conflict / Scope Signal
          </span>
        </div>
        <span v-if="store.activeQuoteHighlight" class="font-mono-code text-[#BFE268]">
          Focused: "{{ store.activeQuoteHighlight }}"
        </span>
      </div>
    </div>
  </TiltCard3D>
</template>

<script setup>
import { computed } from 'vue';
import { CheckCircle2 } from 'lucide-vue-next';
import { useBriefStore } from '@/stores/briefStore';
import TiltCard3D from './TiltCard3D.vue';

const store = useBriefStore();

const highlightedSegments = computed(() => {
  const text = store.requestText || '';
  const a = store.analysis;
  if (!a || !text) return [{ type: 'plain', text }];

  const matches = [];
  const collect = (quote, type, label) => {
    if (!quote) return;
    const idx = text.toLowerCase().indexOf(quote.toLowerCase());
    if (idx !== -1) {
      matches.push({ start: idx, end: idx + quote.length, type, label });
    }
  };

  for (const c of a.confirmed) {
    if (c.userStatus !== 'rejected') collect(c.quote, 'confirmed', `Confirmed: ${c.point}`);
  }
  for (const u of a.unclear) {
    if (u.userStatus !== 'rejected') collect(u.quote, 'unclear', `Unclear: ${u.point}`);
  }
  for (const w of a.scopeWarnings) {
    collect(w.quote, 'warning', `Scope Signal: ${w.signal}`);
  }

  // Sort and prevent overlaps
  matches.sort((x, y) => x.start - y.start || y.end - x.end);
  const nonOverlapping = [];
  let cursor = 0;
  for (const m of matches) {
    if (m.start >= cursor) {
      nonOverlapping.push(m);
      cursor = m.end;
    }
  }

  const segments = [];
  let pos = 0;
  for (const m of nonOverlapping) {
    if (m.start > pos) {
      segments.push({ type: 'plain', text: text.slice(pos, m.start) });
    }
    segments.push({
      type: m.type,
      label: m.label,
      text: text.slice(m.start, m.end)
    });
    pos = m.end;
  }
  if (pos < text.length) {
    segments.push({ type: 'plain', text: text.slice(pos) });
  }
  return segments;
});

function segmentClass(segment) {
  const isFocused =
    store.activeQuoteHighlight &&
    segment.text.toLowerCase() === store.activeQuoteHighlight.toLowerCase();

  const focusRing = isFocused ? 'ring-2 ring-white scale-[1.02] shadow-lg' : '';

  if (segment.type === 'confirmed') {
    return `bg-[#BFE268]/20 text-[#EEFF9E] border border-[#BFE268]/50 ${focusRing}`;
  }
  if (segment.type === 'unclear') {
    return `bg-[#1558C9]/30 text-[#BCD6FF] border border-[#4B8BFF]/60 ${focusRing}`;
  }
  return `bg-[#FF4D6D]/25 text-[#FFB3C0] border border-[#FF4D6D]/60 ${focusRing}`;
}
</script>
