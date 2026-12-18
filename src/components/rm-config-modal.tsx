"use client";

import React, { useState } from "react";
import { Check, Plus, Users, X } from "lucide-react";

interface RmConfigModalProps {
  open: boolean;
  onClose: () => void;
  userName: string;
  availableRms: string[];
  selectedRms: string[];
  onToggleRm: (rm: string) => void;
  onClearRms: () => void;
  onAddCustomRm: (rm: string) => void;
}

export function RmConfigModal({
  open,
  onClose,
  userName,
  availableRms,
  selectedRms,
  onToggleRm,
  onClearRms,
  onAddCustomRm,
}: RmConfigModalProps) {
  const [customRm, setCustomRm] = useState("");

  if (!open) return null;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customRm.trim();
    if (!cleaned) return;
    onAddCustomRm(cleaned);
    setCustomRm("");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-[28px] bg-white dark:bg-[#141419] border border-black/[0.08] dark:border-white/[0.08] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-black/[0.06] dark:border-white/[0.06]">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FFF0F1] dark:bg-[#E60012]/20 text-[#E60012]">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold tracking-tight">
                Confirme seus RMs, {userName}
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Selecione um ou mais Gerentes (RMs) que você atende hoje. Se já estiver certo, basta confirmar.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="h-9 w-9 shrink-0 rounded-full bg-neutral-100 dark:bg-[#1F1F27] flex items-center justify-center text-neutral-500 hover:text-[#E60012] transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
              {selectedRms.length === 0
                ? "Visualizando: Todos os RMs"
                : `${selectedRms.length} RM(s) selecionado(s)`}
            </span>
            {selectedRms.length > 0 && (
              <button
                type="button"
                onClick={onClearRms}
                className="text-xs font-bold text-[#E60012] hover:underline"
              >
                Selecionar Todos
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
            {availableRms.map((rm) => {
              const active = selectedRms.includes(rm);
              return (
                <button
                  key={rm}
                  type="button"
                  onClick={() => onToggleRm(rm)}
                  className={`flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-xs font-semibold border transition text-left ${
                    active
                      ? "bg-[#E60012] border-[#E60012] text-white shadow-sm"
                      : "bg-neutral-50 dark:bg-[#1B1B23] border-black/[0.06] dark:border-white/[0.08] text-neutral-700 dark:text-neutral-200 hover:border-[#E60012]/50"
                  }`}
                >
                  <span className="truncate">{rm}</span>
                  {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>

          {/* Add custom RM freely */}
          <form onSubmit={handleAdd} className="flex items-center gap-2 pt-2 border-t border-black/[0.06] dark:border-white/[0.06]">
            <input
              type="text"
              value={customRm}
              onChange={(e) => setCustomRm(e.target.value)}
              placeholder="Adicionar outro RM (ex.: Bruno, Lucas...)"
              className="flex-1 h-10 rounded-full bg-neutral-100 dark:bg-[#1B1B23] border border-black/[0.06] dark:border-white/[0.08] px-4 text-xs focus:outline-none focus:ring-2 focus:ring-[#E60012]/30"
            />
            <button
              type="submit"
              className="pill-btn h-10 px-4 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-bold shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Adicionar
            </button>
          </form>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 px-6 py-4 bg-neutral-50/80 dark:bg-[#111116] border-t border-black/[0.06] dark:border-white/[0.06]">
          <button
            type="button"
            onClick={onClose}
            className="pill-btn h-10 px-5 bg-[#E60012] hover:bg-[#C80010] text-white text-xs font-bold shadow-crimson-glow"
          >
            Confirmar e Continuar
          </button>
        </div>
      </div>
    </div>
  );
}
