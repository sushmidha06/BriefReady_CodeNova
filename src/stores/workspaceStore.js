import { defineStore } from 'pinia';
import { analyzeProjectHealth } from '@shared/projectAgent.js';
import { chunkDocument } from '@shared/ragEngine.js';
import { INTEGRATION_CATALOG } from '@shared/integrationsRegistry.js';

const STORAGE_KEY = 'briefready_platform_workspace_v2';
const SIDEBAR_KEY = 'briefready_sidebar_collapsed_v1';


const SYNC_COLLECTIONS = [
  'projects', 'tasks', 'clients', 'briefs', 'invoices', 'emails', 'messages', 'followUps',
  'calendarEvents', 'meetings', 'documents', 'ragChunks', 'automations', 'activityLog'
];
// last-synced signature per "collection:id" (module-level; not persisted)
let syncedSigs = new Map();
let syncTimer = null;
let syncing = false;

function recordId(rec, i) {
  return String(rec && rec.id != null ? rec.id : `idx-${i}`).slice(0, 200);
}

function snapshotRecords(state) {
  const out = new Map();
  for (const col of SYNC_COLLECTIONS) {
    (state[col] || []).forEach((rec, i) => {
      out.set(`${col}\u0000${recordId(rec, i)}`, { collection: col, id: recordId(rec, i), data: rec });
    });
  }
  out.set('meta\u0000selectedProjectId', { collection: 'meta', id: 'selectedProjectId', data: { value: state.selectedProjectId ?? null } });
  return out;
}

async function dataCall(payload) {
  const res = await fetch('/api/data', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error(`sync ${res.status}`);
  return res.json();
}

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
          clients: state.clients,
          briefs: state.briefs,
          invoices: state.invoices,
          emails: state.emails,
          messages: state.messages,
          followUps: state.followUps,
          calendarEvents: state.calendarEvents,
          meetings: state.meetings,
          documents: state.documents,
          ragChunks: state.ragChunks,
          automations: state.automations,
          activityLog: state.activityLog,
          selectedProjectId: state.selectedProjectId
        })
      );
    }
  } catch {
    /* ignore storage limits */
  }
}

function loadCollapsed() {
  try {
    if (typeof localStorage === 'undefined') return false;
    return localStorage.getItem(SIDEBAR_KEY) === '1';
  } catch {
    return false;
  }
}

