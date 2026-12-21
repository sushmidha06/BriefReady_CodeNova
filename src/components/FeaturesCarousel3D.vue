<template>
  <section
    id="features-showcase"
    class="relative overflow-hidden border-b border-white/10 bg-[#030407] py-16 lg:py-24 select-none"
    style="background-image: linear-gradient(to right, rgba(255, 255, 255, 0.045) 1px, transparent 1px); background-size: 96px 100%;"
  >
    <!-- Ambient Cobalt & Midnight glow matching BriefReady Hero -->
    <div
      class="pointer-events-none absolute -left-32 top-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full bg-[#1558C9]/18 blur-[140px]"
    ></div>
    <div
      class="pointer-events-none absolute right-[-8%] top-12 w-[360px] h-[360px] rounded-full bg-[#BFE268]/7 blur-[130px]"
    ></div>

    <div class="max-w-7xl mx-auto px-4 sm:px-6 relative z-10 space-y-8">
      <!-- Top Minimal Header Bar (matching reference layout) -->
      <div class="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div class="flex items-center gap-3">
          <span class="h-[1px] w-7 bg-[#BFE268]"></span>
          <span class="text-[11px] font-mono-code uppercase tracking-[0.24em] text-[#93A0C0]">
            01 • Platform Capabilities
          </span>
        </div>

        <div class="flex items-center gap-4">
          <span class="text-[11px] font-mono-code uppercase tracking-[0.2em] text-[#7D8FB8] hidden sm:inline">
            Drag or Click Panel ↗
          </span>
          <div class="inline-flex items-center gap-1.5">
            <button
              type="button"
              @click="stepCarousel(-1)"
              class="p-2 rounded-full border border-white/15 bg-[#070B16] text-[#B8C7E8] hover:border-[#BFE268] hover:text-[#BFE268] transition-colors"
              aria-label="Previous feature panel"
            >
              <ChevronLeft class="w-4 h-4" />
            </button>
            <button
              type="button"
              @click="stepCarousel(1)"
              class="p-2 rounded-full border border-white/15 bg-[#070B16] text-[#B8C7E8] hover:border-[#BFE268] hover:text-[#BFE268] transition-colors"
              aria-label="Next feature panel"
            >
              <ChevronRight class="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <!-- Main Split Stage: Active Feature Narrative Left + Curved 3D Cylinder Right -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <!-- Left Active Feature Copy -->
        <div class="lg:col-span-4 space-y-5 z-20">
          <div class="text-[11px] font-mono-code uppercase tracking-[0.22em] text-[#93B8FF]">
            {{ String(activeIndex + 1).padStart(2, '0') }} / {{ String(features.length).padStart(2, '0') }} — {{ activeFeature.eyebrow }}
          </div>

          <h2 class="text-3xl sm:text-4xl font-grotesk font-bold uppercase leading-[1.02] tracking-tight text-white">
            {{ activeFeature.titleTop }}
            <span class="block text-[#BFE268]">{{ activeFeature.titleBottom }}</span>
          </h2>

          <div class="text-[11px] font-mono-code uppercase tracking-[0.18em] text-[#7D8FB8]">
            {{ activeFeature.metricTag }}
          </div>

          <p class="text-sm text-[#B2C0E0] leading-relaxed min-h-[5.25rem]">
            {{ activeFeature.description }}
          </p>

          <div class="pt-2 flex flex-wrap items-center gap-5">
            <button
              type="button"
              @click="$emit('openFeature', activeFeature.module)"
              class="group inline-flex items-center gap-2 text-xs font-mono-code uppercase tracking-[0.2em] text-white border-b border-[#BFE268] pb-1 hover:text-[#BFE268] transition-colors"
            >
              {{ activeFeature.ctaLabel }}
              <ArrowUpRight class="w-4 h-4 text-[#BFE268] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>
          </div>

          <!-- Quick Dot / Pill Index -->
          <div class="flex flex-wrap gap-1.5 pt-3">
            <button
              v-for="(f, idx) in features"
              :key="f.id"
              type="button"
              @click="spinToIndex(idx)"
              class="h-1.5 rounded-full transition-all"
              :class="idx === activeIndex ? 'w-7 bg-[#BFE268]' : 'w-2 bg-white/20 hover:bg-white/40'"
              :aria-label="`Show ${f.titleTop} ${f.titleBottom}`"
            ></button>
          </div>
        </div>

        <!-- Right 3D Curved Cylindrical Carousel Stage -->
        <div class="lg:col-span-8 relative">
          <div
            ref="stageRef"
            @pointerdown="onPointerDown"
            @pointermove="onPointerMove"
            @pointerup="onPointerUp"
            @pointercancel="onPointerUp"
            @wheel="onWheel"
            class="relative h-[380px] sm:h-[430px] w-full flex items-center justify-center overflow-hidden cursor-grab active:cursor-grabbing touch-pan-y"
            style="perspective: 1450px;"
          >
            <!-- Rotating 3D Cylinder Ring -->
            <div
              class="relative w-[240px] sm:w-[270px] h-[330px] sm:h-[365px]"
              :class="{ 'transition-transform duration-500 ease-out': !isDragging }"
              :style="{
                transformStyle: 'preserve-3d',
                transform: `translateZ(-${radius}px) rotateY(${rotationY}deg)`
              }"
            >
              <div
                v-for="(feat, idx) in features"
                :key="feat.id"
                @click="handlePanelClick(idx)"
                class="absolute inset-0 p-5 sm:p-6 flex flex-col justify-between overflow-hidden cursor-pointer border"
                :style="{
                  transform: `rotateY(${idx * stepAngle}deg) translateZ(${radius}px)`,
                  backfaceVisibility: 'hidden',
                  ...panelSurfaceStyle(feat.theme)
                }"
              >
                <!-- Subtle vertical grid & dot overlay matching the reference showcase -->
                <div
                  class="pointer-events-none absolute inset-0"
                  :style="panelPatternStyle(feat.theme)"
                ></div>

                <!-- Panel Headline: Solid Top + Bold Outlined Bottom -->
                <div class="relative z-10 space-y-0.5">
                  <div
                    class="font-grotesk font-extrabold text-xl sm:text-2xl uppercase leading-[1.02] tracking-tight"
                    :class="feat.theme === 'lime' ? 'text-[#030407]' : 'text-white'"
                  >
                    {{ feat.titleTop }}
                  </div>
                  <div
                    class="font-grotesk font-extrabold text-2xl sm:text-[1.75rem] uppercase leading-[0.98] tracking-tight"
                    :style="outlineTitleStyle(feat.theme)"
                  >
                    {{ feat.titleBottom }}
                  </div>
                </div>

                <!-- Middle Brief Badge / Tag -->
                <div class="relative z-10 my-auto pt-4">
                  <span
                    class="inline-block px-2.5 py-1 text-[10px] font-mono-code uppercase tracking-[0.16em] border"
                    :class="
                      feat.theme === 'lime'
                        ? 'border-[#030407]/40 text-[#030407] bg-[#030407]/5'
                        : feat.theme === 'cobalt'
                          ? 'border-[#BFE268]/60 text-[#BFE268] bg-[#030407]/30'
                          : 'border-[#1558C9]/70 text-[#93B8FF] bg-[#1558C9]/15'
                    "
                  >
                    {{ feat.metricTag }}
                  </span>
                </div>

                <!-- Panel Footer Caption -->
                <div
                  class="relative z-10 pt-3 border-t text-[10px] font-mono-code uppercase tracking-[0.15em]"
                  :class="
                    feat.theme === 'lime'
                      ? 'border-[#030407]/25 text-[#030407]/85'
                      : 'border-white/20 text-white/80'
                  "
                >
                  <div>{{ String(idx + 1).padStart(2, '0') }} • {{ feat.eyebrow }}</div>
                  <div class="mt-0.5 opacity-80">{{ feat.shortSub }}</div>
                </div>
              </div>
            </div>

            <!-- Signature Floating Circular OPEN Button on the Right Edge -->
            <button
              type="button"
              @click="$emit('openFeature', activeFeature.module)"
              class="hidden sm:flex absolute right-4 md:right-8 top-1/2 -translate-y-1/2 z-30 w-20 h-20 rounded-full border border-[#BFE268] bg-[#080C18]/90 text-[#BFE268] hover:bg-[#BFE268] hover:text-[#030407] text-[11px] font-mono-code font-bold uppercase tracking-[0.2em] items-center justify-center shadow-[0_0_32px_rgba(191, 226, 104,0.22)] transition-all hover:scale-105"
              title="Open selected feature"
            >
              OPEN
            </button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-vue-next';

