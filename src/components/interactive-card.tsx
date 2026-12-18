"use client";

import React, { useRef } from "react";

interface InteractiveCardProps extends React.HTMLAttributes<HTMLElement> {
  children: React.ReactNode;
  className?: string;
  as?: "section" | "div";
  tiltStrength?: number;
}

export function InteractiveCard({
  children,
  className = "",
  as = "section",
  tiltStrength = 5.5,
  ...rest
}: InteractiveCardProps) {
  const ref = useRef<HTMLElement>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rx = (y / rect.height - 0.5) * -tiltStrength;
    const ry = (x / rect.width - 0.5) * tiltStrength;

    el.style.setProperty("--mx", `${x}px`);
    el.style.setProperty("--my", `${y}px`);
    el.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-4px) scale(1.01)`;
  };

  const handlePointerLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.transform =
      "perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px) scale(1)";
  };

  const Comp = as;
  return (
    <Comp
      ref={ref as React.RefObject<never>}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`interactive-bento-card transition-[transform,box-shadow,border-color] duration-300 ease-out will-change-transform hover:shadow-xl hover:border-[#E60012]/30 ${className}`}
      {...rest}
    >
      {children}
    </Comp>
  );
}
