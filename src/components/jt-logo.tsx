"use client";

import React from "react";

interface JTLogoProps {
  variant?: "red" | "white" | "auto";
  className?: string;
}

export function JTLogo({
  variant = "auto",
  className = "h-7 w-[112px]",
}: JTLogoProps) {
  const colorClass =
    variant === "white"
      ? "bg-white"
      : variant === "red"
        ? "bg-[#E60012]"
        : "bg-[#E60012] dark:bg-white";

  return (
    <span
      role="img"
      aria-label="J&T Express"
      className={`inline-block shrink-0 ${colorClass} ${className}`}
      style={{
        WebkitMaskImage: "url(/jt-logo-white.png)",
        maskImage: "url(/jt-logo-white.png)",
        WebkitMaskRepeat: "no-repeat",
        maskRepeat: "no-repeat",
        WebkitMaskSize: "contain",
        maskSize: "contain",
        WebkitMaskPosition: "left center",
        maskPosition: "left center",
      }}
    />
  );
}