const emit = defineEmits(['openFeature']);

const features = [
  {
    id: 'adaption-tanglish',
    eyebrow: 'Adaption Tool',
    titleTop: 'Adaption',
    titleBottom: 'Tanglish Model',
    metricTag: 'LoRA + Quote Guard',
    shortSub: 'shared/llm.js • Zod Verified',
    description:
      'Adaptive Data cleans & fine-tunes a Tanglish + English LoRA model hosted on Together AI, routed through shared/llm.js with a free-tier Groq fallback, Zod validation, and Quote Guard.',
    ctaLabel: 'Test Request Analyzer',
    module: 'clarify',
    theme: 'lime'
  },
  {
    id: 'quote-guard',
    eyebrow: 'Core Engine',
    titleTop: 'Evidence',
    titleBottom: 'Quote Guard',
    metricTag: '100% Verbatim Check',
    shortSub: 'Confirmed • Unclear • Missing',
    description:
      'Turns vague client messages into Confirmed, Unclear, and Missing requirements. Every confirmed point is strictly checked against the exact words your client wrote—zero guessing or invented features.',
    ctaLabel: 'Open Request Analyzer',
    module: 'clarify',
    theme: 'cobalt'
  },
  {
    id: 'clarification-hub',
    eyebrow: 'Client Comms',
    titleTop: 'Clarification',
    titleBottom: 'Message Hub',
    metricTag: 'Ask • Reply • Sync',
    shortSub: 'Email • Slack • Discord • WhatsApp',
    description:
      'Groups missing details into one polite clarification message you can customize and send via Gmail, Outlook, Slack, Discord, or copy for WhatsApp. Paste replies to auto-update your brief.',
    ctaLabel: 'Open Clarification Hub',
    module: 'clarification-agent',
    theme: 'cobalt'
  },
  {
    id: 'multimodal',
    eyebrow: 'OCR & Audio',
    titleTop: 'Multimodal',
    titleBottom: 'Brief Intake',
    metricTag: 'Text • Image • PDF • Voice',
    shortSub: 'Tesseract OCR • Scanned PDFs',
    description:
      'Drop WhatsApp or email screenshots, PDFs, scanned PDFs, DOCX, or EML exports alongside voice recordings. Review and edit the extracted text before running BriefReady analysis.',
    ctaLabel: 'Try Multimodal Input',
    module: 'clarify',
    theme: 'midnight'
  },
  {
    id: 'readiness',
    eyebrow: '3D Risk Core',
    titleTop: 'Readiness',
    titleBottom: '& Risk Score',
    metricTag: 'Rule-Based 0–100',
    shortSub: 'Conflicts • Vague Signals',
    description:
      'Calculates a transparent Readiness Score backed by an interactive 3D core orb. Spot unresolved decisions, contradictory requests, vague timelines, and scope-creep red flags before quoting.',
    ctaLabel: 'Inspect Risk & Readiness',
    module: 'readiness',
    theme: 'lime'
  },
  {
    id: 'scope-trace',
    eyebrow: 'Diff & 3D Map',
    titleTop: 'Scope Change',
    titleBottom: '& 3D Trace',
    metricTag: 'Added • Removed • Changed',
    shortSub: '3D Node Traceability Matrix',
    description:
      'Compare revised client messages against your original brief to flag scope expansion, and explore a 3D traceability network linking every confirmed quote to deliverables and tasks.',
    ctaLabel: 'Open Scope Tracker',
    module: 'scope-change',
    theme: 'cobalt'
  },
  {
    id: 'workspace-os',
    eyebrow: 'Freelancer OS',
    titleTop: 'Projects',
    titleBottom: '& Task Flow',
    metricTag: 'Brief → Schedule → Invoice',
    shortSub: 'Tasks • Calendar • RAG Docs',
    description:
      'Convert verified deliverables into tasks, milestones, calendar schedules, meeting action items, and project document knowledge search inside one distraction-free workspace.',
    ctaLabel: 'Open Projects Workspace',
    module: 'projects',
    theme: 'midnight'
  },
  {
    id: 'integrations',
    eyebrow: 'Connected Apps',
    titleTop: '17-App Tool',
    titleBottom: 'Integrations',
    metricTag: 'Verified OAuth & Tokens',
    shortSub: 'Gmail • Slack • GitHub • Notion',
    description:
      'Connect Gmail, Outlook, Google Calendar, Drive, Slack, Discord, GitHub, Notion, Figma, Linear, Jira, Trello, Asana, and more with honest API verification—never simulated.',
    ctaLabel: 'Manage 17 Integrations',
    module: 'integrations',
    theme: 'cobalt'
  }
];

