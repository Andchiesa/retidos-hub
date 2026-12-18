"use client";

import React, { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  Pause,
  Play,
} from "lucide-react";

import { OFFICIAL_JT_TIPS } from "@/data/feishu-knowledge-tips";
import { useLanguage } from "@/lib/i18n";

export interface DashboardTip {
  tag: string;
  tagZh?: string;
  title: string;
  titleZh?: string;
  description: string;
  descriptionZh?: string;
}

const AUTO_INTERVAL_MS = 6500;

export function TipsCarousel({ tips = OFFICIAL_JT_TIPS }: { tips?: DashboardTip[] }) {
  const { lang } = useLanguage();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % tips.length);
    }, AUTO_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [paused, tips.length]);

  const handlePrev = () => {
    setIndex((prev) => (prev - 1 + tips.length) % tips.length);
  };

  const handleNext = () => {
    setIndex((prev) => (prev + 1) % tips.length);
  };

  const current = tips[index];

  return (
    <div className="bento-card px-5 py-3.5 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative overflow-hidden">
      {/* Subtle crimson left accent */}
      <div
        aria-hidden="true"
        className="absolute left-0 top-3 bottom-3 w-1 rounded-r-full bg-[#E60012]"
      />

      {/* Tip Content */}
      <div className="flex items-start sm:items-center gap-3.5 min-w-0 pl-2">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFF0F1] dark:bg-[#E60012]/15 text-[#E60012]">
          <Lightbulb className="h-4 w-4" />
        </span>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-mono font-extrabold uppercase tracking-[0.14em] text-[#E60012]">
              {lang === "zh" && current.tagZh ? current.tagZh : current.tag}
            </span>
            <span className="text-neutral-300 dark:text-neutral-700 text-xs">/</span>
            <p className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-white truncate">
              {lang === "zh" && current.titleZh ? current.titleZh : current.title}
            </p>
          </div>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 leading-relaxed">
            {lang === "zh" && current.descriptionZh
              ? current.descriptionZh
              : current.description}
          </p>
        </div>
      </div>

      {/* Controls: Prev / Pause-Play / Next + Dots */}
      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pl-2 sm:pl-0">
        {/* Step indicators */}
        <div className="flex items-center gap-1.5">
          {tips.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Ir para dica ${i + 1}`}
              onClick={() => setIndex(i)}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === index
                  ? "w-5 bg-[#E60012]"
                  : "w-1.5 bg-neutral-300 dark:bg-neutral-700 hover:bg-neutral-400"
              }`}
            />
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Dica anterior"
            title="Voltar"
            className="pill-btn h-8 w-8 bg-neutral-100 dark:bg-[#1F1F28] text-neutral-600 dark:text-neutral-300 hover:bg-[#E60012] hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "Retomar rotação" : "Pausar rotação"}
            title={paused ? "Retomar" : "Pausar"}
            className={`pill-btn h-8 w-8 ${
              paused
                ? "bg-[#E60012] text-white shadow-crimson-glow"
                : "bg-neutral-100 dark:bg-[#1F1F28] text-neutral-600 dark:text-neutral-300 hover:bg-[#111217] hover:text-white dark:hover:bg-white dark:hover:text-[#111217]"
            }`}
          >
            {paused ? (
              <Play className="h-3.5 w-3.5 translate-x-[0.5px]" />
            ) : (
              <Pause className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={handleNext}
            aria-label="Próxima dica"
            title="Avançar"
            className="pill-btn h-8 w-8 bg-neutral-100 dark:bg-[#1F1F28] text-neutral-600 dark:text-neutral-300 hover:bg-[#E60012] hover:text-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
