<template>
  <section class="page">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="page-title">Calendar</h1>
        <p class="page-subtitle">Schedule meetings and plan task time without conflicts.</p>
      </div>

      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          @click="syncCalendars"
          class="px-4 py-2 rounded-full text-xs border border-[#1558C9]/60 bg-[#1558C9]/15 text-white hover:border-[#BFE268]"
        >
          Sync
        </button>
        <button
          type="button"
          @click="autoScheduleTasks"
          class="lime-btn px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wider"
        >
          Auto-schedule tasks
        </button>
      </div>
    </div>

    <div v-if="calendarNotice" class="p-3.5 rounded-xl border text-xs" :class="calendarNotice.type === 'error' ? 'bg-[#FF4D6D]/10 border-[#FF4D6D]/40 text-[#FF8FA3]' : 'bg-emerald-500/10 border-emerald-400/40 text-emerald-300'">
      {{ calendarNotice.text }}
    </div>

    <!-- Conflict & Overload Alerts -->
    <div v-if="conflictReport.hasConflicts || conflictReport.overloadedDays.length" class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div v-if="conflictReport.hasConflicts" class="p-4 rounded-2xl bg-[#FF4D6D]/15 border border-[#FF4D6D]/45 space-y-1.5">
        <div class="text-xs font-mono-code uppercase text-[#FF8FA3]">Scheduling Conflicts Detected</div>
        <div v-for="(c, i) in conflictReport.conflicts" :key="i" class="text-xs text-white">• {{ c.reason }}</div>
      </div>
      <div v-if="conflictReport.overloadedDays.length" class="p-4 rounded-2xl bg-amber-500/15 border border-amber-500/45 space-y-1.5">
        <div class="text-xs font-mono-code uppercase text-amber-200">Overloaded Schedule Alert</div>
        <div v-for="(d, i) in conflictReport.overloadedDays" :key="i" class="text-xs text-white">• {{ d.reason }}</div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <!-- Left: Create Event + Suggested Slots -->
      <div class="lg:col-span-5 space-y-6">
        <form @submit.prevent="stageNewEvent" class="glass-panel rounded-2xl p-5 space-y-3">
          <div class="text-xs font-mono-code uppercase text-[#BFE268]">Propose Meeting / Event</div>
          <input
            v-model="eventForm.title"
            type="text"
            placeholder="Event title (e.g., Client Scope Sign-off)"
            class="w-full rounded-xl bg-[#030407] border border-[#1558C9]/45 px-3.5 py-2 text-xs text-white"
          />
          <div class="grid grid-cols-2 gap-2">
            <input v-model="eventForm.start" type="datetime-local" class="rounded-xl bg-[#030407] border border-white/15 px-3 py-2 text-xs text-white" />
            <input v-model="eventForm.end" type="datetime-local" class="rounded-xl bg-[#030407] border border-white/15 px-3 py-2 text-xs text-white" />
          </div>
          <textarea
            v-model="eventForm.description"
            rows="2"
            placeholder="Agenda / linked project notes..."
            class="w-full rounded-xl bg-[#030407] border border-white/15 px-3 py-2 text-xs text-white"
          ></textarea>
          <label class="inline-flex items-center gap-2 text-xs text-[#DCE7FF] cursor-pointer">
            <input v-model="eventForm.createMeet" type="checkbox" class="accent-[#BFE268]" />
            Generate Google Meet link automatically
          </label>
          <div class="flex flex-wrap gap-2">
            <button type="submit" class="lime-btn px-4 py-2 rounded-full text-xs font-bold uppercase">
              Stage for Confirmation
            </button>
            <button
              type="button"
              @click="findSlots"
              class="px-4 py-2 rounded-full text-xs border border-[#1558C9]/50 text-[#93B8FF] hover:text-white"
            >
              Suggest Free Slots
            </button>
          </div>
        </form>

        <!-- Suggested Free Meeting Slots -->
        <div v-if="suggestedSlots.length" class="glass-panel rounded-2xl p-5 space-y-3">
          <div class="text-xs font-mono-code uppercase text-[#93B8FF]">Suggested Conflict-Free Times</div>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="slot in suggestedSlots"
              :key="slot.start"
              type="button"
              @click="pickSlot(slot)"
              class="px-3 py-1.5 rounded-full text-[11px] bg-[#030407] border border-[#1558C9]/50 text-[#DCE7FF] hover:border-[#BFE268]"
            >
              {{ slot.label }}
            </button>
          </div>
        </div>

        <!-- Upcoming Reminders -->
        <div v-if="reminders.length" class="glass-panel rounded-2xl p-5 space-y-2.5">
          <div class="text-xs font-mono-code uppercase text-[#BFE268]">Deadline Reminders</div>
          <div v-for="(r, i) in reminders" :key="i" class="text-xs text-[#DCE7FF]">
            • <strong>[{{ r.kind }}]</strong> {{ r.title }} ({{ r.dueAt.slice(0, 10) }})
          </div>
        </div>
      </div>

      <!-- Right: Confirm-Before-Creating Queue + Scheduled Events -->
      <div class="lg:col-span-7 space-y-6">
        <!-- Pending Confirmation Proposals -->
        <div v-if="ws.stagedCalendarProposals.length" class="glass-panel-lime rounded-2xl p-5 space-y-3">
          <div class="text-xs font-mono-code uppercase text-[#BFE268]">
            Confirm Before Creating ({{ ws.stagedCalendarProposals.length }})
          </div>
          <div
            v-for="prop in ws.stagedCalendarProposals"
            :key="prop.id"
            class="p-3.5 rounded-xl bg-[#030407] border border-white/15 flex flex-wrap items-center justify-between gap-3"
          >
            <div>
              <div class="text-xs font-semibold text-white">{{ prop.title }}</div>
              <div class="text-[11px] text-[#93A0C0]">{{ prop.start }} → {{ prop.end }}</div>
            </div>
            <div class="flex gap-2">
              <button
                type="button"
                @click="confirmEvent(prop)"
                class="px-3.5 py-1.5 rounded-full text-[11px] font-bold bg-[#BFE268] text-[#030407]"
              >
                Confirm &amp; Create
              </button>
              <button
                type="button"
                @click="dismissProposal(prop.id)"
                class="px-3 py-1.5 rounded-full text-[11px] border border-white/15 text-[#93A0C0]"
              >
                Discard
              </button>
            </div>
          </div>
        </div>

        <!-- Confirmed Events List -->
        <div class="glass-panel rounded-2xl p-5 space-y-3">
          <div class="text-xs font-mono-code uppercase text-[#93B8FF]">
            Scheduled Events ({{ ws.calendarEvents.length }})
          </div>
          <div v-if="!ws.calendarEvents.length" class="text-xs text-[#93A0C0] py-6 text-center">
            No events scheduled yet. Propose an event or click Auto-schedule tasks.
          </div>
          <div
            v-for="ev in ws.calendarEvents"
            :key="ev.id"
            class="p-3.5 rounded-xl bg-[#030407] border border-white/15 space-y-2"
          >
            <div class="flex items-center justify-between gap-3">
              <div>
                <div class="text-xs font-semibold text-white">{{ ev.title }}</div>
                <div class="text-[11px] text-[#93A0C0]">{{ ev.start }}</div>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <a
                  v-if="ev.hangoutLink"
                  :href="ev.hangoutLink"
                  target="_blank"
                  rel="noopener"
                  class="px-2.5 py-1 rounded-full bg-[#BFE268]/15 border border-[#BFE268]/40 text-[11px] text-[#BFE268] hover:underline"
                >
                  Join Meet ↗
                </a>
                <a
                  v-else-if="ev.meetFallbackUrl"
                  :href="ev.meetFallbackUrl"
                  target="_blank"
                  rel="noopener"
                  class="px-2.5 py-1 rounded-full bg-[#1558C9]/20 border border-[#1558C9]/50 text-[11px] text-[#93B8FF] hover:underline"
                >
                  New Meet ↗
                </a>
                <a
                  v-if="ev.htmlLink || ev.prefillUrl"
                  :href="ev.htmlLink || ev.prefillUrl"
                  target="_blank"
                  rel="noopener"
                  class="text-[11px] text-[#BFE268] hover:underline"
                >
                  Google Cal ↗
                </a>
                <button
                  type="button"
                  @click="ws.removeCalendarEvent(ev.id); refreshChecks()"
                  class="text-xs text-[#93A0C0] hover:text-[#FF8FA3]"
                >
                  Remove
                </button>
              </div>
            </div>
            <div v-if="ev.hangoutLink" class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#080C18] border border-[#BFE268]/25 text-[11px]">
              <span class="font-mono-code text-[#DCE7FF] truncate">{{ ev.hangoutLink }}</span>
              <button
                type="button"
                @click="copyMeetLink(ev.hangoutLink)"
                class="text-[#BFE268] hover:underline shrink-0"
              >
                Copy link
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import { useWorkspaceStore } from '@/stores/workspaceStore';

