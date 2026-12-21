<template>
  <div class="space-y-6">
    <!-- Interactive 3D Requirement-to-Deliverable Constellation -->
    <div>
      <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <span class="text-[10px] font-mono-code uppercase tracking-[0.22em] text-[#BFE268]">
            3D Spatial Traceability Constellation
          </span>
          <h3 class="text-lg font-grotesk font-semibold text-white">
            Confirmed Requirement → Implementation Task → Acceptance Check
          </h3>
        </div>
      </div>
      <Traceability3D :deliverables="store.analysis.brief.deliverables" />
    </div>

    <!-- Structured Editable Traceability Table -->
    <div class="glass-panel rounded-2xl p-6 overflow-x-auto">
      <table class="w-full text-left border-collapse">
        <thead>
          <tr class="border-b border-white/10 text-[10px] font-mono-code uppercase tracking-wider text-[#93A0C0]">
            <th class="pb-3 pr-4">Deliverable / Requirement</th>
            <th class="pb-3 pr-4">Source Quote</th>
            <th class="pb-3 pr-4">Implementation Task</th>
            <th class="pb-3">Acceptance Check</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-white/10 text-xs">
          <tr
            v-for="del in store.analysis.brief.deliverables"
            :key="del.id"
            class="hover:bg-white/[0.02]"
          >
            <td class="py-3.5 pr-4 font-semibold text-white align-top">
              {{ del.title }}
            </td>
            <td class="py-3.5 pr-4 font-mono-code text-[#93B8FF] align-top">
              {{ del.quote ? `"${del.quote}"` : 'User-added / Clarified' }}
            </td>
            <td class="py-3.5 pr-4 align-top">
              <input
                v-model="del.task"
                type="text"
                class="w-full bg-[#030407] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-[#DCE7FF] focus:outline-none focus:border-[#BFE268]"
              />
            </td>
            <td class="py-3.5 align-top">
              <input
                v-model="del.acceptanceCheck"
                type="text"
                class="w-full bg-[#030407] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-[#DFEEB3] focus:outline-none focus:border-[#BFE268]"
              />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { defineAsyncComponent } from 'vue';
import { useBriefStore } from '@/stores/briefStore';
const Traceability3D = defineAsyncComponent(() => import('./Traceability3D.vue'));

const store = useBriefStore();
</script>
