"use client";

import React, { useState } from "react";
import { Check, Plus, Users, X } from "lucide-react";
import { useLanguage } from "@/lib/i18n";

interface RmConfigModalProps {
  open: boolean;
  onClose: () => void;
  userName: string;
  availableRms: string[];
  customRms: string[];
  selectedRms: string[];
  onToggleRm: (rm: string) => void;
  onClearRms: () => void;
  onAddCustomRm: (rm: string) => void;
  onRemoveCustomRm: (rm: string) => void;
}

export function RmConfigModal({
  open,
  onClose,
  userName,
  availableRms,
  customRms,
  selectedRms,
  onToggleRm,
  onClearRms,
  onAddCustomRm,
  onRemoveCustomRm,
}: RmConfigModalProps) {
  const { lang } = useLanguage();
  const isZh = lang === "zh";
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
                {isZh
                  ? `确认您的负责RM，${userName}`
                  : `Confirme seus RMs, ${userName}`}
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {isZh
                  ? "请选择您今天负责的一位或多位区域经理 (RM)。如已正确，点击确认即可。"
                  : "Selecione um ou mais Gerentes (RMs) que você atende hoje. Se já estiver certo, basta confirmar."}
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
                ? isZh
                  ? "当前查看：全部 RM"
                  : "Visualizando: Todos os RMs"
                : isZh
                  ? `已选择 ${selectedRms.length} 位 RM`
                  : `${selectedRms.length} RM(s) selecionado(s)`}
            </span>
            {selectedRms.length > 0 && (
              <button
                type="button"
                onClick={onClearRms}
                className="text-xs font-bold text-[#E60012] hover:underline"
              >
                {isZh ? "查看全部" : "Selecionar Todos"}
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
            {availableRms.map((rm) => {
              const active = selectedRms.includes(rm);
              const isCustom = customRms.includes(rm);
              return (
                <div
                  key={rm}
                  className={`flex items-center justify-between gap-1 rounded-2xl border transition ${
                    active
                      ? "bg-[#E60012] border-[#E60012] text-white shadow-sm"
                      : "bg-neutral-50 dark:bg-[#1B1B23] border-black/[0.06] dark:border-white/[0.08] text-neutral-700 dark:text-neutral-200 hover:border-[#E60012]/50"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onToggleRm(rm)}
                    className="flex-1 min-w-0 flex items-center justify-between gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-left"
                  >
                    <span className="truncate">{rm}</span>
                    {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                  {isCustom && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveCustomRm(rm);
                      }}
                      title={isZh ? `删除 ${rm}` : `Excluir RM ${rm}`}
                      aria-label={`Excluir RM ${rm}`}
                      className={`mr-1.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition ${
                        active
                          ? "hover:bg-white/20 text-white/90"
                          : "hover:bg-[#E60012]/15 text-neutral-400 hover:text-[#E60012]"
                      }`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Add custom RM freely */}
          <form onSubmit={handleAdd} className="flex items-center gap-2 pt-2 border-t border-black/[0.06] dark:border-white/[0.06]">
            <input
              type="text"
              value={customRm}
              onChange={(e) => setCustomRm(e.target.value)}
              placeholder={
                isZh
                  ? "手动添加其他 RM（如：Bruno、Lucas...）"
                  : "Adicionar outro RM (ex.: Bruno, Lucas...)"
              }
              className="flex-1 h-10 rounded-full bg-neutral-100 dark:bg-[#1B1B23] border border-black/[0.06] dark:border-white/[0.08] px-4 text-xs focus:outline-none focus:ring-2 focus:ring-[#E60012]/30"
            />
            <button
              type="submit"
              className="pill-btn h-10 px-4 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-bold shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              {isZh ? "添加" : "Adicionar"}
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
            {isZh ? "确认并继续" : "Confirmar e Continuar"}
          </button>
        </div>
      </div>
    </div>
  );
}
