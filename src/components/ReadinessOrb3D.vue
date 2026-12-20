<template>
  <div
    ref="wrapRef"
    class="relative w-full h-[210px] rounded-2xl overflow-hidden bg-[#030407]/90 border border-[#1558C9]/30 cursor-pointer group"
    @pointermove="onMove"
    @pointerleave="onLeave"
    @click="wireframeOnly = !wireframeOnly"
    title="Interactive 3D Readiness Core — click to toggle wireframe"
  >
    <canvas ref="canvasRef" class="w-full h-full block" />
    <div class="pointer-events-none absolute top-3 left-3 flex items-center gap-2">
      <span
        class="px-2.5 py-1 rounded-full text-[10px] font-mono-code uppercase tracking-wider border backdrop-blur-md"
        :class="badgeClass"
      >
        {{ status }}
      </span>
    </div>
    <div class="pointer-events-none absolute bottom-3 left-3 right-3 flex items-end justify-between">
      <div>
        <div class="text-[10px] uppercase tracking-[0.18em] text-[#93A0C0]">3D Readiness Score</div>
        <div class="text-3xl font-grotesk font-bold leading-none mt-0.5" :style="{ color: activeHex }">
          {{ score }}<span class="text-sm text-[#93A0C0] font-normal">/100</span>
        </div>
      </div>
      <span class="text-[10px] text-[#93A0C0]/80 font-mono-code opacity-0 group-hover:opacity-100 transition-opacity">
        Click: Wireframe
      </span>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import * as THREE from 'three';

const props = defineProps({
  score: { type: Number, default: 50 },
  status: { type: String, default: 'Needs Clarification' }
});

const wrapRef = ref(null);
const canvasRef = ref(null);
const wireframeOnly = ref(false);

const activeHex = computed(() => {
  if (props.status === 'Ready to Quote') return '#D4FF24';
  if (props.status === 'High Scope Risk') return '#FF4D6D';
  return '#1558C9';
});

const badgeClass = computed(() => {
  if (props.status === 'Ready to Quote') {
    return 'bg-[#D4FF24]/15 text-[#D4FF24] border-[#D4FF24]/50';
  }
  if (props.status === 'High Scope Risk') {
    return 'bg-[#FF4D6D]/15 text-[#FF6B86] border-[#FF4D6D]/50';
  }
  return 'bg-[#1558C9]/20 text-[#93B8FF] border-[#1558C9]/60';
});

let renderer, scene, camera, animId;
let coreMesh, shellMesh, ringA, ringB, pointLight;
const tilt = { x: 0, y: 0, tx: 0, ty: 0 };

function onMove(e) {
  const r = wrapRef.value?.getBoundingClientRect();
  if (!r) return;
  tilt.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
  tilt.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
}
function onLeave() {
  tilt.tx = 0;
  tilt.ty = 0;
}

function syncColors() {
  if (!coreMesh) return;
  const col = new THREE.Color(activeHex.value);
  coreMesh.material.color.copy(col);
  coreMesh.material.emissive.copy(col);
  shellMesh.material.color.copy(col);
  ringA.material.color.copy(col);
  pointLight.color.copy(col);
}

watch(() => [props.score, props.status], syncColors);
watch(wireframeOnly, (val) => {
  if (coreMesh) coreMesh.material.wireframe = val;
});

onMounted(() => {
  const wrap = wrapRef.value;
  const canvas = canvasRef.value;
  if (!wrap || !canvas) return;

  const w = wrap.clientWidth || 320;
  const h = wrap.clientHeight || 210;

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 50);
  camera.position.set(0.6, 0, 5.2);

  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  scene.add(new THREE.AmbientLight('#1f3264', 1.4));
  pointLight = new THREE.PointLight(activeHex.value, 10, 14);
  pointLight.position.set(2, 2, 3);
  scene.add(pointLight);

  const root = new THREE.Group();
  root.position.x = 0.75;
  scene.add(root);

  coreMesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.92, 1),
    new THREE.MeshStandardMaterial({
      color: activeHex.value,
      emissive: activeHex.value,
      emissiveIntensity: 0.75,
      roughness: 0.2,
      metalness: 0.45
    })
  );
  root.add(coreMesh);

  shellMesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.22, 1),
    new THREE.MeshBasicMaterial({
      color: activeHex.value,
      wireframe: true,
      transparent: true,
      opacity: 0.35
    })
  );
  root.add(shellMesh);

  ringA = new THREE.Mesh(
    new THREE.TorusGeometry(1.52, 0.025, 12, 80),
    new THREE.MeshBasicMaterial({ color: activeHex.value, transparent: true, opacity: 0.85 })
  );
  ringA.rotation.x = 1.1;
  root.add(ringA);

  ringB = new THREE.Mesh(
    new THREE.TorusGeometry(1.75, 0.015, 12, 80),
    new THREE.MeshBasicMaterial({ color: '#1558C9', transparent: true, opacity: 0.6 })
  );
  ringB.rotation.y = 0.9;
  root.add(ringB);

  const clock = new THREE.Clock();
  const loop = () => {
    animId = requestAnimationFrame(loop);
    const t = clock.getElapsedTime();
    const speedFactor = 0.35 + (props.score / 100) * 0.75;

    tilt.x += (tilt.tx - tilt.x) * 0.08;
    tilt.y += (tilt.ty - tilt.y) * 0.08;

    root.rotation.y = t * 0.4 * speedFactor + tilt.x * 0.9;
    root.rotation.x = Math.sin(t * 0.5) * 0.15 + tilt.y * 0.6;
    coreMesh.rotation.z = -t * 0.3;
    ringA.rotation.z = t * 0.7;
    ringB.rotation.x = -t * 0.5;

    renderer.render(scene, camera);
  };
  loop();

  const onResize = () => {
    if (!wrapRef.value || !renderer || !camera) return;
    const nw = wrapRef.value.clientWidth || 320;
    const nh = wrapRef.value.clientHeight || 210;
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  };
  window.addEventListener('resize', onResize);
  wrap._onResize = onResize;
});

onBeforeUnmount(() => {
  if (animId) cancelAnimationFrame(animId);
  if (wrapRef.value?._onResize) window.removeEventListener('resize', wrapRef.value._onResize);
  renderer?.dispose();
});
</script>
