<template>
  <!--
    Static card. The old mouse-driven 3D tilt caused a feedback loop on tall cards
    (tilt moves the card under the cursor -> new tilt -> flicker), so it was removed.
    Props are kept so existing usages keep working.
  -->
  <div class="relative rounded-2xl overflow-hidden" :class="variantClass">
    <slot />
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  accent: { type: String, default: 'cobalt' }, // 'cobalt' | 'lime'
  maxTilt: { type: Number, default: 0 } // unused, kept for compatibility
});

const variantClass = computed(() => (props.accent === 'lime' ? 'glass-panel-lime' : 'glass-panel'));
</script>
