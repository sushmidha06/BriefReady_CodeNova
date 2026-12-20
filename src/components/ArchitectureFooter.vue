<template>
  <footer class="no-print border-t border-white/10 py-12 bg-[#030407]">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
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
            prioritised clarification questions.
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
            <li><a href="#dashboard" class="hover:text-[#D4FF24] transition-colors">Analysis Board</a></li>
          </ul>
        </div>

        <!-- Core Safeguards -->
        <div class="md:col-span-4 space-y-3">
          <div class="text-[10px] font-mono-code uppercase tracking-[0.22em] text-[#4B8BFF]">
            Core Safeguards
          </div>
          <ul class="space-y-2 text-xs text-[#A8B4D4]">
            <li>Confirmed, Unclear &amp; Missing Classification</li>
            <li>Scope Change Diff &amp; Conflict Detection</li>
            <li>Client Tap-to-Answer Links</li>
            <li>Notion, Trello, Markdown &amp; PDF Export</li>
          </ul>
        </div>
      </div>

      <!-- Bottom Status Bar -->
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
    </div>
  </footer>
</template>
