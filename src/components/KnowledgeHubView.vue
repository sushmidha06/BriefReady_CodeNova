<template>
  <section class="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
    <div>
      <div class="text-[11px] font-mono-code uppercase tracking-[0.22em] text-[#BFE268]">
        AI Document &amp; Knowledge Management Agent
      </div>
      <h2 class="text-2xl sm:text-3xl font-grotesk font-bold text-white mt-1">
        Document Summaries &amp; RAG Search
      </h2>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <!-- Upload Documents -->
      <div class="lg:col-span-5 glass-panel rounded-2xl p-6 space-y-4">
        <div class="text-xs font-mono-code uppercase text-[#93B8FF]">
          Upload Project Document (PDF, DOCX, TXT, MD, CSV, JSON)
        </div>
        <input
          type="file"
          accept=".pdf,.docx,.txt,.md,.csv,.json"
          @change="handleFileUpload"
          class="block w-full text-xs text-[#93A0C0] file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-[#BFE268] file:text-[#030407] file:font-bold file:cursor-pointer"
        />

        <div v-if="uploadStatus" class="text-xs text-[#BFE268]">{{ uploadStatus }}</div>
        <div v-if="uploadError" class="text-xs text-[#FF8FA3]">{{ uploadError }}</div>

        <div class="space-y-2.5 pt-2">
          <div class="text-xs font-mono-code uppercase text-[#93A0C0]">
            Indexed Documents ({{ ws.documents.length }}) • {{ ws.ragChunks.length }} RAG Chunks
          </div>
          <div
            v-for="doc in ws.documents"
            :key="doc.id"
            class="p-3.5 rounded-xl bg-[#030407] border border-white/15 space-y-1.5"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-semibold text-white truncate">{{ doc.title }}</span>
              <button
                type="button"
                @click="ws.removeDocument(doc.id)"
                class="text-[11px] text-[#93A0C0] hover:text-[#FF8FA3]"
              >
                Remove
              </button>
            </div>
            <p class="text-[11px] text-[#93A0C0]">{{ doc.summary }}</p>
            <div class="text-[10px] font-mono-code text-[#93B8FF]">
              {{ doc.wordCount }} words • {{ doc.chunkCount }} chunks
            </div>
          </div>
        </div>
      </div>

      <!-- RAG Semantic Search -->
      <div class="lg:col-span-7 glass-panel rounded-2xl p-6 space-y-4">
        <div class="text-xs font-mono-code uppercase text-[#BFE268]">
          Search Across Uploaded Documents, Briefs &amp; Meeting Notes
        </div>
        <form @submit.prevent="runRagSearch" class="flex gap-2">
          <input
            v-model="ragQuery"
            type="text"
            placeholder="Ask a question (e.g., What payment gateway or deadline was agreed?)"
            class="flex-1 rounded-full bg-[#030407] border border-[#1558C9]/50 px-4 py-2.5 text-xs text-white focus:outline-none focus:border-[#BFE268]"
          />
          <button
            type="submit"
            :disabled="searching"
            class="lime-btn px-6 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider"
          >
            {{ searching ? 'Searching...' : 'RAG Search' }}
          </button>
        </form>

        <div v-if="ragResult" class="space-y-3">
          <div class="p-4 rounded-xl bg-[#030407] border border-[#BFE268]/40 text-xs text-[#DCE7FF] whitespace-pre-wrap leading-relaxed">
            {{ ragResult.answer }}
          </div>

          <div
            v-for="hit in ragResult.results"
            :key="hit.id"
            class="p-3.5 rounded-xl bg-[#030407] border border-white/10 space-y-1"
          >
            <div class="flex items-center justify-between text-[10px] font-mono-code text-[#93B8FF]">
              <span>Source: {{ hit.title }} ({{ hit.sourceType }})</span>
              <span class="text-[#BFE268]">Score: {{ hit.score }}</span>
            </div>
            <p class="text-xs text-[#DCE7FF]">{{ hit.text }}</p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref } from 'vue';
import { useWorkspaceStore } from '@/stores/workspaceStore';

const ws = useWorkspaceStore();

const uploadStatus = ref('');
const uploadError = ref('');
const ragQuery = ref('');
const ragResult = ref(null);
const searching = ref(false);

async function handleFileUpload(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  uploadError.value = '';
  uploadStatus.value = `Parsing & indexing ${file.name}...`;

  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const arrayBuf = reader.result;
      const bytes = new Uint8Array(arrayBuf);
      let binary = '';
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const base64Content = btoa(binary);

      const res = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'upload',
          filename: file.name,
          mimeType: file.type,
          base64Content,
          projectId: ws.selectedProject?.id || null
        })
      });
      const data = await res.json();
      if (!res.ok) {
        uploadError.value = data.error || 'Upload failed';
        uploadStatus.value = '';
        return;
      }
      ws.addUploadedDocument(data);
      uploadStatus.value = `Indexed "${file.name}" (${data.chunks.length} RAG chunks).`;
    } catch {
      uploadError.value = 'Could not upload and parse file.';
      uploadStatus.value = '';
    }
  };
  reader.readAsArrayBuffer(file);
}

async function runRagSearch() {
  if (!ragQuery.value.trim()) return;
  searching.value = true;
  try {
    const res = await fetch('/api/documents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'search',
        chunks: ws.ragChunks,
        query: ragQuery.value,
        projectId: null,
        topK: 5
      })
    });
    if (res.ok) ragResult.value = await res.json();
  } finally {
    searching.value = false;
  }
}
</script>
