"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  r: number;
  g: number;
  b: number;
}

function createGlowTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.28, "rgba(255,235,190,0.85)");
    grad.addColorStop(0.6, "rgba(255,80,95,0.28)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createFlareStreakTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 32;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, w / 2);
    grad.addColorStop(0, "rgba(255,255,255,0.95)");
    grad.addColorStop(0.25, "rgba(255,215,130,0.65)");
    grad.addColorStop(0.6, "rgba(230,0,18,0.18)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function JTLogoFireworks({
  triggerCount = 0,
}: {
  triggerCount?: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const spawnBurstRef = useRef<((cx?: number, cy?: number) => void) | null>(
    null
  );

  useEffect(() => {
    if (triggerCount > 0) {
      spawnBurstRef.current?.();
    }
  }, [triggerCount]);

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
    const camera = new THREE.OrthographicCamera(-2.4, 2.4, 1.0, -1.0, 0.1, 10);
    camera.position.z = 2;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    const glowTex = createGlowTexture();
    const flareTex = createFlareStreakTexture();

    // 1. Firework Burst Particles (Pool of 120 GPU particles)
    const MAX_PARTICLES = 120;
    const particles: BurstParticle[] = [];
    const positions = new Float32Array(MAX_PARTICLES * 3);
    const colors = new Float32Array(MAX_PARTICLES * 3);

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    pGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const pMat = new THREE.PointsMaterial({
      size: 13,
      sizeAttenuation: false,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const points = new THREE.Points(pGeo, pMat);
    scene.add(points);

    // 2. Sweeping Laser Beams behind the logo (THREE.LineSegments)
    const LASER_COUNT = 5;
    const laserPos = new Float32Array(LASER_COUNT * 2 * 3);
    const laserCol = new Float32Array(LASER_COUNT * 2 * 3);
    const laserGeo = new THREE.BufferGeometry();
    laserGeo.setAttribute("position", new THREE.BufferAttribute(laserPos, 3));
    laserGeo.setAttribute("color", new THREE.BufferAttribute(laserCol, 3));
    const laserMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const laserLines = new THREE.LineSegments(laserGeo, laserMat);
    scene.add(laserLines);

    // 3. Sweeping Optical Lens Flare behind the logo
    const flareMat = new THREE.SpriteMaterial({
      map: flareTex,
      color: 0xffe4b5,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const flareSprite = new THREE.Sprite(flareMat);
    flareSprite.scale.set(2.1, 0.48, 1);
    scene.add(flareSprite);

    const palette: Array<[number, number, number]> = [
      [1.0, 0.82, 0.35], // Warm Gold
      [1.0, 0.22, 0.30], // J&T Crimson
      [1.0, 0.96, 0.88], // Champagne White
      [1.0, 0.55, 0.25], // Amber Spark
    ];

    const spawnBurst = (cx?: number, cy?: number) => {
      const ox = cx ?? (Math.random() - 0.5) * 3.2;
      const oy = cy ?? (Math.random() - 0.5) * 0.9;
      const count = 22;
      for (let i = 0; i < count; i++) {
        if (particles.length >= MAX_PARTICLES) particles.shift();
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
        const speed = 0.55 + Math.random() * 1.15;
        const [r, g, b] = palette[Math.floor(Math.random() * palette.length)];
        particles.push({
          x: ox,
          y: oy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed * 0.85,
          life: 0,
          maxLife: 0.75 + Math.random() * 0.45,
          r,
          g,
          b,
        });
      }
    };
    spawnBurstRef.current = spawnBurst;

    // Initial celebratory burst
    spawnBurst(0.8, 0.15);

    const resize = () => {
      if (!container || !renderer) return;
      const w = container.clientWidth || 160;
      const h = container.clientHeight || 56;
      renderer.setSize(w, h, false);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();
    let nextBurstTime = 1.1;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      if (elapsed >= nextBurstTime) {
        spawnBurst();
        nextBurstTime = elapsed + 1.5 + Math.random() * 1.1;
      }

      // Update sweeping laser beams behind the logo
      for (let l = 0; l < LASER_COUNT; l++) {
        const phase = (elapsed * (0.65 + l * 0.14) + l * 0.37) % 1;
        const x1 = -2.8 + phase * 5.6;
        const y1 = -0.9 + ((l * 0.43) % 1.6);
        const angle = -0.35 + (l % 2 === 0 ? 0.22 : -0.18);
        const len = 0.85 + (l % 3) * 0.35;
        const x2 = x1 + Math.cos(angle) * len;
        const y2 = y1 + Math.sin(angle) * len;
        const intensity = Math.sin(phase * Math.PI);

        const idx = l * 6;
        laserPos[idx] = x1;
        laserPos[idx + 1] = y1;
        laserPos[idx + 2] = 0.1;
        laserPos[idx + 3] = x2;
        laserPos[idx + 4] = y2;
        laserPos[idx + 5] = 0.1;

        const isGold = l % 2 === 0;
        const r = 1.0 * intensity;
        const g = (isGold ? 0.78 : 0.15) * intensity;
        const b = (isGold ? 0.32 : 0.25) * intensity;

        laserCol[idx] = r * 0.2;
        laserCol[idx + 1] = g * 0.2;
        laserCol[idx + 2] = b * 0.2;
        laserCol[idx + 3] = r;
        laserCol[idx + 4] = g;
        laserCol[idx + 5] = b;
      }
      laserGeo.attributes.position.needsUpdate = true;
      laserGeo.attributes.color.needsUpdate = true;

      // Update sweeping lens flare
      const sweepPhase = (elapsed * 0.42) % 1;
      flareSprite.position.set(
        -2.6 + sweepPhase * 5.2,
        Math.sin(sweepPhase * Math.PI) * 0.18,
        0.5
      );
      flareMat.opacity = Math.sin(sweepPhase * Math.PI) * 0.85;

      // Update firework particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        p.vx *= 0.96;
        p.vy = p.vy * 0.96 - 0.85 * dt; // subtle gravity
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      for (let i = 0; i < MAX_PARTICLES; i++) {
        if (i < particles.length) {
          const p = particles[i];
          const fade = Math.max(0, 1 - p.life / p.maxLife);
          positions[i * 3] = p.x;
          positions[i * 3 + 1] = p.y;
          positions[i * 3 + 2] = 0.2;
          colors[i * 3] = p.r * fade;
          colors[i * 3 + 1] = p.g * fade;
          colors[i * 3 + 2] = p.b * fade;
        } else {
          positions[i * 3] = 999;
          positions[i * 3 + 1] = 999;
          positions[i * 3 + 2] = 0;
          colors[i * 3] = 0;
          colors[i * 3 + 1] = 0;
          colors[i * 3 + 2] = 0;
        }
      }

      pGeo.attributes.position.needsUpdate = true;
      pGeo.attributes.color.needsUpdate = true;
      renderer?.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      pGeo.dispose();
      pMat.dispose();
      laserGeo.dispose();
      laserMat.dispose();
      flareMat.dispose();
      glowTex.dispose();
      flareTex.dispose();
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
      className="pointer-events-none absolute -inset-x-6 -inset-y-3 z-0 overflow-visible"
    />
  );
}
