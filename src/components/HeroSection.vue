<template>
  <section id="top" class="relative min-h-screen flex flex-col justify-between overflow-hidden border-b border-white/10 bg-[#030407]">
    <!-- Top Main Page Navigation Bar -->
    <header class="relative z-20 border-b border-white/10 bg-[#030407]/85 backdrop-blur-xl">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div class="flex items-center gap-3">
          <div class="w-9 h-9 rounded-xl bg-[#0B1120] border border-[#1558C9]/60 flex items-center justify-center">
            <span class="w-2.5 h-2.5 rounded-sm bg-[#BFE268] rotate-45 block shadow-[0_0_10px_#BFE268]"></span>
          </div>
          <div class="leading-tight">
            <div class="font-grotesk font-bold tracking-[0.14em] text-sm uppercase text-white">
              BRIEFREADY
            </div>
            <div class="text-[10px] font-mono-code tracking-[0.18em] text-[#7D8FB8] uppercase">
              Team CodeNova
            </div>
          </div>
        </div>

        <nav class="hidden md:flex items-center gap-7 text-xs font-mono-code uppercase tracking-[0.16em] text-[#B8C7E8]">
          <button type="button" @click="$emit('startAnalyse')" class="text-[#BFE268] transition-colors">
            Analyze Request
          </button>
          <button type="button" @click="$emit('openModule', 'clarification-agent')" class="hover:text-[#BFE268] transition-colors">
            Clarifications
          </button>
          <button type="button" @click="$emit('openModule', 'scope-change')" class="hover:text-[#BFE268] transition-colors">
            Scope &amp; Risk
          </button>
          <button type="button" @click="$emit('openModule', 'integrations')" class="hover:text-[#BFE268] transition-colors">
            Integrations
          </button>
        </nav>

        <div class="flex items-center gap-2 sm:gap-3">
          <template v-if="ws.authUser">
            <span class="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1558C9]/20 border border-[#1558C9]/50 text-xs text-[#DCE7FF]">
              <UserCheck class="w-3.5 h-3.5 text-[#BFE268]" />
              {{ ws.authUser.name }}
            </span>
            <button
              type="button"
              @click="ws.signOut()"
              class="px-3 py-2 rounded-full border border-white/15 text-xs text-[#B8C7E8] hover:border-[#FF4D6D]/60 hover:text-[#FFB3C0] transition-colors"
            >
              Sign Out
            </button>
          </template>
          <template v-else>
            <button
              type="button"
              @click="$emit('openAuth', 'login')"
              class="px-3.5 py-2 rounded-full border border-white/15 bg-white/[0.03] text-xs font-medium text-[#DCE7FF] hover:border-[#4B8BFF] hover:text-white transition-colors"
            >
              Sign In
            </button>
            <button
              type="button"
              @click="$emit('openAuth', 'signup')"
              class="hidden sm:inline-flex px-3.5 py-2 rounded-full border border-[#1558C9]/60 bg-[#1558C9]/20 text-xs font-medium text-[#CFE0FF] hover:border-[#BFE268] hover:text-[#BFE268] transition-colors"
            >
              Sign Up
            </button>
          </template>

          <button
            type="button"
            @click="$emit('openModule', 'home')"
            class="lime-btn inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 rounded-full text-[11px] font-bold uppercase tracking-[0.14em]"
          >
            Dashboard
            <ArrowRight class="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </header>

    <!-- Ambient radial electric cobalt backdrop glow -->
    <div
      class="pointer-events-none absolute -top-32 right-[10%] w-[640px] h-[640px] rounded-full bg-[#1558C9]/20 blur-[140px]"
    ></div>
    <div
      class="pointer-events-none absolute bottom-0 left-[-10%] w-[460px] h-[460px] rounded-full bg-[#BFE268]/8 blur-[130px]"
    ></div>

    <div class="flex-1 flex items-center">
      <div class="w-full max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-8 lg:py-8">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <!-- Editorial Left Column -->
          <div class="lg:col-span-6 relative z-10">
            <div class="flex items-center gap-3 mb-6">
              <span class="h-[1px] w-8 bg-[#BFE268]"></span>
              <span class="text-[10px] font-mono-code uppercase tracking-[0.24em] text-[#93A0C0]">
                Adaption Tanglish LLM • Evidence Quote Guard
              </span>
            </div>

            <!-- Editorial Serif Italic + Clean Sans Display Typography -->
            <h1 class="leading-[0.95] tracking-tight">
              <span
                class="font-serif-display italic font-semibold text-6xl sm:text-7xl xl:text-[5.5rem] text-[#BFE268] block drop-shadow-[0_0_28px_rgba(191, 226, 104,0.22)]"
              >
                Clarify
              </span>
              <span class="font-grotesk font-medium text-5xl sm:text-6xl xl:text-7xl text-white block mt-1">
                Every
              </span>
              <span class="font-grotesk font-semibold text-5xl sm:text-6xl xl:text-7xl text-[#4B8BFF] block">
                Requirement
              </span>
            </h1>

            <p class="mt-6 max-w-lg text-sm sm:text-base text-[#A8B4D4] leading-relaxed">
              Turn vague client messages into clear project briefs—separating confirmed facts, unclear wording, and missing decisions with 100% verbatim quote verification.
            </p>

            <!-- Primary Pill CTA + Secondary Action -->
            <div class="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                @click="$emit('startAnalyse')"
                class="lime-btn inline-flex items-center gap-3 px-7 py-3.5 rounded-full text-xs font-bold uppercase tracking-[0.18em]"
              >
                Analyse Request
                <ArrowRight class="w-4 h-4" />
              </button>

              <button
                type="button"
                @click="$emit('tryDemo')"
                class="inline-flex items-center gap-3 px-5 py-3.5 rounded-full border border-white/15 bg-white/[0.03] hover:border-[#1558C9] hover:bg-[#1558C9]/15 text-xs uppercase tracking-[0.18em] text-[#DCE7FF] transition-all"
              >
                <span class="w-6 h-6 rounded-full border border-[#BFE268]/60 flex items-center justify-center text-[#BFE268]">
                  <Play class="w-3 h-3 fill-current" />
                </span>
                Run Live PDF Demo
              </button>
            </div>

            <!-- Bottom KPI Strip -->
            <div class="mt-12 pt-6 border-t border-white/10 grid grid-cols-3 gap-4 max-w-lg">
              <div>
                <div class="font-grotesk text-2xl font-bold text-white">100%</div>
                <div class="text-[10px] uppercase tracking-[0.16em] text-[#93A0C0] mt-1">
                  Verified Quotes
                </div>
              </div>
              <div class="border-l border-white/10 pl-4">
                <div class="font-grotesk text-2xl font-bold text-[#BFE268]">3-State</div>
                <div class="text-[10px] uppercase tracking-[0.16em] text-[#93A0C0] mt-1">
                  Evidence Labels
                </div>
              </div>
              <div class="border-l border-white/10 pl-4">
                <div class="font-grotesk text-2xl font-bold text-[#4B8BFF]">0</div>
                <div class="text-[10px] uppercase tracking-[0.16em] text-[#93A0C0] mt-1">
                  Server Text Stored
                </div>
              </div>
            </div>
          </div>

          <!-- 3D Interactive Sculpture Column -->
          <div class="lg:col-span-6 relative h-[430px] sm:h-[500px]">
            <HeroCanvas3D />
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { defineAsyncComponent } from 'vue';
import { ArrowRight, Play, UserCheck } from 'lucide-vue-next';
import { useWorkspaceStore } from '@/stores/workspaceStore';
const HeroCanvas3D = defineAsyncComponent(() => import('./HeroCanvas3D.vue'));

const ws = useWorkspaceStore();

defineEmits(['tryDemo', 'startAnalyse', 'openModule', 'openAuth']);
</script>
