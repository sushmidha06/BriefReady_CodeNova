import { defineStore } from 'pinia';
import { analyzeProjectHealth } from '@shared/projectAgent.js';
import { chunkDocument } from '@shared/ragEngine.js';

const STORAGE_KEY = 'briefready_platform_workspace_v1';

export const LIFECYCLE_STAGES = [
  'Client Request',
  'Requirement Clarification',
  'Proposal',
  'Task Planning',
  'Email Communication',
  'Scheduling',
  'Project Execution',
  'Progress Monitoring',
  'Invoicing',
  'Project Completion'
];

function loadState() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveState(state) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          projects: state.projects,
          tasks: state.tasks,
          invoices: state.invoices,
          emails: state.emails,
          calendarEvents: state.calendarEvents,
          meetings: state.meetings,
          documents: state.documents,
          ragChunks: state.ragChunks,
          selectedProjectId: state.selectedProjectId
        })
      );
    }
  } catch {
    /* ignore storage limits */
  }
}

export const useWorkspaceStore = defineStore('workspace', {
  state: () => {
    const saved = loadState();
    return {
      activeModule: 'clarify', // clarify | projects | email | calendar | meetings | documents
      selectedProjectId: saved?.selectedProjectId || null,
      projects: saved?.projects || [],
      tasks: saved?.tasks || [],
      invoices: saved?.invoices || [],
      emails: saved?.emails || [
        {
          id: 'email-sample-1',
          provider: 'workspace',
          folder: 'inbox',
          important: true,
          from: 'alex@acmecorp.com',
          to: 'me@studio.dev',
          subject: 'Website timeline & payment page request',
          date: new Date().toISOString(),
          body: 'Hi! Can you complete the website by Friday and add a payment page? Also, which Stripe account details do you need from us?'
        }
      ],
      calendarEvents: saved?.calendarEvents || [],
      stagedCalendarProposals: [],
      meetings: saved?.meetings || [],
      documents: saved?.documents || [],
      ragChunks: saved?.ragChunks || [],
      oauthStatus: {
        googleOAuthConfigured: false,
        microsoftOAuthConfigured: false,
        connected: { google: false, microsoft: false }
      },
      busy: false,
      statusMessage: ''
    };
  },

  getters: {
    selectedProject: (state) =>
      state.projects.find((p) => p.id === state.selectedProjectId) || state.projects[0] || null,

    selectedProjectTasks() {
      const p = this.selectedProject;
      if (!p) return this.tasks;
      return this.tasks.filter((t) => t.projectId === p.id);
    },

    selectedProjectHealth() {
      const p = this.selectedProject;
      if (!p) return null;
      return analyzeProjectHealth(p, this.tasks);
    },

    currentLifecycleStageIndex() {
      const p = this.selectedProject;
      if (!p) return 0;
      const idx = LIFECYCLE_STAGES.indexOf(p.stage);
      return idx >= 0 ? idx : 3;
    }
  },

  actions: {
    persist() {
      saveState(this);
    },

    setModule(mod) {
      this.activeModule = mod;
    },

    selectProject(id) {
      this.selectedProjectId = id;
      this.persist();
    },

    setProjectStage(projectId, stage) {
      const p = this.projects.find((x) => x.id === projectId);
      if (p) {
        p.stage = stage;
        if (stage === 'Project Completion') p.status = 'Completed';
        this.persist();
      }
    },

    async refreshOAuthStatus() {
      try {
        const res = await fetch('/api/email?action=status');
        if (res.ok) {
          this.oauthStatus = await res.json();
        }
      } catch {
        /* offline */
      }
    },

    async createProjectFromBriefReady({ analysis, requestText, clientName, budget, dueDate, defaultAssignee }) {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create-from-brief',
          analysis,
          requestText,
          clientName,
          budget,
          dueDate,
          defaultAssignee
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create project');

      this.projects.unshift(data.project);
      this.tasks.unshift(...data.tasks);
      this.selectedProjectId = data.project.id;

      // Index confirmed brief into RAG knowledge base automatically
      const briefText = [
        data.project.name,
        analysis.brief?.summary || '',
        ...(analysis.confirmed || []).map((c) => `${c.point}: "${c.quote}"`),
        ...(analysis.brief?.deliverables || []).map((d) => `Deliverable: ${d.title} - ${d.task || ''}`)
      ].join('\n');
      const briefChunks = chunkDocument({
        docId: `brief-${data.project.id}`,
        title: `Brief: ${data.project.name}`,
        text: briefText,
        sourceType: 'brief',
        projectId: data.project.id
      });
      this.ragChunks.push(...briefChunks);
      this.persist();
      return data;
    },

    addTask(task) {
      const item = {
        id: `task-${Date.now()}`,
        projectId: task.projectId || this.selectedProject?.id || null,
        title: task.title,
        description: task.description || '',
        assignee: task.assignee || 'Unassigned',
        priority: task.priority || 'medium',
        status: task.status || 'To Do',
        startDate: task.startDate || new Date().toISOString().slice(0, 10),
        dueDate: task.dueDate || new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString().slice(0, 10),
        estimatedHours: Number(task.estimatedHours) || 4,
        dependsOnTaskIds: task.dependsOnTaskIds || [],
        evidenceQuote: task.evidenceQuote || null,
        subtasks: task.subtasks || [],
        createdAt: new Date().toISOString()
      };
      this.tasks.unshift(item);
      if (item.projectId) {
        this.setProjectStage(item.projectId, 'Project Execution');
      }
      this.persist();
      return item;
    },

    updateTask(taskId, patch) {
      const t = this.tasks.find((x) => x.id === taskId);
      if (t) {
        Object.assign(t, patch);
        this.persist();
      }
    },

    toggleSubtask(taskId, subId) {
      const t = this.tasks.find((x) => x.id === taskId);
      const sub = t?.subtasks?.find((s) => s.id === subId);
      if (sub) {
        sub.done = !sub.done;
        this.persist();
      }
    },

    deleteTask(taskId) {
      this.tasks = this.tasks.filter((t) => t.id !== taskId);
      this.persist();
    },

    createInvoice({ projectId, client, amount, dueDate, items = [] }) {
      const inv = {
        id: `INV-${Math.floor(1000 + Math.random() * 9000)}`,
        projectId,
        client,
        amount: Number(amount) || 0,
        dueDate: dueDate || new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString().slice(0, 10),
        status: 'Pending',
        items,
        createdAt: new Date().toISOString()
      };
      this.invoices.unshift(inv);
      if (projectId) this.setProjectStage(projectId, 'Invoicing');
      this.persist();
      return inv;
    },

    markInvoicePaid(invoiceId) {
      const inv = this.invoices.find((i) => i.id === invoiceId);
      if (inv) {
        inv.status = 'Paid';
        if (inv.projectId) this.setProjectStage(inv.projectId, 'Project Completion');
        this.persist();
      }
    },

    addEmailToWorkspace(email) {
      const entry = {
        id: `email-${Date.now()}`,
        provider: email.provider || 'workspace',
        folder: email.folder || 'inbox',
        important: Boolean(email.important),
        from: email.from || 'client@example.com',
        to: email.to || 'me@studio.dev',
        subject: email.subject || 'Client Request',
        date: new Date().toISOString(),
        body: email.body || ''
      };
      this.emails.unshift(entry);
      this.persist();
      return entry;
    },

    addCalendarEvent(ev) {
      const item = {
        id: ev.id || `ev-${Date.now()}`,
        title: ev.title,
        start: ev.start,
        end: ev.end || new Date(new Date(ev.start).getTime() + 30 * 60 * 1000).toISOString(),
        projectId: ev.projectId || this.selectedProject?.id || null,
        taskId: ev.taskId || null,
        description: ev.description || '',
        provider: ev.provider || 'workspace',
        prefillUrl: ev.prefillUrl || ''
      };
      this.calendarEvents.push(item);
      if (item.projectId) this.setProjectStage(item.projectId, 'Scheduling');
      this.persist();
      return item;
    },

    removeCalendarEvent(id) {
      this.calendarEvents = this.calendarEvents.filter((e) => e.id !== id);
      this.persist();
    },

    saveMeetingSummary(summaryObj) {
      this.meetings.unshift(summaryObj);
      const chunks = chunkDocument({
        docId: summaryObj.id,
        title: `Meeting: ${summaryObj.title}`,
        text: [
          summaryObj.summary,
          ...(summaryObj.decisions || []).map((d) => `Decision: ${d}`),
          ...(summaryObj.actionItems || []).map((a) => `Action: ${a.title}`),
          ...(summaryObj.unresolvedQuestions || []).map((q) => `Open Question: ${q}`)
        ].join('\n'),
        sourceType: 'meeting',
        projectId: summaryObj.projectId || this.selectedProject?.id || null
      });
      this.ragChunks.push(...chunks);
      this.persist();
    },

    addUploadedDocument({ document, chunks }) {
      this.documents.unshift(document);
      this.ragChunks.push(...chunks);
      this.persist();
    },

    removeDocument(docId) {
      this.documents = this.documents.filter((d) => d.id !== docId);
      this.ragChunks = this.ragChunks.filter((c) => c.docId !== docId);
      this.persist();
    }
  }
});