export const useWorkspaceStore = defineStore('workspace', {
  state: () => {
    const saved = loadState();
    return {
      activeModule: 'clarify', // clarify (priority first) | home | projects | tasks | calendar | clients | documents | briefs | clarification-agent | scope-change | readiness | traceability | email | messages | meetings | follow-ups | automations | activity | reports | integrations
      sidebarCollapsed: loadCollapsed(),
      selectedProjectId: saved?.selectedProjectId || null,
      projects: saved?.projects || [],
      tasks: saved?.tasks || [],
      clients: saved?.clients || [],
      briefs: saved?.briefs || [],
      invoices: saved?.invoices || [],
      emails: saved?.emails || [],
      messages: saved?.messages || [],
      followUps: saved?.followUps || [],
      calendarEvents: saved?.calendarEvents || [],
      stagedCalendarProposals: [],
      meetings: saved?.meetings || [],
      documents: saved?.documents || [],
      ragChunks: saved?.ragChunks || [],
      automations: saved?.automations || [
        {
          id: 'auto-email-scope',
          name: 'Flag Scope Changes in Incoming Emails',
          trigger: 'When an email is analyzed by Email Agent',
          action: 'Compare against project brief & alert on scope additions',
          enabled: true
        },
        {
          id: 'auto-rag-index',
          name: 'Auto-Index Approved Briefs & Meeting Notes into RAG',
          trigger: 'When a project brief or meeting summary is saved',
          action: 'Chunk and add to project semantic knowledge base',
          enabled: true
        },
        {
          id: 'auto-followup',
          name: 'Create Follow-Up Reminder for Unanswered Questions',
          trigger: 'When clarification questions remain open',
          action: 'Add follow-up item due in 48 hours',
          enabled: true
        }
      ],
      activityLog: saved?.activityLog || [],
      integrationsCatalog: INTEGRATION_CATALOG.map((app) => ({
        ...app,
        connected: false,
        oauthConfigured: false,
        accountLabel: null,
        lastSyncedAt: null
      })),
      oauthStatus: {
        googleOAuthConfigured: false,
        microsoftOAuthConfigured: false,
        connected: { google: false, microsoft: false }
      },
      authUser: null,
      cloudEnabled: false,
      cloudStatus: 'off',
      authGoogleConfigured: false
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
    },

    connectedAppsCount: (state) => state.integrationsCatalog.filter((a) => a.connected).length,

    tasksDueToday: (state) => {
      const today = new Date().toISOString().slice(0, 10);
      return state.tasks.filter((t) => t.status !== 'Completed' && t.dueDate && t.dueDate <= today);
    },

    unansweredMessagesCount: (state) => {
      const emailCount = state.emails.filter((e) => e.folder !== 'sent' && !e.replied).length;
      const chatCount = state.messages.filter((m) => !m.resolved).length;
      return emailCount + chatCount;
    }
  },

  actions: {
    persist() {
      saveState(this);
      this.scheduleCloudSync();
    },

    scheduleCloudSync() {
      if (!this.authUser || !this.cloudEnabled) return;
      clearTimeout(syncTimer);
      syncTimer = setTimeout(() => this.pushToCloud(), 1500);
    },

    async pushToCloud() {
      if (!this.authUser || !this.cloudEnabled || syncing) return;
      syncing = true;
      try {
        const snap = snapshotRecords(this);
        const upserts = [];
        const next = new Map();
        for (const [k, v] of snap) {
          const sig = JSON.stringify(v.data);
          next.set(k, sig);
          if (syncedSigs.get(k) !== sig) upserts.push(v);
        }
        const deletes = [];
        for (const k of syncedSigs.keys()) {
          if (!next.has(k)) {
            const [collection, id] = k.split('\u0000');
            deletes.push({ collection, id });
          }
        }
        for (let i = 0; i < Math.max(upserts.length, deletes.length); i += 200) {
          await dataCall({ action: 'push', upserts: upserts.slice(i, i + 200), deletes: deletes.slice(i, i + 200) });
        }
        syncedSigs = next;
        this.cloudStatus = 'synced';
      } catch {
        this.cloudStatus = 'error';
      } finally {
        syncing = false;
      }
    },

    async pullFromCloud() {
      if (!this.authUser) return;
      try {
        const { records } = await dataCall({ action: 'pull' });
        const cloud = new Map();
        for (const r of records) cloud.set(`${r.collection}\u0000${r.id}`, r);
        for (const col of SYNC_COLLECTIONS) {
          const local = this[col] || [];
          const cloudRecs = records.filter((r) => r.collection === col).map((r) => r.data);
          const cloudIds = new Set(cloudRecs.map((r, i) => recordId(r, i)));
          const localOnly = local.filter((r, i) => !cloudIds.has(recordId(r, i)));
          if (cloudRecs.length || localOnly.length !== local.length) this[col] = [...cloudRecs, ...localOnly];
        }
        const sel = cloud.get('meta\u0000selectedProjectId');
        if (sel && sel.data?.value) this.selectedProjectId = sel.data.value;
        // everything pulled counts as already synced; local-only gets pushed next
        syncedSigs = new Map(records.map((r) => [`${r.collection}\u0000${r.id}`, JSON.stringify(r.data)]));
        saveState(this);
        this.cloudEnabled = true;
        await this.pushToCloud();
      } catch {
        this.cloudStatus = 'error';
      }
    },

    async onAuthenticated() {
      try {
        await dataCall({ action: 'pull' }).then(() => { this.cloudEnabled = true; });
      } catch {
        this.cloudEnabled = false;
        this.cloudStatus = 'off';
        return;
      }
      await this.pullFromCloud();
    },

    async deleteCloudData() {
      await dataCall({ action: 'wipe' });
      syncedSigs = new Map();
      this.cloudStatus = 'off';
    },

    toggleSidebar() {
      this.sidebarCollapsed = !this.sidebarCollapsed;
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(SIDEBAR_KEY, this.sidebarCollapsed ? '1' : '0');
        }
      } catch {
        /* ignore */
      }
    },

    setModule(mod) {
      this.activeModule = mod;
    },

    logActivity(title, category = 'Workspace', detail = '') {
      this.activityLog.unshift({
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title,
        category,
        detail,
        at: new Date().toISOString()
      });
      this.activityLog = this.activityLog.slice(0, 50);
      this.persist();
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
        this.logActivity(`Project moved to ${stage}`, 'Project', p.name);
        this.persist();
      }
    },

    // used by EmailAgentView; refreshes OAuth connection state from the integrations catalog
    async refreshOAuthStatus() {
      return this.refreshIntegrations();
    },

    async refreshIntegrations() {
      try {
        const res = await fetch('/api/integrations/catalog');
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.apps)) {
            this.integrationsCatalog = data.apps;
          }
          this.oauthStatus = {
            googleOAuthConfigured: Boolean(data.googleOAuthConfigured),
            microsoftOAuthConfigured: Boolean(data.microsoftOAuthConfigured),
            connected: {
              google: data.apps?.some((a) => a.id === 'gmail' && a.connected) || false,
              microsoft: data.apps?.some((a) => a.id === 'outlook' && a.connected) || false
            }
          };
        }
      } catch {
        /* offline */
      }
    },

    saveBriefToLibrary({ analysis, requestText, clientName = 'Client' }) {
      const entry = {
        id: `brief-${Date.now()}`,
        title: analysis?.brief?.projectTitle || 'Untitled Brief',
        clientName,
        requestText,
        analysis,
        createdAt: new Date().toISOString()
      };
      this.briefs.unshift(entry);

      if (clientName && clientName !== 'Client') {
        this.upsertClient({ name: clientName });
      }

      if (this.automations.find((a) => a.id === 'auto-rag-index')?.enabled) {
        const briefText = [
          entry.title,
          analysis.brief?.summary || '',
          ...(analysis.confirmed || []).map((c) => `${c.point}: "${c.quote}"`)
        ].join('\n');
        this.ragChunks.push(
          ...chunkDocument({
            docId: entry.id,
            title: `Brief: ${entry.title}`,
            text: briefText,
            sourceType: 'brief'
          })
        );
      }

      this.logActivity(`Saved project brief: ${entry.title}`, 'BriefReady');
      this.persist();
      return entry;
    },

    upsertClient({ name, email = '', company = '', notes = '' }) {
      const clean = String(name || '').trim();
      if (!clean) return null;
      const existing = this.clients.find((c) => c.name.toLowerCase() === clean.toLowerCase());
      if (existing) {
        if (email) existing.email = email;
        if (company) existing.company = company;
        if (notes) existing.notes = notes;
        this.persist();
        return existing;
      }
      const created = {
        id: `cli-${Date.now()}`,
        name: clean,
        email,
        company,
        notes,
        createdAt: new Date().toISOString()
      };
      this.clients.unshift(created);
      this.logActivity(`Added client: ${clean}`, 'Clients');
      this.persist();
      return created;
    },

    removeClient(id) {
      this.clients = this.clients.filter((c) => c.id !== id);
      this.persist();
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
      this.upsertClient({ name: clientName || 'Client' });

      const briefText = [
        data.project.name,
        analysis.brief?.summary || '',
        ...(analysis.confirmed || []).map((c) => `${c.point}: "${c.quote}"`),
        ...(analysis.brief?.deliverables || []).map((d) => `Deliverable: ${d.title} - ${d.task || ''}`)
      ].join('\n');
      this.ragChunks.push(
        ...chunkDocument({
          docId: `brief-${data.project.id}`,
          title: `Brief: ${data.project.name}`,
          text: briefText,
          sourceType: 'brief',
          projectId: data.project.id
        })
      );

      this.logActivity(`Created project "${data.project.name}" with ${data.tasks.length} tasks`, 'Projects');
      this.persist();
      return data;
    },

    addTask(task) {
      const item = {
        id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        projectId: task.projectId || this.selectedProject?.id || null,
        title: task.title,
        description: task.description || '',
        assignee: task.assignee || 'Unassigned',
        priority: task.priority || 'medium',
        status: task.status || 'To Do',
        startDate: task.startDate || new Date().toISOString().slice(0, 10),
        dueDate: task.dueDate || new Date(Date.now() + 5 * 24 * 3600 * 1000).toISOString().slice(0, 10),
        estimatedHours: Number(task.estimatedHours) || 4,
        dependsOnTaskIds: task.dependsOnTaskIds || [],
        evidenceQuote: task.evidenceQuote || null,
        subtasks: task.subtasks || [],
        createdAt: new Date().toISOString()
      };
      this.tasks.unshift(item);
      this.logActivity(`Added task: ${item.title}`, 'Tasks');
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
      this.logActivity(`Created invoice ${inv.id} ($${inv.amount})`, 'Billing');
      this.persist();
      return inv;
    },

    markInvoicePaid(invoiceId) {
      const inv = this.invoices.find((i) => i.id === invoiceId);
      if (inv) {
        inv.status = 'Paid';
        if (inv.projectId) this.setProjectStage(inv.projectId, 'Project Completion');
        this.logActivity(`Marked invoice ${inv.id} as Paid`, 'Billing');
        this.persist();
      }
    },

    addEmailToWorkspace(email) {
      const entry = {
        id: `email-${Date.now()}`,
        provider: email.provider || 'workspace',
        folder: email.folder || 'inbox',
        important: Boolean(email.important),
        replied: email.folder === 'sent',
        from: email.from || 'client@example.com',
        to: email.to || 'me@studio.dev',
        subject: email.subject || 'Client Request',
        date: new Date().toISOString(),
        body: email.body || ''
      };
      this.emails.unshift(entry);
      this.logActivity(`Email ${entry.folder === 'sent' ? 'approved/sent' : 'imported'}: ${entry.subject}`, 'Email');
      this.persist();
      return entry;
    },

    addChatThread({ platform = 'Slack', channel = '#client-project', sender = 'Client', text }) {
      const item = {
        id: `msg-${Date.now()}`,
        platform,
        channel,
        sender,
        text,
        resolved: false,
        analysis: null,
        createdAt: new Date().toISOString()
      };
      this.messages.unshift(item);
      this.logActivity(`Added ${platform} conversation in ${channel}`, 'Messages');
      this.persist();
      return item;
    },

    addFollowUp({ client = 'Client', topic, dueDate, channel = 'Email' }) {
      const item = {
        id: `fu-${Date.now()}`,
        client,
        topic,
        channel,
        dueDate: dueDate || new Date(Date.now() + 2 * 24 * 3600 * 1000).toISOString().slice(0, 10),
        done: false,
        createdAt: new Date().toISOString()
      };
      this.followUps.unshift(item);
      this.logActivity(`Scheduled follow-up for ${client}`, 'Follow-ups');
      this.persist();
      return item;
    },

    toggleFollowUp(id) {
      const item = this.followUps.find((f) => f.id === id);
      if (item) {
        item.done = !item.done;
        this.persist();
      }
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
        hangoutLink: ev.hangoutLink || '',
        meetFallbackUrl: ev.meetFallbackUrl || '',
        htmlLink: ev.htmlLink || '',
        prefillUrl: ev.prefillUrl || ''
      };
      this.calendarEvents.push(item);
      this.logActivity(`Scheduled calendar event: ${item.title}`, 'Calendar');
      this.persist();
      return item;
    },

    removeCalendarEvent(id) {
      this.calendarEvents = this.calendarEvents.filter((e) => e.id !== id);
      this.persist();
    },

    saveMeetingSummary(summaryObj) {
      this.meetings.unshift(summaryObj);
      if (this.automations.find((a) => a.id === 'auto-rag-index')?.enabled) {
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
      }
      this.logActivity(`Summarized meeting: ${summaryObj.title}`, 'Meetings');
      this.persist();
    },

    addUploadedDocument({ document, chunks }) {
      this.documents.unshift(document);
      this.ragChunks.push(...chunks);
      this.logActivity(`Uploaded & indexed document: ${document.title}`, 'Documents');
      this.persist();
    },

    removeDocument(docId) {
      this.documents = this.documents.filter((d) => d.id !== docId);
      this.ragChunks = this.ragChunks.filter((c) => c.docId !== docId);
      this.persist();
    },

    toggleAutomation(id) {
      const a = this.automations.find((x) => x.id === id);
      if (a) {
        a.enabled = !a.enabled;
        this.persist();
      }
    },

    async fetchAuthSession() {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          this.authUser = data.user || null;
          this.authGoogleConfigured = Boolean(data.googleOAuthConfigured);
          if (this.authUser) this.onAuthenticated();
        }
      } catch {
        /* ignore offline */
      }
    },

    async signUp({ fullName, email, password, confirmPassword, agreedTerms }) {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, password, confirmPassword, agreedTerms })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Account creation failed.');
      this.authUser = data.user;
      this.logActivity(`Created account: ${data.user.email}`, 'Auth');
      this.onAuthenticated();
      return data.user;
    },

    async signIn({ email, password, rememberMe = false }) {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, rememberMe })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Invalid email or password.');
      this.authUser = data.user;
      this.logActivity(`Signed in: ${data.user.email}`, 'Auth');
      this.onAuthenticated();
      return data.user;
    },

    async resetPassword({ email, newPassword }) {
      const res = await fetch('/api/auth/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, newPassword })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Password reset failed.');
      return data;
    },

    async signInWithGoogleToken(accessToken) {
      const res = await fetch('/api/auth/google-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessToken })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Google authentication failed.');
      this.authUser = data.user;
      this.logActivity(`Authenticated with Google: ${data.user.email}`, 'Auth');
      this.onAuthenticated();
      return data.user;
    },

    async signOut() {
      try {
        await fetch('/api/auth/logout', { method: 'POST' });
      } catch {
        /* ignore */
      }
      this.authUser = null;
      this.cloudEnabled = false;
      this.cloudStatus = 'off';
      clearTimeout(syncTimer);
      syncedSigs = new Map();
      // clear synced data from this device so the next person on it sees nothing
      for (const col of SYNC_COLLECTIONS) this[col] = [];
      this.selectedProjectId = null;
      saveState(this);
    }
  }
});
