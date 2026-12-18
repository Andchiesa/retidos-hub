"use client";

import React from "react";
import { Globe } from "lucide-react";
import { LangMode, useLanguage } from "@/lib/i18n";

const OPTIONS: Array<{ id: LangMode; label: string; title: string }> = [
  { id: "pt", label: "PT", title: "Português" },
  { id: "bilingual", label: "PT·中", title: "Bilíngue (Português + Mandarim)" },
  { id: "zh", label: "中文", title: "Mandarim (中文)" },
];

export function LanguageToggle() {
  const { lang, setLang } = useLanguage();

  return (
    <div
      role="group"
      aria-label="Seletor de idioma"
      className="inline-flex items-center gap-0.5 rounded-full bg-white/90 dark:bg-[#1C1C23]/90 backdrop-blur-md p-1 border border-black/[0.06] dark:border-white/[0.08] shadow-sm"
    >
      <span className="pl-2 pr-1 text-[#E60012] hidden sm:inline-flex items-center">
        <Globe className="h-3.5 w-3.5" />
      </span>
      {OPTIONS.map((opt) => {
        const active = lang === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            title={opt.title}
            onClick={() => setLang(opt.id)}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${
              active
                ? "bg-[#E60012] text-white shadow-sm"
                : "text-neutral-600 dark:text-neutral-300 hover:text-[#E60012]"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
