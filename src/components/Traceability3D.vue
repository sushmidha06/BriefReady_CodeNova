<template>
  <div class="relative rounded-2xl overflow-hidden border border-[#1558C9]/35 bg-[#030407]">
    <div
      ref="wrapRef"
      class="w-full h-[380px] cursor-grab active:cursor-grabbing relative"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointerleave="onPointerUp"
    >
      <canvas ref="canvasRef" class="w-full h-full block" />

      <!-- Legend overlay -->
      <div
        class="pointer-events-none absolute top-4 left-4 flex flex-wrap items-center gap-3 px-3.5 py-2 rounded-xl bg-[#030407]/85 border border-[#1558C9]/35 backdrop-blur-md text-[11px]"
      >
        <span class="flex items-center gap-1.5 text-[#93B8FF]">
          <span class="w-2.5 h-2.5 rounded-full bg-[#1558C9]"></span> Confirmed Requirement
        </span>
        <span class="flex items-center gap-1.5 text-[#E4ECFF]">
          <span class="w-2.5 h-2.5 rounded-full bg-[#60A5FA]"></span> Deliverable Task
        </span>
        <span class="flex items-center gap-1.5 text-[#BFE268]">
          <span class="w-2.5 h-2.5 rounded-full bg-[#BFE268]"></span> Acceptance Check
        </span>
      </div>

      <div
        class="pointer-events-none absolute top-4 right-4 px-3 py-1.5 rounded-full bg-[#030407]/85 border border-white/10 text-[10px] uppercase tracking-[0.18em] text-[#93A0C0]"
      >
        Drag to Rotate 3D • Click Node
      </div>

      <!-- Selected Node HUD -->
      <div
        v-if="selectedNode"
        class="absolute bottom-4 left-4 right-4 sm:right-auto sm:max-w-md p-3.5 rounded-xl bg-[#060913]/95 border border-[#BFE268]/45 backdrop-blur-md shadow-2xl"
      >
        <div class="flex items-center justify-between gap-3">
          <span class="text-[10px] font-mono-code uppercase tracking-wider text-[#BFE268]">
            {{ selectedNode.layer }}
          </span>
          <button
            type="button"
            class="text-xs text-[#93A0C0] hover:text-white"
            @click.stop="selectedNode = null"
          >
            Close
          </button>
        </div>
        <div class="text-sm font-semibold text-white mt-1">{{ selectedNode.title }}</div>
        <p v-if="selectedNode.detail" class="text-xs text-[#93A0C0] mt-1 leading-relaxed">
          {{ selectedNode.detail }}
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import * as THREE from 'three';

const props = defineProps({
  deliverables: { type: Array, default: () => [] }
});

const wrapRef = ref(null);
const canvasRef = ref(null);
const selectedNode = ref(null);

let renderer, scene, camera, animId;
let graphGroup;
let interactiveMeshes = [];
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

let dragging = false;
let lastX = 0;
let lastY = 0;
let rotY = 0.25;
let rotX = 0.12;
let movedDist = 0;

function onPointerDown(e) {
  dragging = true;
  movedDist = 0;
  lastX = e.clientX;
  lastY = e.clientY;
}

function onPointerMove(e) {
  if (!dragging) return;
  const dx = e.clientX - lastX;
  const dy = e.clientY - lastY;
  movedDist += Math.abs(dx) + Math.abs(dy);
  rotY += dx * 0.008;
  rotX = Math.max(-0.9, Math.min(0.9, rotX + dy * 0.006));
  lastX = e.clientX;
  lastY = e.clientY;
}

function onPointerUp(e) {
  if (dragging && movedDist < 6 && wrapRef.value && camera) {
    const rect = wrapRef.value.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    const hits = raycaster.intersectObjects(interactiveMeshes, false);
    if (hits.length > 0) {
      selectedNode.value = hits[0].object.userData;
    }
  }
  dragging = false;
}

