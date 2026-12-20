import { defineStore } from 'pinia';
import { computeReadinessScore } from '@shared/analyzer.js';

export const PRESET_REQUESTS = [
  {
    id: 'pdf-example',
    label: 'Classic Incomplete Brief (PDF Demo)',
    context: 'Web & Checkout Build',
    text: 'Build a modern website quickly with login and payment.'
  },
  {
    id: 'conflict-example',
    label: 'Conflicting Scope & Creep Signals',
    context: 'E-Commerce Rush',
    text: 'We just need a simple one-page website ASAP by Friday for a tiny budget, but it needs full e-commerce marketplace features, custom 3D product viewer, Stripe payment, admin dashboard, unlimited revisions until we are 100% happy, etc.'
  },
  {
    id: 'saas-mvp',
    label: 'Detailed SaaS MVP + Dependencies',
    context: 'B2B Client Portal',
    text: 'Looking to build a user-friendly SaaS portal with 5 pages, Google OAuth login, Stripe subscriptions, and an analytics dashboard. We will provide our logo and brand guidelines, and host on Vercel. Need it launched by June 15, 2027 with automated email notifications.'
  }
];

export const useBriefStore = defineStore('brief', {
  state: () => ({
    requestText: PRESET_REQUESTS[0].text,
    projectContext: PRESET_REQUESTS[0].context,
    formRenderedAt: Date.now(),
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
  }),

  getters: {
    hasAnalysis: (state) => Boolean(state.analysis),
    readinessScore: (state) => state.analysis?.readiness?.score ?? 0,
    readinessStatus: (state) => state.analysis?.readiness?.status ?? 'Needs Clarification',
    pendingQuestions: (state) =>
      (state.analysis?.questions || []).filter((q) => !q.answered),
    answeredQuestions: (state) =>
      (state.analysis?.questions || []).filter((q) => q.answered)
  },

  actions: {
    loadPreset(preset) {
      this.requestText = preset.text;
      this.projectContext = preset.context;
      this.formRenderedAt = Date.now() - 1000;
      this.errorMessage = '';
    },

    highlightQuote(quoteText) {
      this.activeQuoteHighlight = quoteText;
    },

    clearHighlight() {
      this.activeQuoteHighlight = null;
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
        this.recalculateReadiness();
      }
    },

    updateConfirmedPoint(id, newPoint) {
      if (!this.analysis) return;
      const item = this.analysis.confirmed.find((c) => c.id === id);
      if (item && newPoint.trim()) {
        item.point = newPoint.trim();
        item.userStatus = 'edited';
      }
    },

    promoteUnclearToClarified(id, clarificationAnswer) {
      if (!this.analysis) return;
      const item = this.analysis.unclear.find((u) => u.id === id);
      if (item) {
        item.resolvedValue = clarificationAnswer.trim();
        item.userStatus = clarificationAnswer.trim() ? 'clarified' : 'pending';
        // Also sync matching question if exists
        const q = this.analysis.questions.find((qu) => qu.relatedItemId === id);
        if (q) {
          q.answer = clarificationAnswer.trim();
          q.answered = Boolean(clarificationAnswer.trim());
        }
        this.recalculateReadiness();
      }
    },

    rejectUnclear(id) {
      if (!this.analysis) return;
      const item = this.analysis.unclear.find((u) => u.id === id);
      if (item) {
        item.userStatus = item.userStatus === 'rejected' ? 'pending' : 'rejected';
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

      if (clean && !this.analysis.brief.summary.includes(clean)) {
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
        const res = await fetch('/api/scope-change', {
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
              m.resolvedValue ? `Resolved → ${m.resolvedValue}` : `NOT PROVIDED — ${m.reason}`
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
        ),
        ``,
        `---`,
        `Generated by BriefReady (Team CODENOVA — Sarathy V, Sushmidha M)`
      ];
      return lines.join('\n');
    }
  }
});
