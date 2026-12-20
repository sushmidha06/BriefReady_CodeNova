<template>
  <div class="perspective-1200">
    <div
      ref="cardRef"
      class="relative rounded-2xl transition-transform duration-200 ease-out preserve-3d overflow-hidden"
      :class="variantClass"
      :style="transformStyle"
      @pointermove="onMove"
      @pointerleave="onLeave"
    >
      <!-- Dynamic cobalt/lime cursor sheen -->
      <div
        class="pointer-events-none absolute inset-0 transition-opacity duration-300"
        :style="sheenStyle"
      ></div>
      <div class="relative z-10">
        <slot />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';

const props = defineProps({
  accent: { type: String, default: 'cobalt' }, // 'cobalt' | 'lime'
  maxTilt: { type: Number, default: 6 }
});

const cardRef = ref(null);
const rx = ref(0);
const ry = ref(0);
const gx = ref(50);
const gy = ref(50);
const hovering = ref(false);

const variantClass = computed(() =>
  props.accent === 'lime' ? 'glass-panel-lime' : 'glass-panel'
);

const transformStyle = computed(() => ({
  transform: `rotateX(${rx.value}deg) rotateY(${ry.value}deg) translateZ(0)`
}));

const sheenStyle = computed(() => {
  const color =
    props.accent === 'lime'
      ? 'rgba(191, 226, 104, 0.14)'
      : 'rgba(21, 88, 201, 0.22)';
  return {
    opacity: hovering.value ? 1 : 0,
    background: `radial-gradient(360px circle at ${gx.value}% ${gy.value}%, ${color}, transparent 65%)`
  };
});

function onMove(e) {
  const rect = cardRef.value?.getBoundingClientRect();
  if (!rect) return;
  hovering.value = true;
  const px = (e.clientX - rect.left) / rect.width;
  const py = (e.clientY - rect.top) / rect.height;
  gx.value = Math.round(px * 100);
  gy.value = Math.round(py * 100);
  ry.value = (px - 0.5) * props.maxTilt * 2;
  rx.value = -(py - 0.5) * props.maxTilt * 2;
}

function onLeave() {
  hovering.value = false;
  rx.value = 0;
  ry.value = 0;
}
</script>
