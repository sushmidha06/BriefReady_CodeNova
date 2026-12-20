/**
 * AI Calendar & Scheduling Agent
 * - Detects scheduling conflicts and overloaded days
 * - Suggests conflict-free meeting slots
 * - Schedules project tasks based on deadlines & dependencies
 * - Stages proposed events for user confirmation before creating in Google/Outlook Calendar
 */

function toMs(iso) {
  const t = new Date(iso).getTime();
  return Number.isNaN(t) ? null : t;
}

export function detectConflictsAndOverload(events = [], proposedEvent = null) {
  const all = proposedEvent ? [...events, { ...proposedEvent, _proposed: true }] : [...events];
  const parsed = all
    .map((ev) => ({
      ...ev,
      _startMs: toMs(ev.start),
      _endMs: toMs(ev.end) || (toMs(ev.start) ? toMs(ev.start) + 30 * 60 * 1000 : null)
    }))
    .filter((ev) => ev._startMs && ev._endMs)
    .sort((a, b) => a._startMs - b._startMs);

  const conflicts = [];
  for (let i = 0; i < parsed.length; i++) {
    for (let j = i + 1; j < parsed.length; j++) {
      if (parsed[j]._startMs < parsed[i]._endMs) {
        conflicts.push({
          eventA: parsed[i].title,
          eventB: parsed[j].title,
          start: parsed[j].start,
          reason: `"${parsed[j].title}" overlaps with "${parsed[i].title}".`
        });
      }
    }
  }

  // Group hours & counts per YYYY-MM-DD day
  const byDay = new Map();
  for (const ev of parsed) {
    const day = new Date(ev._startMs).toISOString().slice(0, 10);
    const prev = byDay.get(day) || { day, count: 0, hours: 0, titles: [] };
    prev.count += 1;
    prev.hours += (ev._endMs - ev._startMs) / 3_600_000;
    prev.titles.push(ev.title);
    byDay.set(day, prev);
  }

  const overloadedDays = [...byDay.values()]
    .filter((d) => d.hours >= 5 || d.count >= 4)
    .map((d) => ({
      day: d.day,
      count: d.count,
      hours: Number(d.hours.toFixed(1)),
      reason: `${d.count} scheduled blocks (${d.hours.toFixed(1)}h) on ${d.day}.`
    }));

  return {
    hasConflicts: conflicts.length > 0,
    conflicts,
    overloadedDays
  };
}

export function suggestMeetingSlots(
  events = [],
  { durationMinutes = 30, daysAhead = 5, startHour = 9, endHour = 17, fromDate = new Date() } = {}
) {
  const slots = [];
  const durationMs = durationMinutes * 60 * 1000;
  const busy = events
    .map((e) => ({ s: toMs(e.start), e: toMs(e.end) }))
    .filter((b) => b.s && b.e);

  for (let d = 1; d <= daysAhead && slots.length < 6; d++) {
    const dayBase = new Date(fromDate.getTime() + d * 24 * 3600 * 1000);
    const dow = dayBase.getUTCDay();
    if (dow === 0 || dow === 6) continue; // skip weekends

    for (let hr = startHour; hr < endHour && slots.length < 6; hr++) {
      const slotStart = new Date(dayBase);
      slotStart.setUTCHours(hr, 0, 0, 0);
      const slotEnd = new Date(slotStart.getTime() + durationMs);
      const sMs = slotStart.getTime();
      const eMs = slotEnd.getTime();

      const overlaps = busy.some((b) => sMs < b.e && eMs > b.s);
      if (!overlaps) {
        slots.push({
          start: slotStart.toISOString(),
          end: slotEnd.toISOString(),
          label: `${slotStart.toISOString().slice(0, 10)} ${String(hr).padStart(2, '0')}:00–${String(hr).padStart(2, '0')}:${String(durationMinutes).padStart(2, '0')} UTC`
        });
      }
    }
  }

  return slots;
}

/**
 * Generates proposed calendar work blocks for project tasks respecting dependencies & deadlines.
 * Events are returned with `confirmed: false` so the user reviews & approves before creating.
 */
export function scheduleProjectTasks({ project, tasks = [], existingEvents = [] }) {
  const projectTasks = tasks.filter(
    (t) => (!project || t.projectId === project.id) && t.status !== 'Completed'
  );
  const proposals = [];
  const occupied = [...existingEvents];

  // Topological order approximation by dependency count & due date
  const ordered = [...projectTasks].sort((a, b) => {
    const depDiff = (a.dependsOnTaskIds?.length || 0) - (b.dependsOnTaskIds?.length || 0);
    if (depDiff !== 0) return depDiff;
    return String(a.dueDate || '9999').localeCompare(String(b.dueDate || '9999'));
  });

  let cursorDate = new Date();
  for (const task of ordered) {
    const slots = suggestMeetingSlots(occupied, {
      durationMinutes: Math.min(120, (task.estimatedHours || 2) * 30),
      daysAhead: 10,
      fromDate: cursorDate
    });
    const chosen = slots[0] || {
      start: new Date(cursorDate.getTime() + 24 * 3600 * 1000).toISOString(),
      end: new Date(cursorDate.getTime() + 25 * 3600 * 1000).toISOString()
    };

    const ev = {
      id: `cal-prop-${task.id}`,
      title: `[Task] ${task.title}`,
      start: chosen.start,
      end: chosen.end,
      projectId: task.projectId || project?.id || null,
      taskId: task.id,
      type: 'task_block',
      description: `Deadline: ${task.dueDate || 'TBD'} • ${task.description || ''}`,
      requiresConfirmation: true
    };
    proposals.push(ev);
    occupied.push(ev);
    cursorDate = new Date(chosen.end);
  }

  return proposals;
}

export function buildUpcomingReminders(events = [], tasks = [], now = new Date()) {
  const reminders = [];
  const soonMs = now.getTime() + 72 * 3600 * 1000;

  for (const t of tasks) {
    if (t.status === 'Completed' || !t.dueDate) continue;
    const dueMs = new Date(`${t.dueDate}T17:00:00Z`).getTime();
    if (!Number.isNaN(dueMs) && dueMs <= soonMs) {
      reminders.push({
        kind: dueMs < now.getTime() ? 'Overdue' : 'Due Soon',
        title: t.title,
        dueAt: t.dueDate,
        taskId: t.id
      });
    }
  }

  for (const ev of events) {
    const sMs = toMs(ev.start);
    if (sMs && sMs >= now.getTime() && sMs <= soonMs) {
      reminders.push({
        kind: 'Upcoming Event',
        title: ev.title,
        dueAt: ev.start,
        eventId: ev.id
      });
    }
  }

  return reminders;
}