const stepAngle = 360 / features.length;
const virtualIndex = ref(0);
const radius = ref(345);
const isDragging = ref(false);
const dragMoved = ref(false);
let startX = 0;
let startVirtual = 0;

const rotationY = computed(() => -virtualIndex.value * stepAngle);

const activeIndex = computed(() => {
  const len = features.length;
  return ((Math.round(virtualIndex.value) % len) + len) % len;
});

const activeFeature = computed(() => features[activeIndex.value]);

function stepCarousel(delta) {
  virtualIndex.value = Math.round(virtualIndex.value) + delta;
}

function spinToIndex(targetIdx) {
  const len = features.length;
  const current = Math.round(virtualIndex.value);
  const currentMod = ((current % len) + len) % len;
  let diff = targetIdx - currentMod;
  if (diff > len / 2) diff -= len;
  if (diff < -len / 2) diff += len;
  virtualIndex.value = current + diff;
}

function handlePanelClick(idx) {
  if (dragMoved.value) return;
  if (idx === activeIndex.value) {
    emit('openFeature', features[idx].module);
  } else {
    spinToIndex(idx);
  }
}

function onPointerDown(e) {
  isDragging.value = true;
  dragMoved.value = false;
  startX = e.clientX;
  startVirtual = virtualIndex.value;
}