function rebuildGraph() {
  if (!graphGroup) return;
  while (graphGroup.children.length > 0) {
    graphGroup.remove(graphGroup.children[0]);
  }
  interactiveMeshes = [];

  const items = props.deliverables.slice(0, 8);
  if (items.length === 0) return;

  const spacing = 1.65;
  const startX = -((items.length - 1) * spacing) / 2;

  items.forEach((item, idx) => {
    const x = startX + idx * spacing;
    const zWave = Math.sin(idx * 0.9) * 1.1;

    const reqPos = new THREE.Vector3(x, 1.35, zWave);
    const taskPos = new THREE.Vector3(x, 0, -zWave * 0.6);
    const checkPos = new THREE.Vector3(x, -1.35, zWave);

    const addNode = (pos, color, radius, userData) => {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(radius, 24, 24),
        new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 0.7,
          roughness: 0.25,
          metalness: 0.35
        })
      );
      mesh.position.copy(pos);
      mesh.userData = userData;
      graphGroup.add(mesh);
      interactiveMeshes.push(mesh);
    };

    addNode(reqPos, '#1558C9', 0.24, {
      layer: 'Confirmed Requirement',
      title: item.title,
      detail: item.quote ? `Verified source quote: "${item.quote}"` : 'Approved deliverable item'
    });

    addNode(taskPos, '#60A5FA', 0.2, {
      layer: 'Implementation Task',
      title: item.task || `Build ${item.title}`,
      detail: item.done ? 'Checklist status: Completed' : 'Checklist status: Pending'
    });

    addNode(checkPos, item.done ? '#BFE268' : '#9ED110', 0.22, {
      layer: 'Acceptance Check',
      title: 'Verification Gate',
      detail: item.acceptanceCheck || 'Human sign-off required'
    });

    // Connect Requirement -> Task -> Acceptance Check
    const lineMat = new THREE.LineBasicMaterial({
      color: '#1558C9',
      transparent: true,
      opacity: 0.75
    });
    const lineGeom = new THREE.BufferGeometry().setFromPoints([reqPos, taskPos, checkPos]);
    graphGroup.add(new THREE.Line(lineGeom, lineMat));

    // Horizontal backbone linking adjacent deliverables
    if (idx < items.length - 1) {
      const nx = startX + (idx + 1) * spacing;
      const nz = -Math.sin((idx + 1) * 0.9) * 1.1 * 0.6;
      const bridgeGeom = new THREE.BufferGeometry().setFromPoints([
        taskPos,
        new THREE.Vector3(nx, 0, nz)
      ]);
      graphGroup.add(
        new THREE.Line(
          bridgeGeom,
          new THREE.LineBasicMaterial({ color: '#BFE268', transparent: true, opacity: 0.35 })
        )
      );
    }
  });
}

watch(() => props.deliverables, rebuildGraph, { deep: true });

onMounted(() => {
  const wrap = wrapRef.value;
  const canvas = canvasRef.value;
  if (!wrap || !canvas) return;

  const w = wrap.clientWidth || 720;
  const h = wrap.clientHeight || 380;

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
  camera.position.set(0, 0.3, 8.2);

  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  scene.add(new THREE.AmbientLight('#4a6ab5', 1.4));
  const key = new THREE.DirectionalLight('#ffffff', 1.8);
  key.position.set(4, 6, 6);
  scene.add(key);

  const limeLight = new THREE.PointLight('#BFE268', 8, 16);
  limeLight.position.set(0, -3, 3);
  scene.add(limeLight);

  // Subtle spatial grid floor
  const grid = new THREE.GridHelper(16, 20, '#1558C9', '#0d1b3d');
  grid.position.y = -2.2;
  scene.add(grid);

  graphGroup = new THREE.Group();
  scene.add(graphGroup);
  rebuildGraph();

  const animate = () => {
    animId = requestAnimationFrame(animate);
    if (!dragging) rotY += 0.0025;
    graphGroup.rotation.y += (rotY - graphGroup.rotation.y) * 0.08;
    graphGroup.rotation.x += (rotX - graphGroup.rotation.x) * 0.08;
    renderer.render(scene, camera);
  };
  animate();

  const onResize = () => {
    if (!wrapRef.value || !renderer || !camera) return;
    const nw = wrapRef.value.clientWidth || 720;
    const nh = wrapRef.value.clientHeight || 380;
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
