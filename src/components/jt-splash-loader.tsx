"use client";

import React from "react";
import { JTLogo } from "@/components/jt-logo";
import { useLanguage } from "@/lib/i18n";

export function JTSplashLoader({ label }: { label?: string }) {
  const { lang } = useLanguage();
  const isZh = lang === "zh";

  const text =
    label ||
    (isZh ? "正在加载运营数据看板..." : "Preparando painel operacional...");

  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#F8F9FB] dark:bg-[#0B0C10] overflow-hidden select-none">
      {/* Subtle animated crimson ambient glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute h-72 w-72 rounded-full bg-[#E60012]/15 dark:bg-[#E60012]/20 blur-3xl animate-pulse"
      />

      {/* Expanding kinetic rings */}
      <div
        aria-hidden
        className="pointer-events-none absolute h-44 w-44 rounded-full border border-[#E60012]/20 animate-ping"
        style={{ animationDuration: "2.2s" }}
      />

      {/* Logo container with metallic sheen sweep */}
      <div className="relative z-10 flex flex-col items-center gap-6 px-6">
        <div className="relative overflow-hidden rounded-3xl bg-white/90 dark:bg-[#14151C]/90 backdrop-blur-xl border border-black/[0.06] dark:border-white/[0.08] px-10 py-7 shadow-2xl jt-splash-pop">
          <JTLogo
            variant="red"
            className="h-11 w-[176px] sm:h-14 sm:w-[224px]"
          />
          {/* Glossy diagonal sheen */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/50 dark:via-white/20 to-transparent jt-splash-sheen"
          />
        </div>

        {/* Slim kinetic progress bar */}
        <div className="flex flex-col items-center gap-2.5">
          <div className="h-1.5 w-48 overflow-hidden rounded-full bg-black/[0.08] dark:bg-white/[0.08]">
            <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#E60012] via-[#FF4D5E] to-[#E60012] jt-splash-bar" />
          </div>
          <p className="text-xs font-semibold tracking-wide text-neutral-500 dark:text-neutral-400">
            {text}
          </p>
        </div>
      </div>

      <style jsx>{`
        .jt-splash-pop {
          animation: jtPop 0.55s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .jt-splash-sheen {
          animation: jtSheen 1.6s ease-in-out infinite;
        }
        .jt-splash-bar {
          animation: jtBar 1.25s ease-in-out infinite;
        }
        @keyframes jtPop {
          0% {
            opacity: 0;
            transform: scale(0.92) translateY(8px);
          }
          100% {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
        @keyframes jtSheen {
          0% {
            transform: translateX(-120%) skewX(-18deg);
          }
          60%,
          100% {
            transform: translateX(220%) skewX(-18deg);
          }
        }
        @keyframes jtBar {
          0% {
            transform: translateX(-100%);
          }
          50% {
            transform: translateX(100%);
          }
          100% {
            transform: translateX(220%);
          }
        }
      `}</style>
    </div>
  );
}
