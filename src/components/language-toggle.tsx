"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import { LangMode, useLanguage } from "@/lib/i18n";

const OPTIONS: Array<{
  id: LangMode;
  short: string;
  label: string;
  sub: string;
}> = [
  { id: "pt", short: "PT", label: "Português", sub: "Padrão BR" },
  { id: "bilingual", short: "PT·中", label: "Bilíngue", sub: "Português + 中文" },
  { id: "zh", short: "中文", label: "中文 (Mandarim)", sub: "全中文界面" },
];

export function LanguageToggle() {
  const { lang, setLang } = useLanguage();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [open]);

  const active = OPTIONS.find((o) => o.id === lang) || OPTIONS[0];

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Selecionar idioma"
        title="Idioma / 语言"
        className="pill-btn h-10 px-3 bg-white/90 dark:bg-[#1C1C23]/90 backdrop-blur-md border border-black/[0.06] dark:border-white/[0.08] hover:border-[#E60012]/40 text-xs font-bold text-neutral-700 dark:text-neutral-200 shadow-sm whitespace-nowrap"
      >
        <Globe className="h-3.5 w-3.5 text-[#E60012]" />
        <span>{active.short}</span>
        <ChevronDown
          className={`h-3 w-3 text-neutral-400 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="fixed right-3 top-16 sm:top-auto sm:right-0 sm:absolute sm:mt-2 w-48 max-w-[calc(100vw-1.5rem)] rounded-2xl bg-white/95 dark:bg-[#141419]/95 backdrop-blur-xl border border-black/[0.08] dark:border-white/[0.08] shadow-2xl p-1.5 z-[90]">
          {OPTIONS.map((opt) => {
            const isSelected = opt.id === lang;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setLang(opt.id);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-left transition ${
                  isSelected
                    ? "bg-[#FFF0F1] dark:bg-[#E60012]/20 text-[#E60012]"
                    : "text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/[0.05]"
                }`}
              >
                <div>
                  <p className="text-xs font-bold leading-tight">{opt.label}</p>
                  <p className="text-[10px] text-neutral-400">{opt.sub}</p>
                </div>
                {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
