<template>
  <div
    ref="wrapRef"
    class="relative w-full h-full min-h-[340px] sm:min-h-[460px] select-none cursor-grab active:cursor-grabbing"
    @pointermove="onPointerMove"
    @pointerleave="onPointerLeave"
    @click="triggerRipple"
  >
    <canvas ref="canvasRef" class="w-full h-full block" />
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import * as THREE from 'three';

const wrapRef = ref(null);
const canvasRef = ref(null);

let renderer = null;
let scene = null;
let camera = null;
let mesh = null;
let animationId = 0;

const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
let rippleBoost = 0;

function onPointerMove(e) {
  const rect = wrapRef.value?.getBoundingClientRect();
  if (!rect) return;
  pointer.tx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
  pointer.ty = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
}

function onPointerLeave() {
  pointer.tx = 0;
  pointer.ty = 0;
}

function triggerRipple() {
  rippleBoost = 1;
}

defineExpose({ triggerRipple });

onMounted(() => {
  const container = wrapRef.value;
  const canvas = canvasRef.value;
  if (!container || !canvas) return;

  const width = container.clientWidth || 520;
  const height = container.clientHeight || 520;

  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
  } catch {
    return;
  }

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 50);
  camera.position.set(0, 0, 5.4);

  // Studio metallic lighting matching Midnight + Electric Cobalt + Light Lime
  const ambient = new THREE.AmbientLight(0x162246, 1.4);
  scene.add(ambient);

  const cobaltMain = new THREE.DirectionalLight(0x2d76ff, 4.2);
  cobaltMain.position.set(-3.8, 3.2, 4.2);
  scene.add(cobaltMain);

  const limeRim = new THREE.DirectionalLight(0xbfe268, 2.8);
  limeRim.position.set(4.0, 1.8, -1.6);
  scene.add(limeRim);

  const deepUnder = new THREE.PointLight(0x1558c9, 6.5, 16);
  deepUnder.position.set(-1.5, -3.5, 2.8);
  scene.add(deepUnder);

  const topHighlight = new THREE.PointLight(0xdce7ff, 2.5, 14);
  topHighlight.position.set(1.2, 3.6, 3.2);
  scene.add(topHighlight);

  // Organic elongated vertical sculpture (like glossy obsidian/cobalt ferrofluid)
  const geometry = new THREE.SphereGeometry(1.52, 72, 72);
  const posAttr = geometry.attributes.position;
  const basePositions = new Float32Array(posAttr.array.length);
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i) * 0.78;
    const y = posAttr.getY(i) * 1.26;
    const z = posAttr.getZ(i) * 0.78;
    posAttr.setXYZ(i, x, y, z);
    basePositions[i * 3] = x;
    basePositions[i * 3 + 1] = y;
    basePositions[i * 3 + 2] = z;
  }

  const material = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#091024'),
    emissive: new THREE.Color('#050b1c'),
    metalness: 0.92,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    iridescence: 0.7,
    iridescenceIOR: 1.45,
    sheen: 0.45,
    sheenColor: new THREE.Color('#4B8BFF')
  });

  mesh = new THREE.Mesh(geometry, material);
  scene.add(mesh);

  const clock = new THREE.Clock();

  const animate = () => {
    animationId = requestAnimationFrame(animate);
    const t = clock.getElapsedTime();

    pointer.x += (pointer.tx - pointer.x) * 0.06;
    pointer.y += (pointer.ty - pointer.y) * 0.06;

    const amp = 0.22 + rippleBoost * 0.16;
    rippleBoost *= 0.94;

    const arr = posAttr.array;
    for (let i = 0; i < posAttr.count; i++) {
      const bx = basePositions[i * 3];
      const by = basePositions[i * 3 + 1];
      const bz = basePositions[i * 3 + 2];

      const n1 = Math.sin(bx * 2.4 + t * 0.9) * Math.cos(by * 2.1 - t * 0.75) * Math.sin(bz * 2.3 + t * 0.65);
      const n2 = Math.cos((bx + by) * 3.1 - t * 1.1) * Math.sin((bz - by) * 2.7 + t * 0.85);
      const disp = 1 + (n1 * 0.65 + n2 * 0.35) * amp;

      arr[i * 3] = bx * disp;
      arr[i * 3 + 1] = by * disp;
      arr[i * 3 + 2] = bz * disp;
    }
    posAttr.needsUpdate = true;
    geometry.computeVertexNormals();

    mesh.rotation.y = t * 0.18 + pointer.x * 0.55;
    mesh.rotation.x = pointer.y * 0.25;
    mesh.position.y = Math.sin(t * 0.8) * 0.07;

    renderer.render(scene, camera);
  };

  animate();

  const onResize = () => {
    if (!wrapRef.value || !renderer || !camera) return;
    const w = wrapRef.value.clientWidth || 520;
    const h = wrapRef.value.clientHeight || 520;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };

  window.addEventListener('resize', onResize);
  container._cleanupResize = onResize;
});

onBeforeUnmount(() => {
  if (animationId) cancelAnimationFrame(animationId);
  if (wrapRef.value?._cleanupResize) {
    window.removeEventListener('resize', wrapRef.value._cleanupResize);
  }
  mesh?.geometry?.dispose();
  mesh?.material?.dispose();
  renderer?.dispose();
});
</script>
