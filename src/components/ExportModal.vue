<template>
  <div
    v-if="open"
    class="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
    @click.self="$emit('close')"
  >
    <div class="glass-panel-lime w-full max-w-3xl rounded-3xl p-6 sm:p-7 space-y-5 relative">
      <div class="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <span class="text-[10px] font-mono-code uppercase tracking-[0.22em] text-[#D4FF24]">
            Export to Tools &amp; Share Without Account
          </span>
          <h3 class="text-xl font-grotesk font-bold text-white mt-0.5">
            Export Verified Project Brief
          </h3>
        </div>
        <button
          type="button"
          @click="$emit('close')"
          class="p-2 rounded-full text-[#93A0C0] hover:text-white hover:bg-white/10"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Format Tabs (Markdown, Notion, Trello JSON, Proposal, Raw JSON) -->
      <div class="flex flex-wrap gap-2">
        <button
          v-for="mode in exportModes"
          :key="mode.id"
          type="button"
          @click="previewMode = mode.id"
          class="px-3.5 py-1.5 rounded-full text-xs font-mono-code uppercase border transition-colors"
          :class="
            previewMode === mode.id
              ? 'border-[#D4FF24] bg-[#D4FF24]/15 text-[#D4FF24]'
              : 'border-white/15 text-[#93A0C0] hover:text-white'
          "
        >
          {{ mode.label }}
        </button>
      </div>

      <pre
        class="max-h-72 overflow-y-auto rounded-2xl bg-[#030407] border border-[#1558C9]/40 p-4 text-xs font-mono-code text-[#DCE7FF] whitespace-pre-wrap leading-relaxed"
      >{{ previewContent }}</pre>

      <!-- Shareable Client Answer Page Link -->
      <div class="p-3.5 rounded-2xl bg-[#060B18] border border-[#1558C9]/40 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div class="text-xs font-semibold text-white">Client Tap-to-Answer Link (No Sign-up)</div>
          <div class="text-[11px] text-[#93A0C0]">
            Stateless link where your client taps quick answers to open questions.
          </div>
        </div>
        <div class="flex items-center gap-2">
          <button
            type="button"
            @click="copyClientLink"
            class="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#1558C9] text-white hover:bg-[#246be2]"
          >
            {{ clientLinkCopied ? 'Link Copied!' : 'Copy Client Link' }}
          </button>
          <button
            type="button"
            @click="openClientPreview"
            class="px-3.5 py-1.5 rounded-full text-xs border border-[#D4FF24]/50 text-[#D4FF24] hover:bg-[#D4FF24]/15"
          >
            Preview Client View
          </button>
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div class="flex flex-wrap gap-2.5">
          <button
            type="button"
            @click="copyOutput"
            class="lime-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider"
          >
            <Check v-if="copied" class="w-4 h-4" />
            <Copy v-else class="w-4 h-4" />
            {{ copied ? 'Copied!' : 'Copy Output' }}
          </button>

          <button
            type="button"
            @click="downloadFile('md')"
            class="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-medium border border-[#1558C9]/60 bg-[#1558C9]/15 text-[#DCE7FF] hover:border-[#D4FF24]"
          >
            <Download class="w-3.5 h-3.5" />
            Download .md
          </button>

          <button
            type="button"
            @click="downloadFile('json')"
            class="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-medium border border-white/15 text-[#DCE7FF] hover:border-[#D4FF24]"
          >
            <FileJson class="w-3.5 h-3.5" />
            Download .json
          </button>
        </div>

        <button
          type="button"
          @click="printBrief"
          class="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs text-[#93A0C0] hover:text-white border border-white/10"
        >
          <Printer class="w-3.5 h-3.5" />
          Print / PDF
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import { Check, Copy, Download, FileJson, Printer, X } from 'lucide-vue-next';
import { useBriefStore } from '@/stores/briefStore';

defineProps({
  open: { type: Boolean, default: false }
});

const emit = defineEmits(['close', 'previewClient']);

const store = useBriefStore();
const previewMode = ref('markdown');
const copied = ref(false);
const clientLinkCopied = ref(false);

const exportModes = [
  { id: 'markdown', label: 'Markdown' },
  { id: 'notion', label: 'Notion' },
  { id: 'trello', label: 'Trello JSON' },
  { id: 'proposal', label: 'Proposal' },
  { id: 'json', label: 'Full JSON' }
];

const previewContent = computed(() => {
  if (!store.analysis) return '';
  if (previewMode.value === 'markdown') return store.buildMarkdownExport();
  if (previewMode.value === 'notion') return store.buildNotionExport();
  if (previewMode.value === 'trello') return store.buildTrelloJsonExport();
  if (previewMode.value === 'proposal') return store.buildProposalExport();
  return JSON.stringify(store.analysis, null, 2);
});

async function copyOutput() {
  try {
    await navigator.clipboard.writeText(previewContent.value);
    copied.value = true;
    setTimeout(() => {
      copied.value = false;
    }, 1800);
  } catch {
    copied.value = false;
  }
}

async function copyClientLink() {
  const link = store.buildClientAnswerLink();
  if (!link) return;
  await navigator.clipboard.writeText(link);
  clientLinkCopied.value = true;
  setTimeout(() => { clientLinkCopied.value = false; }, 1800);
}

function openClientPreview() {
  emit('close');
  emit('previewClient');
}

function downloadFile(ext) {
  const content =
    ext === 'md'
      ? previewMode.value === 'notion'
        ? store.buildNotionExport()
        : store.buildMarkdownExport()
      : previewMode.value === 'trello'
        ? store.buildTrelloJsonExport()
        : JSON.stringify(store.analysis, null, 2);
  const blob = new Blob([content], {
    type: ext === 'md' ? 'text/markdown;charset=utf-8' : 'application/json;charset=utf-8'
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = previewMode.value === 'trello' ? 'briefready-trello.json' : `briefready-export.${ext}`;
  a.click();
  URL.revokeObjectURL(url);
}

function printBrief() {
  window.print();
}
</script>
