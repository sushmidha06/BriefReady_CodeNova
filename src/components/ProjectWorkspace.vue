<template>
  <section class="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
    <!-- Top Header & Create Project from BriefReady -->
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <div class="text-[11px] font-mono-code uppercase tracking-[0.22em] text-[#BFE268]">
          AI Project &amp; Task Management Agent
        </div>
        <h2 class="text-2xl sm:text-3xl font-grotesk font-bold text-white mt-1">
          Projects, Tasks, Timeline &amp; Invoicing
        </h2>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <button
          v-if="briefStore.hasAnalysis"
          type="button"
          @click="createFromCurrentBrief"
          class="lime-btn px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2"
        >
          <Plus class="w-4 h-4" />
          Create Project from BriefReady
        </button>

        <button
          type="button"
          @click="showNewTask = !showNewTask"
          class="px-4 py-2.5 rounded-full text-xs font-medium border border-[#1558C9]/60 bg-[#1558C9]/15 text-white hover:border-[#BFE268]"
        >
          + Add Task
        </button>
      </div>
    </div>

    <!-- Empty State -->
    <div v-if="!ws.selectedProject && ws.tasks.length === 0" class="glass-panel rounded-2xl p-8 text-center space-y-3">
      <div class="text-base font-grotesk font-semibold text-white">No Active Projects Yet</div>
      <p class="text-xs text-[#93A0C0] max-w-md mx-auto">
        Analyse a client request in BriefReady and click <strong>Create Project from BriefReady</strong>,
        or add a task manually to start tracking execution.
      </p>
      <button
        type="button"
        @click="ws.setModule('clarify')"
        class="lime-btn px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wider"
      >
        Go to BriefReady Clarifier
      </button>
    </div>

    <!-- Active Project Health, Progress & Next Actions -->
    <div v-if="ws.selectedProject && health" class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-8 glass-panel rounded-2xl p-6 space-y-5">
        <div class="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <span class="text-[10px] font-mono-code uppercase tracking-wider text-[#93B8FF]">
              Client: {{ ws.selectedProject.client }} • Readiness: {{ ws.selectedProject.readinessScore }}/100
            </span>
            <h3 class="text-xl font-grotesk font-bold text-white mt-0.5">
              {{ ws.selectedProject.name }}
            </h3>
          </div>
          <div class="text-right">
            <div class="text-2xl font-grotesk font-bold text-[#BFE268]">{{ health.completionPct }}%</div>
            <div class="text-[11px] text-[#93A0C0]">
              {{ health.completedCount }}/{{ health.totalTasks }} Tasks Done
            </div>
          </div>
        </div>

        <!-- Progress Bar -->
        <div class="h-2 rounded-full bg-white/10 overflow-hidden">
          <div
            class="h-full bg-gradient-to-r from-[#1558C9] to-[#BFE268] transition-all duration-300"
            :style="{ width: `${health.completionPct}%` }"
          ></div>
        </div>

        <!-- Alerts: Delayed & Blocked -->
        <div v-if="health.delayedTasks.length || health.blockedTasks.length || health.dependencyBlockedTasks.length" class="space-y-2">
          <div
            v-for="dt in health.delayedTasks"
            :key="`delay-${dt.id}`"
            class="p-2.5 rounded-xl bg-[#FF4D6D]/15 border border-[#FF4D6D]/40 text-xs text-[#FFB3C0]"
          >
            Delayed: <strong>{{ dt.title }}</strong> (Due {{ dt.dueDate }})
          </div>
          <div
            v-for="bt in health.blockedTasks"
            :key="`blk-${bt.id}`"
            class="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-xs text-amber-200"
          >
            Blocked: <strong>{{ bt.title }}</strong>
          </div>
          <div
            v-for="dbt in health.dependencyBlockedTasks"
            :key="`depblk-${dbt.id}`"
            class="p-2.5 rounded-xl bg-[#1558C9]/20 border border-[#1558C9]/45 text-xs text-[#B8D0FF]"
          >
            Waiting on upstream dependency: <strong>{{ dbt.title }}</strong>
          </div>
        </div>

        <!-- Suggested Next Actions -->
        <div class="space-y-2">
          <div class="text-[11px] font-mono-code uppercase tracking-wider text-[#BFE268]">
            AI Suggested Next Actions
          </div>
          <ul class="space-y-1.5 text-xs text-[#DCE7FF]">
            <li v-for="(act, idx) in health.nextActions" :key="idx" class="flex items-start gap-2">
              <span class="text-[#BFE268]">→</span>
              <span>{{ act }}</span>
            </li>
          </ul>
        </div>
      </div>

      <!-- Progress Report & Invoicing Panel -->
      <div class="lg:col-span-4 glass-panel-lime rounded-2xl p-6 space-y-4">
        <div class="flex items-center justify-between border-b border-white/10 pb-3">
          <span class="text-xs font-grotesk font-bold text-white uppercase tracking-wider">
            Reports &amp; Invoicing
          </span>
          <button
            type="button"
            @click="copyProgressReport"
            class="text-xs text-[#BFE268] hover:underline"
          >
            {{ copiedReport ? 'Copied!' : 'Copy Report' }}
          </button>
        </div>

        <pre class="max-h-40 overflow-y-auto text-[11px] font-mono-code text-[#DCE7FF] bg-[#030407] p-3 rounded-xl border border-white/10 whitespace-pre-wrap">{{ health.progressReport }}</pre>

        <div class="pt-2 border-t border-white/10 space-y-2.5">
          <div class="flex items-center justify-between text-xs">
            <span class="text-[#93A0C0]">Project Budget</span>
            <span class="font-mono-code text-white">${{ ws.selectedProject.budget }}</span>
          </div>
          <button
            type="button"
            @click="generateInvoice"
            class="w-full py-2.5 rounded-full text-xs font-bold uppercase tracking-wider bg-[#1558C9] text-white hover:bg-[#236ce6]"
          >
            Generate Milestone Invoice
          </button>
          <button
            type="button"
            @click="ws.setModule('clarify'); briefStore.activeTab = 'scopeChange'"
            class="w-full py-2 rounded-full text-xs border border-white/15 text-[#DCE7FF] hover:border-[#BFE268]"
          >
            Check Scope Changes in BriefReady
          </button>
        </div>
      </div>
    </div>

    <!-- Add Task Inline Form -->
    <form v-if="showNewTask" @submit.prevent="submitNewTask" class="glass-panel rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-12 gap-3">
      <input
        v-model="taskForm.title"
        type="text"
        placeholder="Task title..."
        class="sm:col-span-4 rounded-xl bg-[#030407] border border-[#1558C9]/45 px-3.5 py-2 text-xs text-white"
      />
      <input
        v-model="taskForm.assignee"
        type="text"
        placeholder="Assignee (e.g., Sushmidha)"
        class="sm:col-span-2 rounded-xl bg-[#030407] border border-[#1558C9]/45 px-3.5 py-2 text-xs text-white"
      />
      <select
        v-model="taskForm.priority"
        class="sm:col-span-2 rounded-xl bg-[#030407] border border-[#1558C9]/45 px-3 py-2 text-xs text-white"
      >
        <option value="high">High Priority</option>
        <option value="medium">Medium Priority</option>
        <option value="low">Low Priority</option>
      </select>
      <input
        v-model="taskForm.dueDate"
        type="date"
        class="sm:col-span-2 rounded-xl bg-[#030407] border border-[#1558C9]/45 px-3 py-2 text-xs text-white"
      />
      <button type="submit" class="sm:col-span-2 lime-btn rounded-xl text-xs font-bold uppercase">
        Save Task
      </button>
    </form>

    <!-- Tasks Kanban / List & Timeline View -->
    <div v-if="displayedTasks.length" class="space-y-6">
      <!-- Project Timeline (Visual Gantt Strip) -->
      <div class="glass-panel rounded-2xl p-5 space-y-3">
        <div class="text-xs font-mono-code uppercase tracking-wider text-[#93B8FF]">
          Project Timeline &amp; Task Dependencies
        </div>
        <div class="space-y-2">
          <div
            v-for="t in displayedTasks"
            :key="`tl-${t.id}`"
            class="grid grid-cols-12 items-center gap-3 text-xs"
          >
            <div class="col-span-4 truncate text-white font-medium">{{ t.title }}</div>
            <div class="col-span-2 text-[11px] font-mono-code text-[#93A0C0]">
              {{ t.startDate }} → {{ t.dueDate }}
            </div>
            <div class="col-span-6 h-3 rounded-full bg-[#030407] border border-white/10 overflow-hidden flex items-center px-0.5">
              <div
                class="h-2 rounded-full transition-all"
                :class="
                  t.status === 'Completed'
                    ? 'bg-[#BFE268] w-full'
                    : t.status === 'Blocked'
                      ? 'bg-[#FF4D6D] w-1/2'
                      : t.status === 'In Progress'
                        ? 'bg-[#1558C9] w-2/3'
                        : 'bg-white/25 w-1/4'
                "
              ></div>
            </div>
          </div>
        </div>
      </div>

      <!-- 4-Column Task Board (To Do, In Progress, Blocked, Completed) -->
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <div
          v-for="col in TASK_STATUSES"
          :key="col"
          class="glass-panel rounded-2xl p-4 space-y-3"
        >
          <div class="flex items-center justify-between border-b border-white/10 pb-2">
            <span class="text-xs font-grotesk font-bold uppercase tracking-wider text-white">{{ col }}</span>
            <span class="text-xs font-mono-code text-[#BFE268]">
              {{ displayedTasks.filter((t) => t.status === col).length }}
            </span>
          </div>

          <div
            v-for="task in displayedTasks.filter((t) => t.status === col)"
            :key="task.id"
            class="p-3.5 rounded-xl bg-[#030407] border border-white/15 space-y-2.5"
          >
            <div class="flex items-start justify-between gap-2">
              <span class="text-xs font-semibold text-white">{{ task.title }}</span>
              <button
                type="button"
                @click="ws.deleteTask(task.id)"
                class="text-[11px] text-[#93A0C0] hover:text-[#FF8FA3]"
                title="Delete task"
              >
                ×
              </button>
            </div>

            <div v-if="task.evidenceQuote" class="text-[10px] font-mono-code text-[#BFE268] bg-[#BFE268]/10 px-2 py-1 rounded">
              Quote: "{{ task.evidenceQuote }}"
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#93A0C0]">
              <span>{{ task.assignee }} • {{ task.priority }}</span>
              <span>Due {{ task.dueDate }}</span>
            </div>

            <!-- Subtasks -->
            <div v-if="task.subtasks?.length" class="space-y-1 pt-1 border-t border-white/10">
              <label
                v-for="sub in task.subtasks"
                :key="sub.id"
                class="flex items-center gap-2 text-[11px] text-[#B8C7E8] cursor-pointer"
              >
                <input
                  type="checkbox"
                  :checked="sub.done"
                  @change="ws.toggleSubtask(task.id, sub.id)"
                  class="accent-[#BFE268]"
                />
                <span :class="sub.done ? 'line-through text-[#6F7EA6]' : ''">{{ sub.title }}</span>
              </label>
            </div>

            <select
              :value="task.status"
              @change="(e) => ws.updateTask(task.id, { status: e.target.value })"
              class="w-full rounded-lg bg-[#080B14] border border-white/15 px-2.5 py-1 text-[11px] text-white"
            >
              <option v-for="st in TASK_STATUSES" :key="st" :value="st">{{ st }}</option>
            </select>
          </div>
        </div>
      </div>
    </div>

    <!-- Invoices & Completion List -->
    <div v-if="ws.invoices.length" class="glass-panel rounded-2xl p-5 space-y-3">
      <div class="text-xs font-mono-code uppercase tracking-wider text-[#BFE268]">
        Project Invoices &amp; Completion
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <div
          v-for="inv in ws.invoices"
          :key="inv.id"
          class="p-4 rounded-xl bg-[#030407] border border-white/15 flex items-center justify-between gap-3"
        >
          <div>
            <div class="text-xs font-mono-code text-[#93B8FF]">{{ inv.id }} • {{ inv.client }}</div>
            <div class="text-base font-grotesk font-bold text-white">${{ inv.amount }}</div>
            <div class="text-[11px] text-[#93A0C0]">Due {{ inv.dueDate }}</div>
          </div>
          <button
            v-if="inv.status !== 'Paid'"
            type="button"
            @click="ws.markInvoicePaid(inv.id)"
            class="px-3 py-1.5 rounded-full text-[11px] font-bold bg-[#BFE268] text-[#030407]"
          >
            Mark Paid
          </button>
          <span v-else class="px-3 py-1 rounded-full text-[11px] font-mono-code bg-[#BFE268]/15 text-[#BFE268]">
            Paid ✓
          </span>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, reactive, ref } from 'vue';
