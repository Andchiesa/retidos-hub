"use client";

import React from "react";
import { useLanguage } from "@/lib/i18n";

export function JTSplashLoader({ label }: { label?: string }) {
  const { lang } = useLanguage();
  const isZh = lang === "zh";

  const text =
    label ||
    (isZh ? "正在加载运营数据看板..." : "Preparando painel operacional...");

  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#F8F9FB] dark:bg-[#090A0E] overflow-hidden select-none">
      {/* Soft ambient crimson aura (no hard circle/shape) */}
      <div
        aria-hidden
        className="pointer-events-none absolute h-[420px] w-[420px] rounded-full bg-[#E60012]/[0.10] dark:bg-[#E60012]/[0.16] blur-[110px] jt-aura"
      />

      {/* Center pure-logo motion stage */}
      <div className="relative z-10 flex flex-col items-center gap-8 px-6">
        <div className="relative flex items-center justify-center">
          {/* Speed-streak light trail behind logo */}
          <div
            aria-hidden
            className="pointer-events-none absolute -inset-x-16 h-[2px] bg-gradient-to-r from-transparent via-[#E60012] to-transparent jt-streak"
          />

          {/* Pure J&T Express Red Logo (zero box/border) with clip-path motion wipe */}
          <div className="relative h-14 w-[224px] sm:h-16 sm:w-[256px] jt-logo-reveal">
            {/* Base Red Logo */}
            <span
              role="img"
              aria-label="J&T Express"
              className="block h-full w-full bg-[#E60012]"
              style={{
                WebkitMaskImage: "url(/jt-logo-white.png)",
                maskImage: "url(/jt-logo-white.png)",
                WebkitMaskRepeat: "no-repeat",
                maskRepeat: "no-repeat",
                WebkitMaskSize: "contain",
                maskSize: "contain",
                WebkitMaskPosition: "center",
                maskPosition: "center",
              }}
            />

            {/* Specular Light Glint masked strictly to the logo letters */}
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 block jt-logo-glint"
              style={{
                WebkitMaskImage: "url(/jt-logo-white.png)",
                maskImage: "url(/jt-logo-white.png)",
                WebkitMaskRepeat: "no-repeat",
                maskRepeat: "no-repeat",
                WebkitMaskSize: "contain",
                maskSize: "contain",
                WebkitMaskPosition: "center",
                maskPosition: "center",
                background:
                  "linear-gradient(110deg, transparent 25%, rgba(255,255,255,0.78) 50%, transparent 75%)",
                backgroundSize: "240% 100%",
              }}
            />
          </div>
        </div>

        {/* Minimal hairline progress + subtitle */}
        <div className="flex flex-col items-center gap-3 jt-sub-fade">
          <div className="h-[2px] w-44 overflow-hidden rounded-full bg-black/[0.08] dark:bg-white/[0.10]">
            <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-[#E60012] to-[#FF4D5E] jt-progress" />
          </div>
          <p className="text-[11px] font-medium tracking-[0.14em] uppercase text-neutral-400 dark:text-neutral-500">
            {text}
          </p>
        </div>
      </div>

      <style jsx>{`
        .jt-aura {
          animation: jtAura 2.4s ease-in-out infinite alternate;
        }
        .jt-streak {
          animation: jtStreak 0.9s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .jt-logo-reveal {
          animation: jtReveal 0.85s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .jt-logo-glint {
          animation: jtGlint 1.8s cubic-bezier(0.4, 0, 0.2, 1) 0.35s infinite;
        }
        .jt-sub-fade {
          animation: jtSubFade 0.6s ease-out 0.25s both;
        }
        .jt-progress {
          animation: jtProgress 1.15s cubic-bezier(0.4, 0, 0.2, 1) infinite;
        }
        @keyframes jtAura {
          0% {
            transform: scale(0.9);
            opacity: 0.65;
          }
          100% {
            transform: scale(1.12);
            opacity: 1;
          }
        }
        @keyframes jtStreak {
          0% {
            opacity: 0;
            transform: translateX(-120%) scaleX(0.3);
          }
          45% {
            opacity: 0.9;
            transform: translateX(0%) scaleX(1);
          }
          100% {
            opacity: 0;
            transform: translateX(120%) scaleX(0.4);
          }
        }
        @keyframes jtReveal {
          0% {
            opacity: 0;
            clip-path: inset(0 100% 0 0);
            transform: translateX(-18px) scale(0.95);
            filter: drop-shadow(0 0 0px rgba(230, 0, 18, 0));
          }
          100% {
            opacity: 1;
            clip-path: inset(0 0% 0 0);
            transform: translateX(0) scale(1);
            filter: drop-shadow(0 10px 28px rgba(230, 0, 18, 0.24));
          }
        }
        @keyframes jtGlint {
          0% {
            background-position: 200% 0;
          }
          100% {
            background-position: -120% 0;
          }
        }
        @keyframes jtSubFade {
          0% {
            opacity: 0;
            transform: translateY(6px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes jtProgress {
          0% {
            transform: translateX(-100%);
          }
          100% {
            transform: translateX(260%);
          }
        }
      `}</style>
    </div>
  );
}
