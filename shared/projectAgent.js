/**
 * AI Project & Task Management Agent
 * - Creates structured projects & tasks/subtasks from BriefReady's confirmed requirements
 * - Tracks To Do, In Progress, Blocked, Completed statuses
 * - Computes timelines, dependency checks, delayed/blocked detection, next actions & progress reports
 */

export const TASK_STATUSES = ['To Do', 'In Progress', 'Blocked', 'Completed'];

export function createProjectFromBrief({
  analysis,
  requestText = '',
  clientName = 'Client',
  budget = 2500,
  dueDate = '',
  defaultAssignee = 'Unassigned'
}) {
  const projectId = `proj-${Date.now()}`;
  const title = analysis?.brief?.projectTitle || 'Clarified Project';
  const start = new Date();
  const targetEnd = dueDate
    ? new Date(dueDate)
    : new Date(start.getTime() + 21 * 24 * 3600 * 1000);

  const deliverables = analysis?.brief?.deliverables || [];
  const totalDays = Math.max(7, Math.ceil((targetEnd - start) / (24 * 3600 * 1000)));
  const stepDays = Math.max(2, Math.floor(totalDays / Math.max(1, deliverables.length)));

  let prevTaskId = null;
  const tasks = deliverables.map((del, idx) => {
    const taskId = `task-${Date.now()}-${idx + 1}`;
    const taskStart = new Date(start.getTime() + idx * stepDays * 24 * 3600 * 1000);
    const taskDue = new Date(
      Math.min(targetEnd.getTime(), taskStart.getTime() + stepDays * 24 * 3600 * 1000)
    );
    const dependsOnTaskIds = idx > 0 && prevTaskId ? [prevTaskId] : [];
    prevTaskId = taskId;

    return {
      id: taskId,
      projectId,
      title: del.task || del.title,
      deliverableTitle: del.title,
      description: del.acceptanceCheck || `Deliver confirmed requirement: ${del.title}`,
      evidenceQuote: del.quote || null,
      acceptanceCheck: del.acceptanceCheck || 'Client acceptance sign-off',
      assignee: defaultAssignee,
      priority: idx === 0 ? 'high' : 'medium',
      status: del.done ? 'Completed' : 'To Do',
      startDate: taskStart.toISOString().slice(0, 10),
      dueDate: taskDue.toISOString().slice(0, 10),
      estimatedHours: 4,
      dependsOnTaskIds,
      subtasks: [
        { id: `sub-${taskId}-1`, title: `Implement ${del.title}`, done: Boolean(del.done) },
        { id: `sub-${taskId}-2`, title: `Verify: ${del.acceptanceCheck || 'QA check'}`, done: Boolean(del.done) }
      ],
      createdAt: new Date().toISOString()
    };
  });

  const project = {
    id: projectId,
    name: title,
    client: clientName,
    status: analysis?.readiness?.status === 'Ready to Quote' ? 'Active' : 'Needs Clarification',
    stage: 'Task Planning',
    readinessScore: analysis?.readiness?.score ?? 50,
    budget: Number(budget) || 0,
    startDate: start.toISOString().slice(0, 10),
    dueDate: targetEnd.toISOString().slice(0, 10),
    originalRequestText: requestText,
    confirmedCount: (analysis?.confirmed || []).length,
    unresolvedCount: analysis?.readiness?.unresolvedCount ?? 0,
    deliverables,
    dependencies: analysis?.dependencies || [],
    createdAt: new Date().toISOString()
  };

  return { project, tasks };
}

export function analyzeProjectHealth(project, tasks = [], todayIso = new Date().toISOString().slice(0, 10)) {
  const projectTasks = tasks.filter((t) => t.projectId === project.id);
  const byId = new Map(projectTasks.map((t) => [t.id, t]));

  const completed = projectTasks.filter((t) => t.status === 'Completed');
  const blocked = projectTasks.filter((t) => t.status === 'Blocked');
  const inProgress = projectTasks.filter((t) => t.status === 'In Progress');
  const todo = projectTasks.filter((t) => t.status === 'To Do');

  const delayed = projectTasks.filter(
    (t) => t.status !== 'Completed' && t.dueDate && t.dueDate < todayIso
  );

  // Detect tasks blocked by incomplete upstream dependencies
  const dependencyBlocked = projectTasks.filter((t) => {
    if (t.status === 'Completed' || !Array.isArray(t.dependsOnTaskIds)) return false;
    return t.dependsOnTaskIds.some((depId) => {
      const dep = byId.get(depId);
      return dep && dep.status !== 'Completed';
    });
  });

  const completionPct =
    projectTasks.length === 0
      ? 0
      : Math.round((completed.length / projectTasks.length) * 100);

  const nextActions = [];
  if (project.unresolvedCount > 0) {
    nextActions.push(`Resolve ${project.unresolvedCount} open clarification question(s) in BriefReady before locking scope.`);
  }
  if (blocked.length > 0) {
    nextActions.push(`Unblock "${blocked[0].title}" to keep downstream schedule on track.`);
  }
  if (delayed.length > 0) {
    nextActions.push(`Reprioritize or reschedule ${delayed.length} overdue task(s) (earliest: "${delayed[0].title}").`);
  }
  const readyToStart = todo.find((t) => !dependencyBlocked.some((db) => db.id === t.id));
  if (readyToStart) {
    nextActions.push(`Start next unblocked task: "${readyToStart.title}" (${readyToStart.assignee || 'Unassigned'}).`);
  }
  if (projectTasks.length > 0 && completionPct === 100) {
    nextActions.push('All tasks completed — generate final client acceptance check and invoice.');
  }

  const progressReport = [
    `# Progress Report: ${project.name}`,
    `Client: ${project.client} • Stage: ${project.stage} • Completion: ${completionPct}% (${completed.length}/${projectTasks.length})`,
    ``,
    `- **In Progress:** ${inProgress.length}`,
    `- **To Do:** ${todo.length}`,
    `- **Blocked:** ${blocked.length}`,
    `- **Delayed (Past Due):** ${delayed.length}`,
    ``,
    `## Recommended Next Actions`,
    ...(nextActions.length ? nextActions.map((a) => `- ${a}`) : ['- Execution on track.'])
  ].join('\n');

  return {
    totalTasks: projectTasks.length,
    completedCount: completed.length,
    inProgressCount: inProgress.length,
    blockedCount: blocked.length,
    todoCount: todo.length,
    delayedTasks: delayed,
    blockedTasks: blocked,
    dependencyBlockedTasks: dependencyBlocked,
    completionPct,
    nextActions,
    progressReport
  };
}
