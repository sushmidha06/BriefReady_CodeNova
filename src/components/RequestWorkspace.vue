<template>
  <section id="workspace" class="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
    <!-- Slim bar once results exist: the page is now about the results -->
    <div v-if="compact" class="flex flex-wrap items-center justify-between gap-3">
      <div class="min-w-0">
        <h1 class="text-lg font-grotesk font-bold text-white truncate">
          {{ store.projectContext || 'Client request' }}
        </h1>
        <p class="text-xs text-[#93A0C0] mt-0.5">Highlighted quotes show exactly where each point comes from.</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          @click="editing = true"
          class="px-4 py-2 rounded-full text-xs font-medium border border-white/15 text-[#DCE7FF] hover:border-[#BFE268] hover:text-[#BFE268] transition-colors"
        >
          Edit request
        </button>
        <button
          type="button"
          @click="createProjectNow"
          class="px-4 py-2 rounded-full text-xs font-medium border border-[#1558C9]/60 bg-[#1558C9]/15 text-[#CFE0FF] hover:border-[#4B8BFF] transition-colors"
          title="Turn the confirmed deliverables into a project with tasks"
        >
          Create project &amp; tasks
        </button>
      </div>
    </div>

    <!-- Clean Header -->
    <div v-else class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-xl sm:text-2xl font-grotesk font-bold text-white">Analyze Client Request</h1>
        <p class="text-xs text-[#93A0C0] mt-0.5">
          Paste what the client sent (text, screenshot, file or voice). We show what is confirmed, unclear and missing.
        </p>
      </div>

      <!-- Single Compact Sample Picker -->
      <select
        aria-label="Load sample client request"
        @change="(e) => { const p = presets.find((x) => x.id === e.target.value); if (p) selectPreset(p); }"
        class="rounded-full bg-[#080C18] border border-white/15 px-3.5 py-2 text-xs text-[#DCE7FF] hover:border-[#BFE268] focus:outline-none"
      >
        <option value="">Load sample request...</option>
        <option v-for="preset in presets" :key="preset.id" :value="preset.id">
          {{ preset.label }}
        </option>
      </select>
    </div>

    <template v-if="!compact">
    <!-- Input Mode Selector (Text | Screenshots OCR | Documents & PDFs | Voice Audio) -->
    <div class="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-[#080C18] border border-white/10">
      <div class="flex flex-wrap gap-2">
        <button
          v-for="mode in inputModes"
          :key="mode.id"
          type="button"
          @click="activeInputMode = mode.id"
          class="px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-2 border transition-colors"
          :class="
            activeInputMode === mode.id
              ? 'bg-[#BFE268] text-[#030407] border-[#BFE268] font-bold'
              : 'bg-[#030407] text-[#B8C7E8] border-white/10 hover:border-[#1558C9]'
          "
        >
          <component :is="mode.icon" class="w-3.5 h-3.5" />
          {{ mode.label }}
        </button>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <select
          :value="store.projectType"
          @change="(e) => store.setProjectType(e.target.value)"
          class="rounded-xl bg-[#030407] border border-white/15 px-3 py-1.5 text-xs text-white"
          title="Project Type Library"
        >
          <option v-for="opt in store.projectTypeOptions" :key="opt.id" :value="opt.id">
            {{ opt.label }}
          </option>
        </select>

        <label class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs border border-white/15 bg-[#030407] text-[#CFE0FF] cursor-pointer hover:border-[#1558C9]">
          <input
            type="checkbox"
            :checked="store.autoSaveEnabled"
            @change="store.toggleAutoSave()"
            class="accent-[#BFE268]"
          />
          <span>Auto-Save</span>
        </label>

        <button
          type="button"
          @click="saveDraft"
          class="px-3 py-1.5 rounded-xl text-xs border border-white/15 text-[#CFE0FF] hover:border-[#BFE268]"
        >
          Save Draft
        </button>

        <button
          v-if="store.savedDrafts.length"
          type="button"
          @click="showDrafts = !showDrafts"
          class="px-3 py-1.5 rounded-xl text-xs border border-white/15 text-[#93B8FF]"
        >
          Drafts ({{ store.savedDrafts.length }})
        </button>
      </div>
    </div>

    <!-- Local Drafts List -->
    <div v-if="showDrafts && store.savedDrafts.length" class="p-4 rounded-2xl bg-[#080C18] border border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-3">
      <div v-for="d in store.savedDrafts" :key="d.id" class="p-3 rounded-xl bg-[#030407] border border-white/10 space-y-2">
        <div class="text-xs font-semibold text-white truncate">{{ d.title }}</div>
        <div class="text-[11px] text-[#93A0C0] line-clamp-2">{{ d.requestText }}</div>
        <div class="flex justify-between text-xs pt-1">
          <button type="button" @click="store.loadLocalDraft(d); showDrafts = false" class="text-[#BFE268]">Restore</button>
          <button type="button" @click="store.deleteLocalDraft(d.id)" class="text-[#FF8FA3]">Delete</button>
        </div>
      </div>
    </div>

    <!-- Multimodal Dropzones (Screenshots / Documents / Audio) -->
    <div
      v-if="activeInputMode === 'images'"
      @dragover.prevent="dragging = true"
      @dragleave="dragging = false"
      @drop.prevent="handleImageDrop"
      class="rounded-2xl border-2 border-dashed p-6 text-center space-y-4 transition-colors"
      :class="dragging ? 'border-[#BFE268] bg-[#BFE268]/10' : 'border-[#1558C9]/50 bg-[#080C18]'"
    >
      <ImagePlus class="w-8 h-8 text-[#BFE268] mx-auto" />
      <div>
        <div class="text-sm font-semibold text-white">Drop WhatsApp, Email, Discord, or Slack Screenshots</div>
        <p class="text-xs text-[#93A0C0] mt-1">
          Supports multiple PNG, JPG, WEBP images (max 4 MB each). Text is extracted via OCR so you can review and edit before analysis.
        </p>
      </div>
      <input
        type="file"
        multiple
        accept=".png,.jpg,.jpeg,.webp,image/*"
        @change="handleImageSelect"
        class="mx-auto block text-xs text-[#93A0C0] file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-[#BFE268] file:text-[#030407] file:font-bold file:cursor-pointer"
      />

      <!-- Image Previews -->
      <div v-if="uploadedImages.length" class="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-left">
        <div v-for="(img, idx) in uploadedImages" :key="idx" class="p-2 rounded-xl bg-[#030407] border border-white/10 space-y-1">
          <img :src="img.previewUrl" :alt="img.name" class="w-full h-24 object-cover rounded-lg" />
          <div class="text-[10px] text-white truncate">{{ img.name }}</div>
          <div class="text-[10px]" :class="img.status === 'Done' ? 'text-[#BFE268]' : 'text-[#93B8FF]'">{{ img.status }}</div>
        </div>
      </div>
    </div>

    <div v-if="activeInputMode === 'document'" class="rounded-2xl border border-[#1558C9]/45 bg-[#080C18] p-6 space-y-3">
      <div class="flex items-center gap-3">
        <FileUp class="w-6 h-6 text-[#BFE268]" />
        <div>
          <div class="text-sm font-semibold text-white">Upload PDF, Scanned PDF, DOCX, TXT, MD, or EML Email Export</div>
          <p class="text-xs text-[#93A0C0]">Max 3 MB. Scanned PDFs automatically fall back to OCR text extraction.</p>
        </div>
      </div>
      <input
        type="file"
        accept=".pdf,.docx,.txt,.md,.csv,.json,.eml"
        @change="handleDocUpload"
        class="block text-xs text-[#93A0C0] file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-[#BFE268] file:text-[#030407] file:font-bold file:cursor-pointer"
      />
    </div>

    <div v-if="activeInputMode === 'audio'" class="rounded-2xl border border-[#1558C9]/45 bg-[#080C18] p-6 space-y-3">
      <div class="flex items-center gap-3">
        <Mic class="w-6 h-6 text-[#BFE268]" />
        <div>
          <div class="text-sm font-semibold text-white">Upload Voice Message or Audio Recording</div>
          <p class="text-xs text-[#93A0C0]">Supports MP3, WAV, WEBM, M4A, OGG (max 3 MB). Requires server speech-to-text API key; review transcript before analyzing.</p>
        </div>
      </div>
      <input
        type="file"
        accept=".mp3,.wav,.webm,.m4a,.ogg,audio/*"
        @change="handleAudioUpload"
        class="block text-xs text-[#93A0C0] file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-[#BFE268] file:text-[#030407] file:font-bold file:cursor-pointer"
      />
    </div>

    <div v-if="extractionStatus" class="p-3 rounded-xl bg-[#1558C9]/15 border border-[#1558C9]/45 text-xs text-[#DCE7FF]">
      {{ extractionStatus }}
    </div>
    <div v-if="extractionError" role="alert" class="p-3 rounded-xl bg-[#FF4D6D]/15 border border-[#FF4D6D]/45 text-xs text-[#FFB3C0]">
      {{ extractionError }}
    </div>

    </template>

    <!-- Main Unified Review + Side-by-Side Source Evidence Grid -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      <div v-if="!compact" :class="store.hasAnalysis ? 'lg:col-span-5' : 'lg:col-span-12'">
        <form @submit.prevent="handleSubmit" class="h-full rounded-2xl bg-[#080C18] border border-white/10 p-6 space-y-4">
          <div class="sr-only" aria-hidden="true">
            <label for="br-website-field">Leave blank</label>
            <input id="br-website-field" v-model="store.honeypot" type="text" tabindex="-1" autocomplete="off" />
          </div>

          <div>
            <label for="project-context" class="block text-xs font-medium text-[#93A0C0] mb-1.5">
              Client / Project Name (Optional)
            </label>
            <input
              id="project-context"
              v-model="store.projectContext"
              type="text"
              maxlength="120"
              placeholder="e.g., Acme Corp — Web Redesign"
              class="w-full rounded-xl bg-[#030407] border border-white/15 px-4 py-2.5 text-sm text-white placeholder-[#5B6B92] focus:outline-none focus:border-[#BFE268]"
            />
          </div>

          <div>
            <div class="flex items-center justify-between mb-1.5">
              <label for="client-request-input" class="text-xs font-medium text-[#93A0C0]">
                Client Message / Extracted Text (Review &amp; Edit Before Analyzing)
              </label>
              <span class="text-[11px] font-mono-code text-[#93A0C0]">
                {{ store.requestText.length }}/12,000
              </span>
            </div>
            <textarea
              id="client-request-input"
              v-model="store.requestText"
              rows="6"
              placeholder="Paste the client message here, or extract text from screenshots, PDF/DOCX, or voice recordings above..."
              class="w-full rounded-xl bg-[#030407] border border-white/15 px-4 py-3 text-sm text-white leading-relaxed placeholder-[#5B6B92] focus:outline-none focus:border-[#BFE268] resize-y"
            ></textarea>
          </div>

          <div class="flex items-center gap-2 text-[11px] text-[#93A0C0]">
            <ShieldCheck class="w-4 h-4 text-[#BFE268] shrink-0" />
            <span>Zero server storage • Evidence Quote Guard verifies every quote verbatim</span>
          </div>

          <div v-if="store.errorMessage" role="alert" class="p-3 rounded-xl bg-[#FF4D6D]/15 border border-[#FF4D6D]/50 text-xs text-[#FF8FA3]">
            {{ store.errorMessage }}
          </div>

          <div v-if="draftSavedToast" class="text-xs text-[#BFE268]">{{ draftSavedToast }}</div>

          <div class="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              :disabled="store.isLoading"
              class="lime-btn inline-flex flex-1 sm:flex-none items-center justify-center gap-2 px-7 py-3 rounded-full text-xs font-bold uppercase tracking-wider disabled:opacity-60"
            >
              <Sparkles class="w-4 h-4" />
              {{ store.isLoading ? 'Analyzing...' : store.hasAnalysis ? 'Re-analyze' : 'Analyze request' }}
            </button>

            <button
              v-if="store.hasAnalysis"
              type="button"
              @click="createProjectNow"
              class="px-4 py-2.5 rounded-full text-xs font-medium border border-[#1558C9]/60 bg-[#1558C9]/15 text-[#CFE0FF] hover:border-[#4B8BFF] transition-colors"
              title="Turn the confirmed deliverables into a project with tasks"
            >
              Create project &amp; tasks
            </button>

            <button
              v-if="store.hasAnalysis"
              type="button"
              @click="editing = false"
              class="ml-auto px-3 py-2 rounded-full text-xs text-[#B8C7E8] hover:text-white"
            >
              Cancel
            </button>
            <button
              type="button"
              @click="clearInput"
              class="px-3 py-2 rounded-full text-xs text-[#93A0C0] hover:text-white"
              :class="{ 'ml-auto': !store.hasAnalysis }"
            >
              Clear
            </button>
          </div>
        </form>
      </div>

      <!-- Side-by-Side Source Highlighter -->
      <div v-if="store.hasAnalysis" :class="compact ? 'lg:col-span-12' : 'lg:col-span-7'">
        <SourceHighlighter class="h-full" />
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { FileText, FileUp, ImagePlus, Mic, ShieldCheck, Sparkles } from 'lucide-vue-next';
import { PRESET_REQUESTS, useBriefStore } from '@/stores/briefStore';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import SourceHighlighter from './SourceHighlighter.vue';

const store = useBriefStore();
const ws = useWorkspaceStore();
const presets = PRESET_REQUESTS;

// Once results exist the request collapses to a slim bar; "Edit request" reopens the full form.
const editing = ref(false);
const compact = computed(() => store.hasAnalysis && !editing.value);
watch(() => store.analysis, () => { editing.value = false; });

const activeInputMode = ref('text');
const inputModes = [
  { id: 'text', label: 'Text', icon: FileText },
  { id: 'images', label: 'Images / OCR', icon: ImagePlus },
  { id: 'document', label: 'PDF / DOCX', icon: FileUp },
  { id: 'audio', label: 'Voice', icon: Mic }
];

const showDrafts = ref(false);
const draftSavedToast = ref('');
const dragging = ref(false);
const uploadedImages = ref([]);
const extractionStatus = ref('');
const extractionError = ref('');

let autoSaveTimer = null;

watch(
  () => [store.requestText, store.projectContext, store.autoSaveEnabled],
  () => {
    if (!store.autoSaveEnabled) return;
    if (autoSaveTimer) clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(() => {
      store.autoSaveActiveDraft();
    }, 600);
  }
);

onBeforeUnmount(() => {
  if (autoSaveTimer) clearTimeout(autoSaveTimer);
});

function selectPreset(preset) {
  store.loadPreset(preset);
}

function clearInput() {
  store.requestText = '';
  store.projectContext = '';
  store.errorMessage = '';
  uploadedImages.value = [];
  extractionStatus.value = '';
  extractionError.value = '';
}

function saveDraft() {
  store.saveLocalDraft();
  draftSavedToast.value = 'Draft saved locally in your browser.';
  setTimeout(() => { draftSavedToast.value = ''; }, 2200);
}

function toBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      resolve(res.includes(',') ? res.split(',')[1] : res);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function runBrowserOcrOnDataUrl(dataUrl) {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng');
  try {
    const { data } = await worker.recognize(dataUrl);
    return (data?.text || '').trim();
  } finally {
    await worker.terminate();
  }
}

async function processImageFiles(files) {
  extractionError.value = '';
  extractionStatus.value = 'Extracting text from screenshot(s)...';
  const combinedTexts = [];

  for (const file of files) {
    if (!file.type.startsWith('image/')) {
      extractionError.value = `Unsupported image file: ${file.name}`;
      continue;
    }
    const previewUrl = URL.createObjectURL(file);
    const entry = { name: file.name, previewUrl, status: 'Reading...' };
    uploadedImages.value.push(entry);

    try {
      const base64Content = await toBase64(file);
      const serverRes = await fetch('/api/multimodal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'image', mimeType: file.type, base64Content })
      });
      const serverData = await serverRes.json();

      let extracted = '';
      if (serverRes.ok && serverData.usedServerVision && serverData.text) {
        extracted = serverData.text;
      } else {
        extracted = await runBrowserOcrOnDataUrl(previewUrl);
      }

      if (extracted) {
        combinedTexts.push(`[Screenshot: ${file.name}]\n${extracted}`);
        entry.status = 'Done';
      } else {
        entry.status = 'No text found';
      }
    } catch (e) {
      entry.status = 'Error';
      extractionError.value = `OCR failed for ${file.name}: ${e.message}`;
    }
  }

  if (combinedTexts.length) {
    store.requestText = combinedTexts.join('\n\n').slice(0, 12000);
    extractionStatus.value = `Extracted text from ${combinedTexts.length} screenshot(s). Review and edit below before analyzing.`;
  } else {
    extractionStatus.value = '';
    if (!extractionError.value) {
      extractionError.value = 'No readable text could be extracted from the image(s).';
    }
  }
}