const ws = useWorkspaceStore();

const eventForm = reactive({
  title: 'BriefReady Alignment Call',
  start: new Date(Date.now() + 24 * 3600 * 1000).toISOString().slice(0, 16),
  end: new Date(Date.now() + 24.5 * 3600 * 1000).toISOString().slice(0, 16),
  description: '',
  createMeet: true
});

const conflictReport = ref({ hasConflicts: false, conflicts: [], overloadedDays: [] });
const suggestedSlots = ref([]);
const reminders = ref([]);
const calendarNotice = ref(null);

onMounted(() => {
  ws.refreshIntegrations();
  refreshChecks();
});

async function refreshChecks() {
  try {
    const res = await fetch('/api/calendar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'check-conflicts', events: ws.calendarEvents })
    });
    if (res.ok) conflictReport.value = await res.json();
  } catch { /* ignore */ }
}

async function syncCalendars() {
  const res = await fetch('/api/calendar');
  const data = await res.json();
  if (data.events?.length) {
    ws.calendarEvents = [...data.events, ...ws.calendarEvents.filter((e) => e.provider === 'workspace')];
    ws.persist();
    await refreshChecks();
  }
}

async function findSlots() {
  const res = await fetch('/api/calendar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'suggest-slots', events: ws.calendarEvents, durationMinutes: 30, daysAhead: 5 })
  });
  const data = await res.json();
  suggestedSlots.value = data.slots || [];
}

