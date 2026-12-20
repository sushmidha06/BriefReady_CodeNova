<template>
  <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
    <!-- Left: Editable Project Brief + "To be confirmed." structured fields -->
    <div class="lg:col-span-6 glass-panel rounded-2xl p-6 space-y-5">
      <div class="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <span class="text-[10px] font-mono-code uppercase tracking-[0.2em] text-[#D4FF24]">
            Confirmed Details Only • Unresolved = "To be confirmed."
          </span>
          <h3 class="text-lg font-grotesk font-semibold text-white">Draft Project Brief</h3>
        </div>
        <FileEdit class="w-5 h-5 text-[#4B8BFF]" />
      </div>

      <div>
        <label class="block text-xs uppercase tracking-wider text-[#93A0C0] mb-1.5">
          Project Title
        </label>
        <input
          v-model="store.analysis.brief.projectTitle"
          type="text"
          class="w-full rounded-xl bg-[#030407] border border-[#1558C9]/40 px-4 py-2.5 text-sm font-medium text-white focus:outline-none focus:border-[#D4FF24]"
        />
      </div>

      <div>
        <label class="block text-xs uppercase tracking-wider text-[#93A0C0] mb-1.5">
          Executive Summary (Editable)
        </label>
        <textarea
          v-model="store.analysis.brief.summary"
          rows="3"
          class="w-full rounded-xl bg-[#030407] border border-[#1558C9]/40 px-4 py-3 text-sm text-[#DCE7FF] leading-relaxed focus:outline-none focus:border-[#D4FF24]"
        ></textarea>
      </div>

      <!-- Structured Brief Fields -->
      <div v-if="store.analysis.brief.structuredFields?.length" class="space-y-2">
        <div class="text-xs uppercase tracking-wider text-[#93A0C0]">
          Structured Brief Fields
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div
            v-for="field in store.analysis.brief.structuredFields"
            :key="field.key"
            class="p-3 rounded-xl bg-[#030407] border"
            :class="field.confirmed ? 'border-[#D4FF24]/40' : 'border-white/10'"
          >
            <div class="text-[10px] font-mono-code uppercase text-[#93A0C0]">{{ field.label }}</div>
            <div
              class="text-xs font-medium mt-0.5"
              :class="field.confirmed ? 'text-[#ECFF9B]' : 'text-[#FF8FA3] italic'"
            >
              {{ field.value }}
            </div>
          </div>
        </div>
      </div>

      <div>
        <div class="text-xs uppercase tracking-wider text-[#93A0C0] mb-2">
          Scope Boundaries &amp; Assumptions Guard
        </div>
        <ul class="space-y-2">
          <li
            v-for="(guard, idx) in store.analysis.brief.assumptionsGuard"
            :key="idx"
            class="flex items-start gap-2 text-xs text-[#B8C7E8] bg-[#030407]/80 border border-white/10 rounded-xl p-3"
          >
            <ShieldAlert class="w-4 h-4 text-[#D4FF24] shrink-0 mt-0.5" />
            <span>{{ guard }}</span>
          </li>
        </ul>
      </div>
    </div>

    <!-- Right: Editable Deliverables Checklist -->
    <div class="lg:col-span-6 glass-panel rounded-2xl p-6 space-y-5">
      <div class="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <span class="text-[10px] font-mono-code uppercase tracking-[0.2em] text-[#4B8BFF]">
            Interactive Scope Checklist
          </span>
          <h3 class="text-lg font-grotesk font-semibold text-white">Deliverables Checklist</h3>
        </div>
        <span class="text-xs font-mono-code text-[#D4FF24]">
          {{ completedCount }}/{{ store.analysis.brief.deliverables.length }} Checked
        </span>
      </div>

      <div class="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
        <div
          v-for="del in store.analysis.brief.deliverables"
          :key="del.id"
          class="p-3.5 rounded-xl bg-[#030407] border transition-colors flex items-start gap-3"
          :class="del.done ? 'border-[#D4FF24]/50' : 'border-white/10 hover:border-[#1558C9]/60'"
        >
          <input
            type="checkbox"
            :checked="del.done"
            @change="store.toggleDeliverable(del.id)"
            class="mt-1 w-4 h-4 accent-[#D4FF24] rounded cursor-pointer"
          />
          <div class="flex-1 min-w-0 space-y-1">
            <input
              v-model="del.title"
              type="text"
              class="w-full bg-transparent text-sm font-medium focus:outline-none"
              :class="del.done ? 'line-through text-[#93A0C0]' : 'text-white'"
            />
            <div v-if="del.quote" class="text-[11px] font-mono-code text-[#93B8FF]">
              Source: "{{ del.quote }}"
            </div>
          </div>
          <button
            type="button"
            @click="store.removeDeliverable(del.id)"
            class="p-1 text-[#93A0C0] hover:text-[#FF6B86]"
            title="Remove deliverable"
          >
            <Trash2 class="w-4 h-4" />
          </button>
        </div>
      </div>

      <!-- Add custom deliverable -->
      <form @submit.prevent="handleAdd" class="flex gap-2 pt-2 border-t border-white/10">
        <input
          v-model="newDeliverable"
          type="text"
          placeholder="Add deliverable item (e.g., Terms & Privacy page)..."
          class="flex-1 rounded-xl bg-[#030407] border border-[#1558C9]/40 px-3.5 py-2 text-xs text-white placeholder-[#5B6B92] focus:outline-none focus:border-[#D4FF24]"
        />
        <button
          type="submit"
          class="lime-btn px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5"
        >
          <Plus class="w-3.5 h-3.5" /> Add
        </button>
      </form>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import { FileEdit, Plus, ShieldAlert, Trash2 } from 'lucide-vue-next';
import { useBriefStore } from '@/stores/briefStore';

const store = useBriefStore();
const newDeliverable = ref('');

const completedCount = computed(
  () => store.analysis.brief.deliverables.filter((d) => d.done).length
);

function handleAdd() {
  if (!newDeliverable.value.trim()) return;
  store.addDeliverable(newDeliverable.value);
  newDeliverable.value = '';
}
</script>
