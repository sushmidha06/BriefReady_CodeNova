<template>
  <div
    ref="containerRef"
    class="relative w-full h-full min-h-[420px] select-none cursor-grab active:cursor-grabbing"
    @pointermove="onPointerMove"
    @pointerleave="onPointerLeave"
    @click="triggerPulse"
  >
    <canvas ref="canvasRef" class="w-full h-full block" />

    <!-- Floating callout labels inspired by the editorial hero composition -->
    <div
      class="pointer-events-none hidden sm:flex items-center gap-2 absolute top-[14%] right-[6%] px-3 py-1.5 rounded-full bg-[#030407]/80 border border-[#1558C9]/50 backdrop-blur-md text-[10px] tracking-[0.2em] uppercase text-[#DCE7FF]"
    >
      <span class="w-1.5 h-1.5 rounded-full bg-[#BFE268] animate-pulse"></span>
      Evidence Quote Guard
    </div>

    <div
      class="pointer-events-none hidden sm:flex items-center gap-2 absolute bottom-[18%] right-[4%] px-3 py-1.5 rounded-full bg-[#030407]/80 border border-[#BFE268]/40 backdrop-blur-md text-[10px] tracking-[0.2em] uppercase text-[#BFE268]"
    >
      <span class="w-1.5 h-1.5 rounded-full bg-[#1558C9]"></span>
      Zero-Guess Brief Core
    </div>
  </div>
</template>

<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue';
import * as THREE from 'three';

const containerRef = ref(null);
const canvasRef = ref(null);

let renderer = null;
let scene = null;
let camera = null;
let animationId = null;
let sculptureGroup = null;
let corePrism = null;
let pulseRing = null;
let particles = null;
let petals = [];
let orbitalNodes = [];

const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
let pulseIntensity = 0;

function onPointerMove(e) {
  const rect = containerRef.value?.getBoundingClientRect();
  if (!rect) return;
  pointer.targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
  pointer.targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
}

function onPointerLeave() {
  pointer.targetX = 0;
  pointer.targetY = 0;
}

function triggerPulse() {
  pulseIntensity = 1;
}

defineExpose({ triggerPulse });

function createPetalMesh(angle, scaleY, tilt) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.75, 0.55, 0.95, 1.85, 0, 2.75);
  shape.bezierCurveTo(-0.95, 1.85, -0.75, 0.55, 0, 0);

  const extrudeSettings = {
    depth: 0.08,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 2,
    bevelSize: 0.05,
    bevelThickness: 0.06
  };

  const geom = new THREE.ExtrudeGeometry(shape, extrudeSettings);
  geom.center();

  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#1558C9'),
    emissive: new THREE.Color('#092766'),
    emissiveIntensity: 0.65,
    roughness: 0.22,
    metalness: 0.35,
    clearcoat: 1.0,
    clearcoatRoughness: 0.14,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide
  });

  const mesh = new THREE.Mesh(geom, mat);
  const pivot = new THREE.Group();
  mesh.position.y = 1.15;
  mesh.rotation.x = tilt;
  mesh.scale.set(1, scaleY, 1);
  pivot.add(mesh);
  pivot.rotation.z = angle;
  pivot.rotation.y = angle * 0.5;
  return { pivot, mesh };
}