function onPointerMove(e) {
  if (!isDragging.value) return;
  const dx = e.clientX - startX;
  if (Math.abs(dx) > 6) dragMoved.value = true;
  virtualIndex.value = startVirtual - dx / 220;
}

function onPointerUp() {
  if (!isDragging.value) return;
  isDragging.value = false;
  virtualIndex.value = Math.round(virtualIndex.value);
  setTimeout(() => {
    dragMoved.value = false;
  }, 60);
}

function onWheel(e) {
  // Only rotate on horizontal wheel/trackpad gesture so vertical page scrolling stays smooth
  if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 12) {
    e.preventDefault();
    virtualIndex.value += e.deltaX > 0 ? 1 : -1;
  }
}

function updateRadius() {
  radius.value = window.innerWidth < 640 ? 285 : 350;
}

onMounted(() => {
  updateRadius();
  window.addEventListener('resize', updateRadius);
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', updateRadius);
});

function panelSurfaceStyle(theme) {
  if (theme === 'lime') {
    return {
      backgroundColor: '#BFE268',
      borderColor: '#030407'
    };
  }
  if (theme === 'cobalt') {
    return {
      background: 'linear-gradient(155deg, #1558C9 0%, #0D357D 100%)',
      borderColor: 'rgba(191, 226, 104, 0.45)'
    };
  }
  return {
    background: 'linear-gradient(155deg, #090E1C 0%, #030407 100%)',
    borderColor: 'rgba(21, 88, 201, 0.6)'
  };
}

function panelPatternStyle(theme) {
  const dot =
    theme === 'lime'
      ? 'rgba(3, 4, 7, 0.16)'
      : 'rgba(255, 255, 255, 0.14)';
  return {
    backgroundImage: `radial-gradient(${dot} 1px, transparent 1px)`,
    backgroundSize: '12px 12px'
  };
}

function outlineTitleStyle(theme) {
  const strokeColor =
    theme === 'lime'
      ? '#030407'
      : theme === 'cobalt'
        ? '#BFE268'
        : '#4B8BFF';
  return {
    color: 'transparent',
    WebkitTextStroke: `1.5px ${strokeColor}`
  };
}
</script>