function handleImageDrop(e) {
  dragging.value = false;
  const files = Array.from(e.dataTransfer?.files || []);
  if (files.length) processImageFiles(files);
}

function handleImageSelect(e) {
  const files = Array.from(e.target.files || []);
  if (files.length) processImageFiles(files);
}

async function runScannedPdfOcr(file) {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
  const buf = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: buf }).promise;
  const maxPages = Math.min(pdf.numPages, 4);
  const pageTexts = [];

  for (let p = 1; p <= maxPages; p++) {
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale: 1.5 });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d');
    await page.render({ canvasContext: ctx, viewport }).promise;
    const text = await runBrowserOcrOnDataUrl(canvas.toDataURL('image/png'));
    if (text) pageTexts.push(text);
  }
  return pageTexts.join('\n\n');
}

async function handleDocUpload(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  extractionError.value = '';
  extractionStatus.value = `Extracting text from ${file.name}...`;

  try {
    const base64Content = await toBase64(file);
    const res = await fetch('/api/multimodal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'document',
        filename: file.name,
        mimeType: file.type,
        base64Content
      })
    });
    const data = await res.json();
    if (!res.ok) {
      extractionError.value = data.error || 'Document extraction failed.';
      extractionStatus.value = '';
      return;
    }

    let finalText = data.text || '';
    if (data.needsOcrFallback) {
      extractionStatus.value = `Scanned PDF detected in ${file.name} — running OCR...`;
      finalText = await runScannedPdfOcr(file);
    }

    if (!finalText.trim()) {
      extractionError.value = `No readable text found in ${file.name}.`;
      extractionStatus.value = '';
      return;
    }

    store.requestText = finalText.slice(0, 12000);
    if (!store.projectContext) store.projectContext = file.name.replace(/\.[^.]+$/, '');
    extractionStatus.value = `Extracted ${finalText.length} characters from ${file.name}. Review below and click Analyze Request.`;
  } catch (err) {
    extractionError.value = `Could not read ${file.name}: ${err.message}`;
    extractionStatus.value = '';
  }
}

async function handleAudioUpload(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  extractionError.value = '';
  extractionStatus.value = `Transcribing voice message ${file.name}...`;

  try {
    const base64Content = await toBase64(file);
    const res = await fetch('/api/multimodal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'audio',
        filename: file.name,
        mimeType: file.type,
        base64Content
      })
    });
    const data = await res.json();
    if (!res.ok) {
      extractionError.value = data.error || 'Audio transcription failed. Please retry or edit text manually.';
      extractionStatus.value = '';
      return;
    }
    store.requestText = data.text.slice(0, 12000);
    extractionStatus.value = `Transcribed via ${data.model}. Review transcript below before analyzing.`;
  } catch {
    extractionError.value = 'Audio transcription request failed. Please retry.';
    extractionStatus.value = '';
  }
}

async function handleSubmit() {
  const ok = await store.runAnalysis();
  if (ok && store.analysis) {
    ws.logActivity(`Analyzed client request (${store.analysis.readiness.score}/100)`, 'BriefReady');
  }
}

async function createProjectNow() {
  if (!store.analysis) return;
  await ws.createProjectFromBriefReady({
    analysis: store.analysis,
    requestText: store.requestText,
    clientName: store.projectContext || 'Client'
  });
  ws.setModule('projects');
}
</script>
