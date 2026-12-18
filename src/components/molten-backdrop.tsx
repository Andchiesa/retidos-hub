"use client";

import React, { useEffect, useRef } from "react";

interface MoltenBackdropProps {
  intensity?: "vivid" | "subtle";
}

export function MoltenBackdrop({ intensity = "vivid" }: MoltenBackdropProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const blob1Ref = useRef<HTMLDivElement>(null);
  const blob2Ref = useRef<HTMLDivElement>(null);
  const blob3Ref = useRef<HTMLDivElement>(null);
  const cursorBlobRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let rafId = 0;
    const target = { x: 0.5, y: 0.5 };
    const current = { x: 0.5, y: 0.5 };
    const startTime = performance.now();

    const updatePointer = (clientX: number, clientY: number) => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      target.x = Math.min(Math.max(clientX / w, 0), 1);
      target.y = Math.min(Math.max(clientY / h, 0), 1);
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointer(e.clientX, e.clientY);
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        updatePointer(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });

    const animate = (now: number) => {
      const t = (now - startTime) * 0.00055;
      // Smooth liquid inertia
      current.x += (target.x - current.x) * 0.065;
      current.y += (target.y - current.y) * 0.065;

      const offsetX = (current.x - 0.5) * 140;
      const offsetY = (current.y - 0.5) * 140;

      if (blob1Ref.current) {
        const bx = Math.sin(t * 1.1) * 55 + offsetX * 0.85;
        const by = Math.cos(t * 0.9) * 45 + offsetY * 0.85;
        const scale = 1 + Math.sin(t * 0.7) * 0.08;
        blob1Ref.current.style.transform = `translate3d(${bx}px, ${by}px, 0) scale(${scale})`;
      }

      if (blob2Ref.current) {
        const bx = Math.cos(t * 0.85) * 65 - offsetX * 0.7;
        const by = Math.sin(t * 1.15) * 50 - offsetY * 0.7;
        const scale = 1 + Math.cos(t * 0.8) * 0.1;
        blob2Ref.current.style.transform = `translate3d(${bx}px, ${by}px, 0) scale(${scale})`;
      }

      if (blob3Ref.current) {
        const bx = Math.sin(t * 0.65 + 2) * 70 + offsetX * 0.45;
        const by = Math.cos(t * 0.75 + 1) * 60 + offsetY * 0.45;
        blob3Ref.current.style.transform = `translate3d(${bx}px, ${by}px, 0) scale(1.04)`;
      }

      if (cursorBlobRef.current) {
        const cx = current.x * window.innerWidth - 210;
        const cy = current.y * window.innerHeight - 210;
        cursorBlobRef.current.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("touchmove", onTouchMove);
    };
  }, []);

  const opacityClass =
    intensity === "vivid"
      ? "opacity-90 dark:opacity-80"
      : "opacity-45 dark:opacity-40";

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 overflow-hidden z-0 ${opacityClass}`}
    >
      {/* Primary Molten Crimson Blob */}
      <div
        ref={blob1Ref}
        className="absolute -top-28 -left-24 h-[520px] w-[520px] rounded-full blur-[110px] will-change-transform"
        style={{
          background:
            "radial-gradient(circle at 35% 35%, rgba(230, 0, 18, 0.34), rgba(255, 77, 94, 0.16) 55%, transparent 75%)",
        }}
      />

      {/* Secondary Molten Coral/Ruby Blob */}
      <div
        ref={blob2Ref}
        className="absolute -bottom-32 -right-24 h-[560px] w-[560px] rounded-full blur-[120px] will-change-transform"
        style={{
          background:
            "radial-gradient(circle at 60% 50%, rgba(255, 59, 75, 0.28), rgba(184, 0, 15, 0.18) 52%, transparent 74%)",
        }}
      />

      {/* Ambient Warm Molten Core */}
      <div
        ref={blob3Ref}
        className="absolute top-1/3 left-1/2 -translate-x-1/2 h-[420px] w-[420px] rounded-full blur-[105px] will-change-transform"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, rgba(251, 146, 60, 0.18), rgba(230, 0, 18, 0.12) 55%, transparent 75%)",
        }}
      />

      {/* Interactive Pointer / Touch Molten Follower */}
      <div
        ref={cursorBlobRef}
        className="absolute top-0 left-0 h-[420px] w-[420px] rounded-full blur-[95px] will-change-transform"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, rgba(230, 0, 18, 0.26), rgba(255, 92, 108, 0.12) 48%, transparent 72%)",
        }}
      />
    </div>
  );
}
