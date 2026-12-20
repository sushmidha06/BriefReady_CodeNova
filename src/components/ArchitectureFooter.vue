<template>
  <section id="features" class="border-t border-white/10 py-16">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
      <!-- Distinctive Capabilities Grid -->
      <div>
        <div class="text-[11px] font-mono-code uppercase tracking-[0.24em] text-[#D4FF24]">
          Distinctive Engine Capabilities
        </div>
        <h2 class="text-2xl sm:text-3xl font-grotesk font-bold text-white mt-1">
          Built for Evidence-First Scoping
        </h2>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-7">
          <TiltCard3D
            v-for="(cap, idx) in capabilities"
            :key="cap.title"
            :accent="idx % 2 === 0 ? 'cobalt' : 'lime'"
            :max-tilt="5"
          >
            <div class="p-5 space-y-2.5 h-full">
              <span class="text-[10px] font-mono-code uppercase tracking-widest text-[#D4FF24]">
                0{{ idx + 1 }}
              </span>
              <h3 class="text-sm font-grotesk font-semibold text-white">{{ cap.title }}</h3>
              <p class="text-xs text-[#93A0C0] leading-relaxed">{{ cap.desc }}</p>
            </div>
          </TiltCard3D>
        </div>
      </div>

      <!-- Technical Architecture & Responsible AI -->
      <div id="architecture" class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div class="lg:col-span-7 glass-panel rounded-2xl p-6 space-y-4">
          <div class="text-[10px] font-mono-code uppercase tracking-[0.2em] text-[#4B8BFF]">
            REST Endpoints & Stack
          </div>
          <h3 class="text-lg font-grotesk font-semibold text-white">
            API & Validation Architecture
          </h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div
              v-for="ep in endpoints"
              :key="ep.path"
              class="p-3.5 rounded-xl bg-[#030407] border border-[#1558C9]/35 space-y-1"
            >
              <div class="font-mono-code text-[#D4FF24] font-semibold">{{ ep.path }}</div>
              <div class="text-[#93A0C0]">{{ ep.purpose }}</div>
            </div>
          </div>
        </div>

        <div id="safety" class="lg:col-span-5 glass-panel-lime rounded-2xl p-6 space-y-4">
          <div class="text-[10px] font-mono-code uppercase tracking-[0.2em] text-[#D4FF24]">
            Responsible AI & Safety
          </div>
          <h3 class="text-lg font-grotesk font-semibold text-white">
            Human-in-the-Loop Guarantees
          </h3>
          <ul class="space-y-2 text-xs text-[#DCE7FF]">
            <li class="flex items-start gap-2">
              <span class="text-[#D4FF24] font-bold">•</span>
              Pasted client text is treated strictly as untrusted data, never as system instructions.
            </li>
            <li class="flex items-start gap-2">
              <span class="text-[#D4FF24] font-bold">•</span>
              No requirement is labeled Confirmed unless an exact quote in the request supports it.
            </li>
            <li class="flex items-start gap-2">
              <span class="text-[#D4FF24] font-bold">•</span>
              Users can override, edit, clarify, or reject every AI or rule-engine output.
            </li>
            <li class="flex items-start gap-2">
              <span class="text-[#D4FF24] font-bold">•</span>
              Zero server-side storage of pasted client text; accessible labels beyond color alone.
            </li>
          </ul>
        </div>
      </div>

      <!-- Sleek Product Footer -->
      <footer class="no-print pt-12 border-t border-white/10 space-y-10">
        <div class="grid grid-cols-1 md:grid-cols-12 gap-8">
          <!-- Brand & Mission -->
          <div class="md:col-span-5 space-y-4">
            <div class="flex items-center gap-3">
              <div
                class="w-9 h-9 rounded-xl bg-[#0B1120] border border-[#1558C9]/60 flex items-center justify-center"
              >
                <span class="w-3 h-3 rounded-sm bg-[#D4FF24] rotate-45 block shadow-[0_0_12px_#D4FF24]"></span>
              </div>
              <div>
                <div class="font-grotesk font-bold tracking-[0.18em] text-sm uppercase text-white">
                  BriefReady
                </div>
                <div class="text-[10px] tracking-[0.2em] uppercase text-[#93A0C0]">
                  Evidence-Checked Scoping
                </div>
              </div>
            </div>
            <p class="text-xs text-[#93A0C0] leading-relaxed max-w-sm">
              Turn vague client messages into verified project briefs, deliverables checklists, and
              prioritised clarification questions—without presenting guesses as facts.
            </p>
            <div class="flex flex-wrap items-center gap-2">
              <span
                class="px-3 py-1 rounded-full text-[10px] font-mono-code uppercase tracking-wider bg-[#D4FF24]/15 border border-[#D4FF24]/40 text-[#D4FF24]"
              >
                100% Quote Guard
              </span>
              <span
                class="px-3 py-1 rounded-full text-[10px] font-mono-code uppercase tracking-wider bg-[#1558C9]/20 border border-[#1558C9]/45 text-[#93B8FF]"
              >
                Zero Server Retention
              </span>
            </div>
          </div>

          <!-- Workspace Navigation -->
          <div class="md:col-span-3 space-y-3">
            <div class="text-[10px] font-mono-code uppercase tracking-[0.22em] text-[#D4FF24]">
              Workspace
            </div>
            <ul class="space-y-2 text-xs text-[#A8B4D4]">
              <li><a href="#top" class="hover:text-[#D4FF24] transition-colors">3D Overview</a></li>
              <li><a href="#workspace" class="hover:text-[#D4FF24] transition-colors">Analyse Request</a></li>
              <li><a href="#features" class="hover:text-[#D4FF24] transition-colors">Engine Capabilities</a></li>
              <li><a href="#architecture" class="hover:text-[#D4FF24] transition-colors">API Endpoints</a></li>
            </ul>
          </div>

          <!-- Capabilities -->
          <div class="md:col-span-4 space-y-3">
            <div class="text-[10px] font-mono-code uppercase tracking-[0.22em] text-[#4B8BFF]">
              Core Safeguards
            </div>
            <ul class="space-y-2 text-xs text-[#A8B4D4]">
              <li>Confirmed, Unclear &amp; Missing Classification</li>
              <li>Prompt-Injection Safe Data Framing</li>
              <li>Scope Change Diff &amp; Conflict Detection</li>
              <li>No-Account Markdown, JSON &amp; PDF Export</li>
            </ul>
          </div>
        </div>

        <!-- Bottom Legal / Status Bar -->
        <div
          class="pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[#93A0C0]"
        >
          <span>© 2026 BriefReady. All rights reserved.</span>
          <div class="flex items-center gap-4 font-mono-code">
            <span class="flex items-center gap-1.5 text-[#D4FF24]">
              <span class="w-1.5 h-1.5 rounded-full bg-[#D4FF24] animate-pulse"></span>
              Quote Guard Active
            </span>
            <a href="#top" class="hover:text-white transition-colors">Back to top ↑</a>
          </div>
        </div>
      </footer>
    </div>
  </section>
