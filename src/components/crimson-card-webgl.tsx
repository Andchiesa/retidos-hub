"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

export function CrimsonCardWebGL({
  opacityClass = "opacity-95",
  variant = "crimson",
}: {
  opacityClass?: string;
  variant?: "crimson" | "obsidian";
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.z = 3.2;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    // 1. Flowing Liquid Silk Ribbon (Custom GLSL Shader)
    const planeGeo = new THREE.PlaneGeometry(5.6, 3.6, 48, 32);
    const uniforms = {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
    };

    const shaderMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader: `
        uniform float uTime;
        uniform vec2 uMouse;
        varying vec2 vUv;
        varying float vWave;
        void main() {
          vUv = uv;
          vec3 pos = position;
          float wave1 = sin(pos.x * 1.45 + uTime * 1.1 + uMouse.x * 1.6) * 0.18;
          float wave2 = cos(pos.y * 1.85 + uTime * 0.85 - uMouse.y * 1.4) * 0.14;
          float ripple = sin(length(pos.xy - uMouse * 1.4) * 2.4 - uTime * 1.8) * 0.08;
          pos.z += wave1 + wave2 + ripple;
          vWave = wave1 + wave2;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader:
        variant === "obsidian"
          ? `
        uniform float uTime;
        varying vec2 vUv;
        varying float vWave;
        void main() {
          vec3 pitchBlack = vec3(0.03, 0.03, 0.05);
          vec3 carbonDark = vec3(0.09, 0.10, 0.14);
          vec3 slateGlow = vec3(0.20, 0.21, 0.27);
          vec3 crimsonHint = vec3(0.55, 0.06, 0.12);

          float t = clamp(vWave * 1.6 + 0.52, 0.0, 1.0);
          vec3 col = mix(pitchBlack, carbonDark, smoothstep(0.0, 0.55, t));
          col = mix(col, slateGlow, smoothstep(0.45, 0.88, t));
          col = mix(col, crimsonHint, smoothstep(0.84, 1.0, t) * 0.28);

          float sheen = pow(max(0.0, sin((vUv.x + vUv.y) * 5.0 - uTime * 0.7)), 6.0);
          col += vec3(0.85, 0.88, 0.96) * sheen * 0.14;

          gl_FragColor = vec4(col, 0.94);
        }
      `
          : `
        uniform float uTime;
        varying vec2 vUv;
        varying float vWave;
        void main() {
          vec3 deepCrimson = vec3(0.42, 0.0, 0.06);
          vec3 jtRed = vec3(0.90, 0.0, 0.08);
          vec3 coralGlow = vec3(1.0, 0.34, 0.38);
          vec3 warmGold = vec3(1.0, 0.72, 0.56);

          float t = clamp(vWave * 1.6 + 0.52, 0.0, 1.0);
          vec3 col = mix(deepCrimson, jtRed, smoothstep(0.0, 0.55, t));
          col = mix(col, coralGlow, smoothstep(0.45, 0.85, t));
          col = mix(col, warmGold, smoothstep(0.82, 1.0, t) * 0.45);

          float sheen = pow(max(0.0, sin((vUv.x + vUv.y) * 5.0 - uTime * 0.7)), 6.0);
          col += vec3(1.0, 0.85, 0.82) * sheen * 0.14;

          gl_FragColor = vec4(col, 0.92);
        }
      `,
    });

    const silkMesh = new THREE.Mesh(planeGeo, shaderMat);
    silkMesh.rotation.x = -0.18;
    scene.add(silkMesh);

    // 2. Subtle Floating Light Motes (3D Depth Particles)
    const particleCount = 42;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 4.8;
      pPositions[i * 3 + 1] = (Math.random() - 0.5) * 2.8;
      pPositions[i * 3 + 2] = 0.25 + Math.random() * 0.9;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({
      color: variant === "obsidian" ? 0xd4d8e8 : 0xffd6d9,
      size: 0.045,
      transparent: true,
      opacity: variant === "obsidian" ? 0.45 : 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    const resize = () => {
      if (!container || !renderer) return;
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 200;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const targetMouse = { x: 0, y: 0 };
    const parentEl = container.parentElement;
    const onPointerMove = (e: PointerEvent) => {
      if (!parentEl) return;
      const rect = parentEl.getBoundingClientRect();
      targetMouse.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      targetMouse.y = -((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    const onPointerLeave = () => {
      targetMouse.x = 0;
      targetMouse.y = 0;
    };

    parentEl?.addEventListener("pointermove", onPointerMove);
    parentEl?.addEventListener("pointerleave", onPointerLeave);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      uniforms.uTime.value = elapsed;
      uniforms.uMouse.value.x += (targetMouse.x - uniforms.uMouse.value.x) * 0.06;
      uniforms.uMouse.value.y += (targetMouse.y - uniforms.uMouse.value.y) * 0.06;

      particles.rotation.y = elapsed * 0.06 + uniforms.uMouse.value.x * 0.15;
      particles.rotation.x = Math.sin(elapsed * 0.25) * 0.08 + uniforms.uMouse.value.y * 0.1;

      renderer?.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      parentEl?.removeEventListener("pointermove", onPointerMove);
      parentEl?.removeEventListener("pointerleave", onPointerLeave);
      planeGeo.dispose();
      shaderMat.dispose();
      pGeo.dispose();
      pMat.dispose();
      renderer?.dispose();
      if (renderer?.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-0 ${opacityClass}`}
    />
  );
}
