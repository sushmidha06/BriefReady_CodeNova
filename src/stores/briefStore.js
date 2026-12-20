import { defineStore } from 'pinia';
import { buildStructuredBriefFields, computeReadinessScore } from '@shared/analyzer.js';
import { PROJECT_TYPE_LIBRARIES } from '@shared/rules.js';

const DRAFTS_KEY = 'briefready_local_drafts_v1';
const AUTO_SAVE_KEY = 'briefready_autosave_state_v1';
const TEAM_LIB_KEY = 'briefready_team_library_v1';
const FEEDBACK_KEY = 'briefready_feedback_v1';

function safeLoadJson(key, fallback) {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeSaveJson(key, val) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, JSON.stringify(val));
    }
  } catch { /* ignore storage quota */ }
}

export const PRESET_REQUESTS = [
  {
    id: 'pdf-example',
    label: 'Classic Incomplete Brief (PDF Demo)',
    context: 'Web & Checkout Build',
    projectType: 'general',
    text: 'Build a modern website quickly with login and payment.'
  },
  {
    id: 'mixed-lang',
    label: 'Mixed-Language (Tanglish / Hinglish)',
    context: 'Regional Chat Request',
    projectType: 'ecommerce',
    text: 'Website pannanum seekiram with login venum and payment integration, design romba nalla irukanum, jaldi quote sollunga.'
  },
  {
    id: 'conflict-example',
    label: 'Conflicting Scope & Creep Signals',
    context: 'E-Commerce Rush',
    projectType: 'ecommerce',
    text: 'We just need a simple one-page website ASAP by Friday for a tiny budget, but it needs full e-commerce marketplace features, custom 3D product viewer, Stripe payment, admin dashboard, unlimited revisions until we are 100% happy, etc.'
  },
  {
    id: 'saas-mvp',
    label: 'Detailed SaaS MVP + Dependencies',
    context: 'B2B Client Portal',
    projectType: 'saas',
    text: 'Looking to build a user-friendly SaaS portal with 5 pages, Google OAuth login, Stripe subscriptions, and an analytics dashboard. We will provide our logo and brand guidelines, and host on Vercel. Need it launched by June 15, 2027 with automated email notifications.'
  }
];