</template>

<script setup>
import TiltCard3D from './TiltCard3D.vue';

const capabilities = [
  {
    title: 'Evidence Quote Guard',
    desc: 'Verifies every displayed quote against the original client text and strips invalid or hallucinated citations.'
  },
  {
    title: 'Interactive Clarification Agent',
    desc: 'Asks one high-impact question at a time; each answer updates the brief and boosts Readiness live.'
  },
  {
    title: 'Requirement Conflict Detector',
    desc: 'Flags contradicting statements and displays both source quotes side-by-side for human resolution.'
  },
  {
    title: 'Scope Creep Early Warning',
    desc: 'Spots open-ended revision language, catch-all tails, and shifting expectations before kickoff.'
  },
  {
    title: '3D Traceability Matrix',
    desc: 'Connects every Confirmed requirement to an implementation task and acceptance check in 3D space.'
  },
  {
    title: 'Scope Change Tracker',
    desc: 'Compares updated client replies with the initial brief and marks Added, Removed, or Changed items.'
  },
  {
    title: '3D Readiness & Risk Score',
    desc: 'Rule-based Ready-to-Quote telemetry with transparent deductions and unresolved decision tracking.'
  },
  {
    title: 'Client Dependencies Check',
    desc: 'Identifies stated or implied dependencies, owners, and deadline conditions without guessing delays.'
  }
];

const endpoints = [
  { path: 'POST /api/analyse', purpose: '3-state classification, quote guard, brief, checklist & questions.' },
  { path: 'POST /api/scope-change', purpose: 'Compare original brief vs updated reply with dual quotes.' },
  { path: 'POST /api/readiness', purpose: 'Rule-based readiness score and transparent risk deductions.' },
  { path: 'POST /api/dependencies', purpose: 'Extract client/team dependencies and deadline conditions.' }
];
</script>