import { Plus } from 'lucide-vue-next';
import { TASK_STATUSES } from '@shared/projectAgent.js';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { useBriefStore } from '@/stores/briefStore';

const ws = useWorkspaceStore();
const briefStore = useBriefStore();

const showNewTask = ref(false);
const copiedReport = ref(false);
const taskForm = reactive({
  title: '',
  assignee: 'Sarathy V',
  priority: 'medium',
  dueDate: new Date(Date.now() + 5 * 24 * 3600 * 1000).toISOString().slice(0, 10)
});

const health = computed(() => ws.selectedProjectHealth);
const displayedTasks = computed(() => ws.selectedProjectTasks);

async function createFromCurrentBrief() {
  if (!briefStore.analysis) return;
  await ws.createProjectFromBriefReady({
    analysis: briefStore.analysis,
    requestText: briefStore.requestText,
    clientName: briefStore.projectContext || 'Client'
  });
}

function submitNewTask() {
  if (!taskForm.title.trim()) return;
  ws.addTask({ ...taskForm });
  taskForm.title = '';
  showNewTask.value = false;
}

function generateInvoice() {
  if (!ws.selectedProject) return;
  ws.createInvoice({
    projectId: ws.selectedProject.id,
    client: ws.selectedProject.client,
    amount: ws.selectedProject.budget || 2500
  });
}

async function copyProgressReport() {
  if (!health.value?.progressReport) return;
  await navigator.clipboard.writeText(health.value.progressReport);
  copiedReport.value = true;
  setTimeout(() => { copiedReport.value = false; }, 1600);
}
</script>