export const useBriefStore = defineStore('brief', {
  state: () => {
    const teamLib = safeLoadJson(TEAM_LIB_KEY, {
      projectType: 'general',
      customVagueTerms: []
    });
    const feedback = safeLoadJson(FEEDBACK_KEY, {
      acceptedCount: 0,
      rejectedCount: 0,
      suppressedRuleIds: []
    });
    const autoState = safeLoadJson(AUTO_SAVE_KEY, {
      enabled: true,
      requestText: '',
      projectContext: '',
      savedAt: null
    });

    return {
      requestText: autoState.enabled && autoState.requestText ? autoState.requestText : PRESET_REQUESTS[0].text,
      projectContext:
        autoState.enabled && autoState.requestText
          ? autoState.projectContext || ''
          : PRESET_REQUESTS[0].context,
      autoSaveEnabled: Boolean(autoState.enabled),
      lastAutoSavedAt: autoState.savedAt || null,
      projectType: teamLib.projectType || 'general',
      customVagueTerms: teamLib.customVagueTerms || [],
      suppressedRuleIds: feedback.suppressedRuleIds || [],
      feedbackStats: {
        acceptedCount: feedback.acceptedCount || 0,
        rejectedCount: feedback.rejectedCount || 0
      },
      savedDrafts: safeLoadJson(DRAFTS_KEY, []),
      formRenderedAt: Date.now() - 1000,
      honeypot: '',
      isLoading: false,
      errorMessage: '',
      analysis: null,
      activeQuoteHighlight: null,
      activeTab: 'classifications',
      scopeChangeResult: null,
      scopeChangeLoading: false,
      scopeChangeError: '',
      updatedClientText:
        'Update: We actually want 6 pages instead of a quick site, with Stripe payment, booking calendar, and launch by May 20, 2027. Drop the old vague timeline.'
    };
  },

  getters: {
    hasAnalysis: (state) => Boolean(state.analysis),
    readinessScore: (state) => state.analysis?.readiness?.score ?? 0,
    readinessStatus: (state) => state.analysis?.readiness?.status ?? 'Needs Clarification',
    pendingQuestions: (state) =>
      (state.analysis?.questions || []).filter((q) => !q.answered),
    answeredQuestions: (state) =>
      (state.analysis?.questions || []).filter((q) => q.answered),
    projectTypeOptions: () => Object.values(PROJECT_TYPE_LIBRARIES)
  },

  actions: {
    loadPreset(preset) {
      this.requestText = preset.text;
      this.projectContext = preset.context;
      if (preset.projectType) {
        this.setProjectType(preset.projectType);
      }
      this.formRenderedAt = Date.now() - 1000;
      this.errorMessage = '';
    },

    setProjectType(type) {
      this.projectType = PROJECT_TYPE_LIBRARIES[type] ? type : 'general';
      safeSaveJson(TEAM_LIB_KEY, {
        projectType: this.projectType,
        customVagueTerms: this.customVagueTerms
      });
    },

    addCustomVagueTerm(term) {
      const clean = String(term || '').trim();
      if (clean.length < 2) return;
      if (!this.customVagueTerms.some((t) => t.toLowerCase() === clean.toLowerCase())) {
        this.customVagueTerms.push(clean);
        safeSaveJson(TEAM_LIB_KEY, {
          projectType: this.projectType,
          customVagueTerms: this.customVagueTerms
        });
      }
    },

    removeCustomVagueTerm(term) {
      this.customVagueTerms = this.customVagueTerms.filter((t) => t !== term);
      safeSaveJson(TEAM_LIB_KEY, {
        projectType: this.projectType,
        customVagueTerms: this.customVagueTerms
      });
    },

    recordLabelFeedback(kind, ruleTag = null) {
      if (kind === 'accepted') {
        this.feedbackStats.acceptedCount += 1;
      } else if (kind === 'rejected') {
        this.feedbackStats.rejectedCount += 1;
        if (ruleTag && !this.suppressedRuleIds.includes(ruleTag)) {
          this.suppressedRuleIds.push(ruleTag);
        }
      }
      safeSaveJson(FEEDBACK_KEY, {
        acceptedCount: this.feedbackStats.acceptedCount,
        rejectedCount: this.feedbackStats.rejectedCount,
        suppressedRuleIds: this.suppressedRuleIds
      });
    },

    resetFeedbackLearning() {
      this.feedbackStats = { acceptedCount: 0, rejectedCount: 0 };
      this.suppressedRuleIds = [];
      safeSaveJson(FEEDBACK_KEY, {
        acceptedCount: 0,
        rejectedCount: 0,
        suppressedRuleIds: []
      });
    },

    saveLocalDraft() {
      const entry = {
        id: `draft-${Date.now()}`,
        title: this.analysis?.brief?.projectTitle || this.projectContext || 'Saved Draft',
        requestText: this.requestText,
        projectContext: this.projectContext,
        projectType: this.projectType,
        analysis: this.analysis,
        savedAt: new Date().toISOString()
      };
      this.savedDrafts = [entry, ...this.savedDrafts].slice(0, 12);
      safeSaveJson(DRAFTS_KEY, this.savedDrafts);
      return entry;
    },

    toggleAutoSave() {
      this.autoSaveEnabled = !this.autoSaveEnabled;
      this.autoSaveActiveDraft();
    },

    autoSaveActiveDraft() {
      const now = this.autoSaveEnabled ? new Date().toISOString() : this.lastAutoSavedAt;
      this.lastAutoSavedAt = now;
      safeSaveJson(AUTO_SAVE_KEY, {
        enabled: this.autoSaveEnabled,
        requestText: this.autoSaveEnabled ? this.requestText : '',
        projectContext: this.autoSaveEnabled ? this.projectContext : '',
        savedAt: now
      });
    },

    loadLocalDraft(draft) {
      this.requestText = draft.requestText;
      this.projectContext = draft.projectContext || '';
      this.projectType = draft.projectType || 'general';
      this.analysis = draft.analysis || null;
      this.activeQuoteHighlight = null;
    },

    deleteLocalDraft(id) {
      this.savedDrafts = this.savedDrafts.filter((d) => d.id !== id);
      safeSaveJson(DRAFTS_KEY, this.savedDrafts);
    },

    highlightQuote(quoteText) {
      this.activeQuoteHighlight = quoteText;
    },

    clearHighlight() {
      this.activeQuoteHighlight = null;
    },

    syncStructuredFields() {
      if (!this.analysis) return;
      this.analysis.brief.structuredFields = buildStructuredBriefFields(
        this.analysis.confirmed,
        this.analysis.unclear,
        this.analysis.missing
      );
    },

    recalculateReadiness() {
      if (!this.analysis) return;
      const acceptedConfirmed = this.analysis.confirmed.filter(
        (c) => c.userStatus !== 'rejected'
      ).length;
      const unresolvedConflicts = this.analysis.conflicts.filter((c) => !c.resolved).length;
      this.analysis.readiness = computeReadinessScore({
        confirmedCount: acceptedConfirmed,
        unclearItems: this.analysis.unclear,
        missingItems: this.analysis.missing,
        conflictsCount: unresolvedConflicts,
        warningsCount: this.analysis.scopeWarnings.length
      });
      this.syncStructuredFields();
    },

    async runAnalysis() {
      this.errorMessage = '';
      if (!this.requestText || this.requestText.trim().length < 8) {
        this.errorMessage = 'Please paste at least 8 characters of a client request.';
        return false;
      }

      this.isLoading = true;
      try {
        const res = await fetch('/api/analyse', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            requestText: this.requestText,
            projectContext: this.projectContext,
            projectType: this.projectType,
            customVagueTerms: this.customVagueTerms,
            suppressedRuleIds: this.suppressedRuleIds,
            honeypot: this.honeypot,
            formRenderedAt: this.formRenderedAt
          })
        });
        const data = await res.json();
        if (!res.ok) {
          this.errorMessage = data.error || 'Analysis failed.';
          return false;
        }
        this.analysis = data;
        this.activeQuoteHighlight = null;
        return true;
      } catch {
        this.errorMessage = 'Could not reach BriefReady API. Ensure the backend server is running.';
        return false;
      } finally {
        this.isLoading = false;
      }
    },

    updateConfirmedStatus(id, status) {
      if (!this.analysis) return;
      const item = this.analysis.confirmed.find((c) => c.id === id);
      if (item) {
        item.userStatus = status;
        this.recordLabelFeedback(status === 'rejected' ? 'rejected' : 'accepted');
        this.recalculateReadiness();
      }
    },

    updateConfirmedPoint(id, newPoint) {
      if (!this.analysis) return;
      const item = this.analysis.confirmed.find((c) => c.id === id);
      if (item && newPoint.trim()) {
        item.point = newPoint.trim();
        item.userStatus = 'edited';
        this.recordLabelFeedback('accepted');
      }
    },

    promoteUnclearToClarified(id, clarificationAnswer) {
      if (!this.analysis) return;
      const item = this.analysis.unclear.find((u) => u.id === id);
      if (item) {
        item.resolvedValue = clarificationAnswer.trim();
        item.userStatus = clarificationAnswer.trim() ? 'clarified' : 'pending';
        if (clarificationAnswer.trim()) this.recordLabelFeedback('accepted');
        const q = this.analysis.questions.find((qu) => qu.relatedItemId === id);
        if (q) {
          q.answer = clarificationAnswer.trim();
          q.answered = Boolean(clarificationAnswer.trim());
        }
        this.recalculateReadiness();
      }
    },

    rejectUnclear(id, suppressRule = false) {
      if (!this.analysis) return;
      const item = this.analysis.unclear.find((u) => u.id === id);
      if (item) {
        item.userStatus = item.userStatus === 'rejected' ? 'pending' : 'rejected';
        if (item.userStatus === 'rejected') {
          this.recordLabelFeedback('rejected', suppressRule ? item.ruleTag : null);
        }
        this.recalculateReadiness();
      }
    },

    resolveMissingDecision(id, answerText, status = 'answered') {
      if (!this.analysis) return;
      const item = this.analysis.missing.find((m) => m.id === id);
      if (item) {
        item.resolvedValue = answerText.trim();
        item.userStatus =
          status === 'not_applicable'
            ? 'not_applicable'
            : answerText.trim()
              ? 'answered'
              : 'missing';

        const q = this.analysis.questions.find((qu) => qu.relatedItemId === id);
        if (q) {
          q.answer = answerText.trim();
          q.answered = item.userStatus !== 'missing';
        }
        this.recalculateReadiness();
      }
    },

    answerQuestion(questionId, answerText) {
      if (!this.analysis) return;
      const q = this.analysis.questions.find((item) => item.id === questionId);
      if (!q) return;

      const clean = answerText.trim();
      q.answer = clean;
      q.answered = Boolean(clean);

      if (q.relatedItemId) {
        const unclearItem = this.analysis.unclear.find((u) => u.id === q.relatedItemId);
        if (unclearItem) {
          unclearItem.resolvedValue = clean;
          unclearItem.userStatus = clean ? 'clarified' : 'pending';
        }
        const missingItem = this.analysis.missing.find((m) => m.id === q.relatedItemId);
        if (missingItem) {
          missingItem.resolvedValue = clean;
          missingItem.userStatus = clean ? 'answered' : 'missing';
        }
        const conflictItem = this.analysis.conflicts.find((c) => c.id === q.relatedItemId);
        if (conflictItem) {
          conflictItem.resolved = Boolean(clean);
        }
      }

      if (clean && !this.analysis.brief.deliverables.some((d) => d.title.includes(clean))) {
        this.analysis.brief.deliverables.push({
          id: `del-clarified-${q.id}`,
          title: `Clarified (${q.impactArea}): ${clean}`,
          done: false,
          task: `Implement agreed specification: ${clean}`,
          acceptanceCheck: `Client confirms "${clean}" matches expectations`
        });
      }

      this.recalculateReadiness();
    },

    applyClientReplyUpdates({ matchedAnswers = [], newDeliverables = [] } = {}) {
      if (!this.analysis) return null;
      const previousScore = this.readinessScore;
      let appliedCount = 0;
      let addedDeliverablesCount = 0;

      for (const match of matchedAnswers) {
        if (match.questionId && String(match.extractedAnswer || '').trim()) {
          this.answerQuestion(match.questionId, String(match.extractedAnswer).trim());
          appliedCount += 1;
        }
      }

      for (const del of newDeliverables) {
        if (!del.title || !del.quote) continue;
        const already = this.analysis.brief.deliverables.some(
          (d) => d.title.toLowerCase() === del.title.toLowerCase()
        );
        if (!already) {
          this.analysis.brief.deliverables.push({
            id: del.id || `del-reply-${Date.now()}-${addedDeliverablesCount}`,
            title: del.title,
            done: false,
            task: del.task || `Implement ${del.title}`,
            quote: del.quote,
            acceptanceCheck: del.acceptanceCheck || `Verified in client reply: "${del.quote}"`
          });
          addedDeliverablesCount += 1;
        }
        const inConfirmed = this.analysis.confirmed.some(
          (c) => c.point.toLowerCase() === del.title.toLowerCase()
        );
        if (!inConfirmed) {
          this.analysis.confirmed.push({
            id: `conf-reply-${Date.now()}-${addedDeliverablesCount}`,
            point: del.title,
            category: 'Scope (Client Reply)',
            quote: del.quote,
            verified: true,
            userStatus: 'accepted'
          });
        }
      }

      this.recalculateReadiness();
      return {
        previousScore,
        newScore: this.readinessScore,
        appliedCount,
        addedDeliverablesCount
      };
    },

    toggleConflictResolved(conflictId) {
      if (!this.analysis) return;
      const item = this.analysis.conflicts.find((c) => c.id === conflictId);
      if (item) {
        item.resolved = !item.resolved;
        this.recalculateReadiness();
      }
    },

    toggleDeliverable(id) {
      if (!this.analysis) return;
      const del = this.analysis.brief.deliverables.find((d) => d.id === id);
      if (del) del.done = !del.done;
    },

    addDeliverable(title, task = '', acceptanceCheck = '') {
      if (!this.analysis || !title.trim()) return;
      this.analysis.brief.deliverables.push({
        id: `del-custom-${Date.now()}`,
        title: title.trim(),
        done: false,
        task: task.trim() || `Build and verify: ${title.trim()}`,
        acceptanceCheck: acceptanceCheck.trim() || 'Reviewed and signed off by client'
      });
    },

    removeDeliverable(id) {
      if (!this.analysis) return;
      this.analysis.brief.deliverables = this.analysis.brief.deliverables.filter((d) => d.id !== id);
    },

    async runScopeChange() {
      this.scopeChangeError = '';
      if (!this.updatedClientText || this.updatedClientText.trim().length < 4) {
        this.scopeChangeError = 'Paste an updated client reply or revised message to compare.';
        return;
      }
      this.scopeChangeLoading = true;
      try {
        const res = await fetch('/api/compare', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            originalRequest: this.requestText,
            updatedRequest: this.updatedClientText
          })
        });
        const data = await res.json();
        if (!res.ok) {
          this.scopeChangeError = data.error || 'Scope comparison failed.';
          return;
        }
        this.scopeChangeResult = data;
      } catch {
        this.scopeChangeError = 'Network error running scope-change tracker.';
      } finally {
        this.scopeChangeLoading = false;
      }
    },

    buildClientAnswerLink() {
      if (!this.analysis || typeof window === 'undefined') return '';
      const payload = {
        title: this.analysis.brief.projectTitle,
        confirmed: this.analysis.confirmed
          .filter((c) => c.userStatus !== 'rejected')
          .map((c) => ({ point: c.point, quote: c.quote })),
        questions: this.analysis.questions.map((q) => ({
          id: q.id,
          question: q.question,
          impactArea: q.impactArea,
          quickOptions: q.quickOptions || [],
          answer: q.answer || ''
        }))
      };
      const json = JSON.stringify(payload);
      const encoded = btoa(unescape(encodeURIComponent(json)))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
      return `${window.location.origin}${window.location.pathname}?clientMode=1&brief=${encoded}`;
    },

    buildMarkdownExport() {
      if (!this.analysis) return '';
      const a = this.analysis;
      const lines = [
        `# ${a.brief.projectTitle}`,
        ``,
        `**Readiness Status:** ${a.readiness.status} (${a.readiness.score}/100)`,
        `**Quote Integrity:** ${a.quoteGuard.verifiedCount}/${a.quoteGuard.totalQuotesChecked} evidence quotes verified`,
        ``,
        `## Project Summary`,
        a.brief.summary,
        ``,
        `## Structured Brief Details`,
        ...(a.brief.structuredFields || []).map((f) => `- **${f.label}:** ${f.value}`),
        ``,
        `## Confirmed Requirements (Evidence-Backed)`,
        ...a.confirmed
          .filter((c) => c.userStatus !== 'rejected')
          .map((c) => `- **${c.point}** — Evidence: \`"${c.quote}"\``),
        ``,
        `## Unclear Wording Requiring Clarification`,
        ...a.unclear.map(
          (u) =>
            `- **${u.point}** (\`"${u.quote}"\`): ${u.reason}${
              u.resolvedValue ? ` → **Clarified:** ${u.resolvedValue}` : ''
            }`
        ),
        ``,
        `## Missing Planning Decisions`,
        ...a.missing.map(
          (m) =>
            `- [${m.impact.toUpperCase()}] **${m.decision}**: ${
              m.resolvedValue ? `Resolved → ${m.resolvedValue}` : `To be confirmed — ${m.reason}`
            }`
        ),
        ``,
        `## Deliverables & Traceability Checklist`,
        ...a.brief.deliverables.map(
          (d) =>
            `- [${d.done ? 'x' : ' '}] **${d.title}**${d.task ? ` | Task: ${d.task}` : ''}${
              d.acceptanceCheck ? ` | Check: ${d.acceptanceCheck}` : ''
            }`
        ),
        ``,
        `## Prioritised Clarification Questions`,
        ...a.questions.map(
          (q, idx) =>
            `${idx + 1}. [${q.priority.toUpperCase()} / ${q.impactArea}] ${q.question}${
              q.answer ? `\n   - **Answer:** ${q.answer}` : ''
            }`
        ),
        ``,
        `## Client Dependencies`,
        ...a.dependencies.map(
          (dep) => `- **${dep.dependency}** (Owner: ${dep.owner}) — ${dep.deadlineCondition}`
        )
      ];
      return lines.join('\n');
    },

    buildNotionExport() {
      if (!this.analysis) return '';
      const a = this.analysis;
      return [
        `# 📋 ${a.brief.projectTitle}`,
        `> **Readiness:** ${a.readiness.status} (${a.readiness.score}/100) • **Verified Quotes:** ${a.quoteGuard.verifiedCount}/${a.quoteGuard.totalQuotesChecked}`,
        ``,
        `## Key Specs`,
        ...(a.brief.structuredFields || []).map((f) => `- **${f.label}:** ${f.value}`),
        ``,
        `## ✅ Confirmed Scope`,
        ...a.confirmed
          .filter((c) => c.userStatus !== 'rejected')
          .map((c) => `- [x] **${c.point}** — _"${c.quote}"_`),
        ``,
        `## 📦 Deliverables Backlog`,
        ...a.brief.deliverables.map(
          (d) => `- [${d.done ? 'x' : ' '}] **${d.title}**\n  - Task: ${d.task || 'TBD'}\n  - Acceptance: ${d.acceptanceCheck || 'TBD'}`
        ),
        ``,
        `## ❓ Open Client Questions`,
        ...a.questions.map((q) => `- [ ] **[${q.impactArea}]** ${q.question}${q.answer ? ` → **${q.answer}**` : ''}`)
      ].join('\n');
    },

    buildTrelloJsonExport() {
      if (!this.analysis) return '';
      const a = this.analysis;
      return JSON.stringify(
        {
          boardName: `BriefReady — ${a.brief.projectTitle}`,
          lists: [
            {
              name: 'Confirmed Deliverables (To Do)',
              cards: a.brief.deliverables.map((d) => ({
                name: d.title,
                desc: `Task: ${d.task || ''}\nAcceptance: ${d.acceptanceCheck || ''}${d.quote ? `\nSource Quote: "${d.quote}"` : ''}`,
                closed: d.done
              }))
            },
            {
              name: 'Client Clarifications Needed',
              cards: a.questions
                .filter((q) => !q.answered)
                .map((q) => ({
                  name: `[${q.priority.toUpperCase()} / ${q.impactArea}] ${q.question}`,
                  desc: q.quickOptions?.length ? `Suggested options: ${q.quickOptions.join(', ')}` : ''
                }))
            },
            {
              name: 'Client Dependencies',
              cards: a.dependencies.map((dep) => ({
                name: `${dep.dependency} (${dep.owner})`,
                desc: dep.deadlineCondition
              }))
            }
          ]
        },
        null,
        2
      );
    },

    buildProposalExport() {
      if (!this.analysis) return '';
      const a = this.analysis;
      return [
        `PROJECT PROPOSAL & SCOPE BRIEF`,
        `Project: ${a.brief.projectTitle}`,
        `Readiness Status: ${a.readiness.status} (${a.readiness.score}/100)`,
        ``,
        `1. EXECUTIVE SUMMARY`,
        a.brief.summary,
        ``,
        `2. CONFIRMED DELIVERABLES`,
        ...a.brief.deliverables.map((d, i) => `${i + 1}. ${d.title}${d.quote ? ` (Client quote: "${d.quote}")` : ''}`),
        ``,
        `3. PARAMETERS TO BE CONFIRMED BEFORE FINAL QUOTE`,
        ...(a.brief.structuredFields || [])
          .filter((f) => !f.confirmed)
          .map((f) => `- ${f.label}: To be confirmed.`),
        ``,
        `4. CLARIFICATION QUESTIONS`,
        ...a.questions.filter((q) => !q.answered).map((q, i) => `${i + 1}. ${q.question}`),
        ``,
        `5. CLIENT DEPENDENCIES`,
        ...a.dependencies.map((d) => `- ${d.dependency} (${d.owner}): ${d.deadlineCondition}`)
      ].join('\n');
    }
  }
});