function pickSlot(slot) {
  eventForm.start = slot.start.slice(0, 16);
  eventForm.end = slot.end.slice(0, 16);
}

function stageNewEvent() {
  if (!eventForm.title.trim() || !eventForm.start) return;
  ws.stagedCalendarProposals.push({
    id: `prop-${Date.now()}`,
    title: eventForm.title.trim(),
    start: new Date(eventForm.start).toISOString(),
    end: eventForm.end ? new Date(eventForm.end).toISOString() : undefined,
    description: eventForm.description,
    createMeet: eventForm.createMeet,
    projectId: ws.selectedProject?.id || null
  });
}

async function autoScheduleTasks() {
  const res = await fetch('/api/calendar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'schedule-tasks',
      project: ws.selectedProject,
      tasks: ws.selectedProjectTasks,
      events: ws.calendarEvents
    })
  });
  const data = await res.json();
  ws.stagedCalendarProposals = data.proposals || [];
  reminders.value = data.reminders || [];
}

async function copyMeetLink(url) {
  try {
    await navigator.clipboard.writeText(url);
    calendarNotice.value = { type: 'success', text: `Copied Google Meet link: ${url}` };
  } catch {
    calendarNotice.value = { type: 'error', text: 'Could not copy automatically — copy the Meet URL directly from the box.' };
  }
}

async function confirmEvent(prop) {
  calendarNotice.value = null;
  const googleCalConnected = ws.integrationsCatalog.some(
    (a) => (a.id === 'google_calendar' || a.id === 'google_meet') && a.connected
  );
  const provider = googleCalConnected ? 'google' : 'workspace';
  try {
    const res = await fetch('/api/calendar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'confirm-event', event: prop, provider, confirmed: true })
    });
    const data = await res.json();
    if (!res.ok) {
      calendarNotice.value = { type: 'error', text: data.error || 'Could not create calendar event.' };
      return;
    }
    const meetLink = data.meetLink || data.event?.hangoutLink || '';
    ws.addCalendarEvent({
      ...(data.event || prop),
      hangoutLink: meetLink,
      meetFallbackUrl: data.meetFallbackUrl || '',
      htmlLink: data.event?.htmlLink || '',
      prefillUrl: data.prefillUrl || ''
    });
    dismissProposal(prop.id);
    calendarNotice.value = meetLink
      ? { type: 'success', text: `Google Meet created: ${meetLink}` }
      : { type: 'success', text: 'Event scheduled! Connect Google Calendar / Meet in Integrations to generate a direct Meet URL automatically.' };
    await refreshChecks();
  } catch {
    calendarNotice.value = { type: 'error', text: 'Network error creating calendar event. Please retry.' };
  }
}

function dismissProposal(id) {
  ws.stagedCalendarProposals = ws.stagedCalendarProposals.filter((p) => p.id !== id);
}
</script>
