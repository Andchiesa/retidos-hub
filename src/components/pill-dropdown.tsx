"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export interface PillDropdownOption<T extends string = string> {
  value: T;
  label: string;
  hint?: string;
}

interface PillDropdownProps<T extends string = string> {
  value: T;
  options: PillDropdownOption<T>[];
  onChange: (value: T) => void;
  prefix?: string;
  title?: string;
  align?: "left" | "right";
  className?: string;
}

export function PillDropdown<T extends string = string>({
  value,
  options,
  onChange,
  prefix,
  title,
  align = "left",
  className = "",
}: PillDropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({});
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  const computePosition = () => {
    const btn = btnRef.current;
    if (!btn || typeof window === "undefined") return;
    const rect = btn.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pad = 12;
    const menuWidth = Math.min(240, vw - pad * 2);

    let left = align === "right" ? rect.right - menuWidth : rect.left;
    if (left + menuWidth > vw - pad) {
      left = vw - menuWidth - pad;
    }
    if (left < pad) {
      left = pad;
    }

    const spaceBelow = vh - rect.bottom - pad;
    const spaceAbove = rect.top - pad;
    const openUpward = spaceBelow < 180 && spaceAbove > spaceBelow;

    if (openUpward) {
      setMenuStyle({
        position: "fixed",
        left,
        bottom: vh - rect.top + 8,
        width: menuWidth,
        maxWidth: vw - pad * 2,
        maxHeight: Math.min(280, Math.max(140, spaceAbove - 12)),
      });
    } else {
      setMenuStyle({
        position: "fixed",
        left,
        top: rect.bottom + 8,
        width: menuWidth,
        maxWidth: vw - pad * 2,
        maxHeight: Math.min(280, Math.max(140, spaceBelow - 12)),
      });
    }
  };

  useEffect(() => {
    if (!open) return;
    computePosition();
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onReposition = () => computePosition();
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onReposition);
    window.addEventListener("scroll", onReposition, true);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onReposition);
      window.removeEventListener("scroll", onReposition, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, align]);

  const current = options.find((o) => o.value === value) || options[0];

  return (
    <div ref={rootRef} className={`relative inline-block ${className}`}>
      <button
        ref={btnRef}
        type="button"
        title={title}
        onClick={() => {
          if (!open) computePosition();
          setOpen((v) => !v);
        }}
        className={`pill-btn h-9 px-3.5 bg-neutral-100 dark:bg-[#1F1F28] text-neutral-700 dark:text-neutral-200 hover:bg-neutral-200/80 dark:hover:bg-[#272733] border transition text-[11px] font-bold gap-1.5 ${
          open
            ? "border-[#E60012]/40 ring-2 ring-[#E60012]/15 text-neutral-900 dark:text-white"
            : "border-black/[0.06] dark:border-white/[0.08]"
        }`}
      >
        {prefix && (
          <span className="text-neutral-400 dark:text-neutral-500 font-semibold">
            {prefix}
          </span>
        )}
        <span className="truncate max-w-[140px] sm:max-w-[160px]">
          {current?.label}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-neutral-400 transition-transform duration-200 ${
            open ? "rotate-180 text-[#E60012]" : ""
          }`}
        />
      </button>

      {open && (
        <div
          style={menuStyle}
          className="z-[120] overflow-y-auto rounded-2xl bg-white/95 dark:bg-[#16161F]/95 backdrop-blur-xl border border-black/[0.08] dark:border-white/[0.10] shadow-2xl p-1.5 space-y-0.5"
        >
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${
                  active
                    ? "bg-[#E60012]/10 text-[#E60012] font-bold"
                    : "text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/[0.06]"
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {active && (
                  <Check className="h-3.5 w-3.5 shrink-0 text-[#E60012]" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