onMounted(() => {
  const container = containerRef.value;
  const canvas = canvasRef.value;
  if (!container || !canvas) return;

  const width = container.clientWidth || 560;
  const height = container.clientHeight || 480;

  scene = new THREE.Scene();

  camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
  camera.position.set(0, 0.3, 8.2);

  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance'
  });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;

  // Dramatic studio lighting matching Midnight Black, Electric Cobalt & Acid Lime
  const ambient = new THREE.AmbientLight('#1a2c5a', 1.2);
  scene.add(ambient);

  const cobaltKey = new THREE.DirectionalLight('#3b82f6', 3.4);
  cobaltKey.position.set(5, 6, 5);
  scene.add(cobaltKey);

  const cobaltRim = new THREE.PointLight('#1558C9', 14, 18);
  cobaltRim.position.set(-4.5, -2, 3);
  scene.add(cobaltRim);

  const limeCoreLight = new THREE.PointLight('#BFE268', 12, 12);
  limeCoreLight.position.set(0, 0.4, 2.2);
  scene.add(limeCoreLight);

  sculptureGroup = new THREE.Group();
  scene.add(sculptureGroup);

  // Sculpted Cobalt Lotus Petals cradling the Brief Core
  const petalCount = 7;
  for (let i = 0; i < petalCount; i++) {
    const angle = (i / petalCount) * Math.PI * 2;
    const { pivot, mesh } = createPetalMesh(angle, 0.88 + (i % 2) * 0.16, -0.58 - (i % 2) * 0.15);
    pivot.rotation.x = 0.28;
    sculptureGroup.add(pivot);
    petals.push({ pivot, mesh, baseTilt: mesh.rotation.x, phase: i * 0.7 });
  }

  // Obsidian Outer Core Shell (Midnight Black)
  const obsidianGeom = new THREE.IcosahedronGeometry(1.05, 1);
  const obsidianMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#030407'),
    roughness: 0.12,
    metalness: 0.85,
    clearcoat: 1,
    wireframe: false
  });
  const obsidianShell = new THREE.Mesh(obsidianGeom, obsidianMat);
  obsidianShell.scale.set(1.0, 0.82, 1.0);
  sculptureGroup.add(obsidianShell);

  // Acid Lime Glowing Inner Prism + Precision Wireframe Cage
  const prismGeom = new THREE.OctahedronGeometry(0.74, 0);
  const prismMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#BFE268'),
    emissive: new THREE.Color('#BFE268'),
    emissiveIntensity: 1.45,
    roughness: 0.15,
    metalness: 0.2
  });
  corePrism = new THREE.Mesh(prismGeom, prismMat);
  sculptureGroup.add(corePrism);

  const cageGeom = new THREE.IcosahedronGeometry(1.28, 1);
  const cageMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#BFE268'),
    wireframe: true,
    transparent: true,
    opacity: 0.26
  });
  const cageMesh = new THREE.Mesh(cageGeom, cageMat);
  sculptureGroup.add(cageMesh);

  // Acid Lime Equatorial Ring (echoes the illuminated case LED bar)
  const ringGeom = new THREE.TorusGeometry(1.58, 0.03, 16, 120);
  const ringMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#BFE268'),
    transparent: true,
    opacity: 0.9
  });
  const limeRing = new THREE.Mesh(ringGeom, ringMat);
  limeRing.rotation.x = Math.PI * 0.42;
  limeRing.rotation.y = 0.25;
  sculptureGroup.add(limeRing);

  // Secondary Cobalt Orbit Ring
  const cobaltRingGeom = new THREE.TorusGeometry(2.35, 0.018, 12, 120);
  const cobaltRingMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#1558C9'),
    transparent: true,
    opacity: 0.72
  });
  const cobaltRing = new THREE.Mesh(cobaltRingGeom, cobaltRingMat);
  cobaltRing.rotation.x = -Math.PI * 0.35;
  cobaltRing.rotation.y = -0.35;
  sculptureGroup.add(cobaltRing);

  // Interactive Click Shockwave Pulse Ring
  const pulseGeom = new THREE.RingGeometry(1.2, 1.32, 64);
  const pulseMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#BFE268'),
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0
  });
  pulseRing = new THREE.Mesh(pulseGeom, pulseMat);
  sculptureGroup.add(pulseRing);

  // Orbiting 3-State Requirement Satellites (Confirmed, Unclear, Missing)
  const nodeConfigs = [
    { color: '#BFE268', radius: 2.35, speed: 0.65, offset: 0, tilt: 0.45 },
    { color: '#3B82F6', radius: 2.55, speed: -0.5, offset: 2.1, tilt: -0.5 },
    { color: '#F43F5E', radius: 2.15, speed: 0.8, offset: 4.2, tilt: 0.8 }
  ];

  for (const cfg of nodeConfigs) {
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 20, 20),
      new THREE.MeshBasicMaterial({ color: cfg.color })
    );
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 16, 16),
      new THREE.MeshBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: 0.25
      })
    );
    const holder = new THREE.Group();
    holder.add(orb);
    holder.add(halo);
    sculptureGroup.add(holder);
    orbitalNodes.push({ holder, ...cfg });
  }

  // Ambient Cobalt & Lime Particle Field
  const count = 420;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const cCobalt = new THREE.Color('#1558C9');
  const cLime = new THREE.Color('#BFE268');
  const cSoft = new THREE.Color('#6fa3ff');

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 14;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 10;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 10 - 2;

    const chosen = i % 7 === 0 ? cLime : i % 2 === 0 ? cCobalt : cSoft;
    colors[i * 3] = chosen.r;
    colors[i * 3 + 1] = chosen.g;
    colors[i * 3 + 2] = chosen.b;
  }

  const particleGeom = new THREE.BufferGeometry();
  particleGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  particleGeom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const particleMat = new THREE.PointsMaterial({
    size: 0.055,
    vertexColors: true,
    transparent: true,
    opacity: 0.85
  });
  particles = new THREE.Points(particleGeom, particleMat);
  scene.add(particles);

  const clock = new THREE.Clock();

  const animate = () => {
    animationId = requestAnimationFrame(animate);
    const t = clock.getElapsedTime();

    // Smooth pointer interpolation
    pointer.x += (pointer.targetX - pointer.x) * 0.06;
    pointer.y += (pointer.targetY - pointer.y) * 0.06;

    sculptureGroup.rotation.y = t * 0.18 + pointer.x * 0.65;
    sculptureGroup.rotation.x = Math.sin(t * 0.4) * 0.08 + pointer.y * 0.4;
    sculptureGroup.position.y = Math.sin(t * 1.1) * 0.14;

    // Breathing petals
    for (const p of petals) {
      p.mesh.rotation.x = p.baseTilt + Math.sin(t * 1.2 + p.phase) * 0.06;
    }

    // Core prism & cage counter-rotation
    corePrism.rotation.y = -t * 0.85;
    corePrism.rotation.x = t * 0.5;
    cageMesh.rotation.y = t * 0.35;
    limeRing.rotation.z = t * 0.45;
    cobaltRing.rotation.z = -t * 0.3;

    // Orbiting nodes
    for (const node of orbitalNodes) {
      const a = t * node.speed + node.offset;
      node.holder.position.set(
        Math.cos(a) * node.radius,
        Math.sin(a * 1.2) * node.radius * Math.sin(node.tilt),
        Math.sin(a) * node.radius * Math.cos(node.tilt)
      );
    }

    // Particle drift
    particles.rotation.y = t * 0.03 + pointer.x * 0.12;
    particles.rotation.x = pointer.y * 0.08;

    // Pulse shockwave animation
    if (pulseIntensity > 0.01) {
      const scale = 1 + (1 - pulseIntensity) * 2.4;
      pulseRing.scale.set(scale, scale, 1);
      pulseRing.material.opacity = pulseIntensity * 0.75;
      corePrism.scale.setScalar(1 + pulseIntensity * 0.25);
      pulseIntensity *= 0.93;
    } else {
      pulseRing.material.opacity = 0;
      corePrism.scale.setScalar(1);
    }

    renderer.render(scene, camera);
  };

  animate();

  const handleResize = () => {
    if (!containerRef.value || !renderer || !camera) return;
    const w = containerRef.value.clientWidth || 560;
    const h = containerRef.value.clientHeight || 480;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };

  window.addEventListener('resize', handleResize);
  container._cleanupResize = handleResize;
});

onBeforeUnmount(() => {
  if (animationId) cancelAnimationFrame(animationId);
  if (containerRef.value?._cleanupResize) {
    window.removeEventListener('resize', containerRef.value._cleanupResize);
  }
  renderer?.dispose();
});
</script>
