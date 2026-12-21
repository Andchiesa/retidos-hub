"use client";

import React, { useMemo, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FileSpreadsheet,
  GitCompare,
  Search,
  X,
} from "lucide-react";
import { AuthUser } from "@/lib/auth";
import { ShipmentRecord } from "@/lib/excel-parser";
import { CrossRefSummary } from "@/lib/jms-matcher";
import { createClient } from "@/lib/supabase/client";
import { formatBRL } from "@/data/mock-dashboard";
import { getBaseDirectoryInfo } from "@/data/feishu-directory";
import {
  buildCollectionMessage,
  COLLECTION_TEMPLATES,
  matchTemplateForTratativa,
} from "@/data/collection-templates";
import { useLanguage } from "@/lib/i18n";

interface CobrancasModalProps {
  open: boolean;
  onClose: () => void;
  user: AuthUser;
  shipments: ShipmentRecord[];
  jmsSummary: CrossRefSummary | null;
  onOpenJms: () => void;
  onNotify: (msg: string) => void;
}

type FocusMode = "foco" | "devolucao" | "todas";

interface BaseGroup {
  base: string;
  mention: string | null;
  supervisor: string;
  qtd: number;
  valor: number;
  defaultTemplateId: string;
  items: Array<{
    remessa: string;
    aging: string;
    tratativa: string;
    valor: number;
    reason?: string;
  }>;
}

export function CobrancasModal({
  open,
  onClose,
  user,
  shipments,
  jmsSummary,
  onOpenJms,
  onNotify,
}: CobrancasModalProps) {
  const { lang } = useLanguage();
  const isZh = lang === "zh";

  const [focus, setFocus] = useState<FocusMode>("foco");
  const [search, setSearch] = useState("");
  const [templateOverrides, setTemplateOverrides] = useState<
    Record<string, string>
  >({});
  const [expandedBase, setExpandedBase] = useState<string | null>(null);
  const [doneBases, setDoneBases] = useState<Record<string, boolean>>({});

  const baseGroups = useMemo<BaseGroup[]>(() => {
    const map = new Map<string, BaseGroup>();

    if (jmsSummary) {
      for (const item of jmsSummary.items) {
        if (focus === "devolucao") {
          if (item.status !== "DEVOLUCAO") continue;
        } else if (focus === "foco") {
          if (item.status !== "COBRAR") continue;
          const tLower = item.shipment.tratativa.toLowerCase();
          const isFocus =
            tLower.includes("em base") ||
            tLower.includes("sem prestação de conta") ||
            item.recommendedTemplateId === "em_base" ||
            item.recommendedTemplateId === "nova_tentativa" ||
            item.recommendedTemplateId === "sem_prestacao";
          if (!isFocus) continue;
        } else {
          if (item.status !== "COBRAR" && item.status !== "DEVOLUCAO") continue;
        }

        const b = item.shipment.base || "Sem Base";
        const dir = getBaseDirectoryInfo(b);
        const existing = map.get(b);
        const defaultTpl =
          item.recommendedTemplateId ||
          matchTemplateForTratativa(item.shipment.tratativa).id;

        if (existing) {
          existing.qtd += item.shipment.count ?? 1;
          existing.valor += item.shipment.valor;
          existing.items.push({
            remessa: item.shipment.remessa,
            aging: item.shipment.aging,
            tratativa: item.shipment.tratativa,
            valor: item.shipment.valor,
            reason: item.reason,
          });
        } else {
          map.set(b, {
            base: b,
            mention: dir?.mention || null,
            supervisor: dir?.supervisor || item.shipment.supervisor || "",
            qtd: item.shipment.count ?? 1,
            valor: item.shipment.valor,
            defaultTemplateId: defaultTpl,
            items: [
              {
                remessa: item.shipment.remessa,
                aging: item.shipment.aging,
                tratativa: item.shipment.tratativa,
                valor: item.shipment.valor,
                reason: item.reason,
              },
            ],
          });
        }
      }
    } else {
      // Direct from day's spreadsheet before JMS upload
      for (const r of shipments) {
        if (focus === "devolucao") {
          if (!r.tratativa.toLowerCase().includes("solicitar devolu")) continue;
        } else if (focus === "foco") {
          const tLower = r.tratativa.toLowerCase();
          if (
            !tLower.includes("em base") &&
            !tLower.includes("sem prestação de conta")
          ) {
            continue;
          }
        }

        const b = r.base || "Sem Base";
        const dir = getBaseDirectoryInfo(b);
        const existing = map.get(b);
        const defaultTpl = matchTemplateForTratativa(r.tratativa).id;

        if (existing) {
          existing.qtd += r.count ?? 1;
          existing.valor += r.valor;
          existing.items.push({
            remessa: r.remessa,
            aging: r.aging,
            tratativa: r.tratativa,
            valor: r.valor,
          });
        } else {
          map.set(b, {
            base: b,
            mention: dir?.mention || null,
            supervisor: dir?.supervisor || r.supervisor || "",
            qtd: r.count ?? 1,
            valor: r.valor,
            defaultTemplateId: defaultTpl,
            items: [
              {
                remessa: r.remessa,
                aging: r.aging,
                tratativa: r.tratativa,
                valor: r.valor,
              },
            ],
          });
        }
      }
    }

    const q = search.trim().toLowerCase();
    return Array.from(map.values())
      .filter((g) => {
        if (!q) return true;
        return (
          g.base.toLowerCase().includes(q) ||
          (g.mention || "").toLowerCase().includes(q) ||
          g.supervisor.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.valor - a.valor);
  }, [jmsSummary, shipments, focus, search]);

  if (!open) return null;

  const getMessageForGroup = (g: BaseGroup) => {
    const tplId = templateOverrides[g.base] || g.defaultTemplateId;
    const template =
      COLLECTION_TEMPLATES.find((t) => t.id === tplId) ||
      COLLECTION_TEMPLATES[2];
    const msg = buildCollectionMessage({
      base: g.base,
      mention: g.mention,
      template,
      remessas: g.items.slice(0, 30).map((i) => ({
        remessa: i.remessa,
        aging: i.aging,
        tratativa: i.tratativa,
        valorFormatted: formatBRL(i.valor),
      })),
    });
    return g.items.length > 30
      ? `${msg}\n... e mais ${g.items.length - 30} remessas.`
      : msg;
  };

  const handleCopyAndLog = async (g: BaseGroup) => {
    const text = getMessageForGroup(g);
    const tplId = templateOverrides[g.base] || g.defaultTemplateId;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore clipboard error
    }

    setDoneBases((prev) => ({ ...prev, [g.base]: true }));
    onNotify(
      `Cobrança (${g.qtd === 1 ? "singular" : "plural"}) da base ${g.base} copiada!`
    );

    // Log collection to Supabase collection_logs (non-blocking)
    const supabase = createClient();
    if (supabase && process.env.NEXT_PUBLIC_DEMO_MODE !== "true") {
      supabase
        .from("collection_logs")
        .insert({
          user_id: user.id,
          base: g.base,
          mention: g.mention,
          template_id: tplId,
          remessas_count: Math.max(1, g.qtd),
          total_valor: Number(g.valor.toFixed(2)),
          message_preview: text.slice(0, 500),
        })
        .then(() => {});
    }
  };

  const totalBases = baseGroups.length;
  const totalDone = baseGroups.filter((g) => doneBases[g.base]).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-6">
      <div className="w-full max-w-5xl max-h-[90vh] rounded-[28px] bg-white dark:bg-[#121218] border border-black/10 dark:border-white/10 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-black/[0.06] dark:border-white/[0.08]">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl jt-crimson-gradient text-white shadow-crimson-glow">
              <FileSpreadsheet className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-base sm:text-lg font-extrabold">
                {isZh ? "催办工作台（按网点）" : "Central de Cobranças por Base"}
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {jmsSummary
                  ? isZh
                    ? `已关联 JMS 核对结果 • ${totalDone}/${totalBases} 个网点已催办`
                    : `Cruzado com JMS • ${totalDone}/${totalBases} bases cobradas nesta sessão`
                  : isZh
                    ? "基于当日表格 • 可点击右侧关联 JMS 精准筛选"
                    : "Baseado na planilha do dia • Clique ao lado para cruzar com o JMS"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenJms();
              }}
              className="pill-btn h-9 px-3.5 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-bold"
            >
              <GitCompare className="h-3.5 w-3.5" />
              {jmsSummary
                ? isZh
                  ? "更新 JMS"
                  : "Atualizar JMS"
                : isZh
                  ? "关联 JMS 表格"
                  : "Cruzar com JMS"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-9 w-9 rounded-full bg-neutral-100 dark:bg-[#1F1F28] flex items-center justify-center text-neutral-500 hover:text-[#E60012]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 bg-neutral-50/80 dark:bg-[#16161E] border-b border-black/[0.05] dark:border-white/[0.06]">
          <div className="inline-flex rounded-full bg-white dark:bg-[#1E1E28] p-1 border border-black/[0.06] dark:border-white/[0.08]">
            {(
              [
                {
                  id: "foco",
                  label: isZh
                    ? "重点（滞留网点 + 未核销）"
                    : "Foco (Em Base + Sem Prestação)",
                },
                {
                  id: "devolucao",
                  label: isZh ? "申请退件" : "Solicitar Devolução",
                },
                { id: "todas", label: isZh ? "全部" : "Todas" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFocus(tab.id)}
                className={`pill-btn px-3 py-1 text-xs font-semibold ${
                  focus === tab.id
                    ? "bg-[#E60012] text-white"
                    : "text-neutral-500 dark:text-neutral-400"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative flex items-center">
            <Search className="h-3.5 w-3.5 text-neutral-400 absolute left-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isZh ? "搜索网点或负责人..." : "Filtrar base ou @menção..."}
              className="h-8 w-52 rounded-full bg-white dark:bg-[#1E1E28] border border-black/[0.08] dark:border-white/10 pl-8 pr-3 text-xs focus:outline-none focus:ring-1 focus:ring-[#E60012]"
            />
          </div>
        </div>

        {/* Base Cards List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {baseGroups.length === 0 ? (
            <p className="text-xs text-neutral-400 text-center py-12">
              {isZh
                ? "当前筛选条件下暂无待催办网点。"
                : "Nenhuma pendência encontrada para o filtro atual. Importe a planilha do dia ou ajuste os filtros."}
            </p>
          ) : (
            baseGroups.map((g) => {
              const isDone = Boolean(doneBases[g.base]);
              const isExpanded = expandedBase === g.base;
              const selectedTpl =
                templateOverrides[g.base] || g.defaultTemplateId;

              return (
                <div
                  key={g.base}
                  className={`rounded-2xl border p-4 transition ${
                    isDone
                      ? "bg-emerald-500/5 border-emerald-500/30"
                      : "bg-neutral-50 dark:bg-[#191922] border-black/[0.06] dark:border-white/[0.08]"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-extrabold">{g.base}</span>
                        <span className="rounded-full bg-[#FFF0F1] dark:bg-[#E60012]/20 text-[#E60012] px-2.5 py-0.5 text-[11px] font-mono font-bold">
                          {g.qtd.toLocaleString("pt-BR")}{" "}
                          {g.qtd === 1 ? "pacote" : "pacotes"} •{" "}
                          {formatBRL(g.valor)}
                        </span>
                        {isDone && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 text-white px-2 py-0.5 text-[10px] font-bold">
                            <Check className="h-3 w-3" />
                            Cobrada
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 truncate">
                        {g.mention
                          ? g.mention
                          : "⚠️ Marcação pendente na planilha Retornos e Marcações"}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={selectedTpl}
                        onChange={(e) =>
                          setTemplateOverrides((prev) => ({
                            ...prev,
                            [g.base]: e.target.value,
                          }))
                        }
                        className="h-9 max-w-[210px] rounded-full bg-white dark:bg-[#121218] border border-black/[0.08] dark:border-white/10 px-3 text-[11px] font-semibold focus:outline-none"
                      >
                        {COLLECTION_TEMPLATES.map((tpl) => (
                          <option key={tpl.id} value={tpl.id}>
                            {tpl.label}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedBase(isExpanded ? null : g.base)
                        }
                        className="pill-btn h-9 px-3 bg-white dark:bg-[#23232E] border border-black/[0.08] dark:border-white/10 text-xs font-semibold"
                      >
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                        Ver
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopyAndLog(g)}
                        className={`pill-btn h-9 px-4 text-xs font-bold transition ${
                          isDone
                            ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                            : "bg-[#E60012] hover:bg-[#C80010] text-white shadow-crimson-glow"
                        }`}
                      >
                        {isDone ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {isDone ? "Copiar Novamente" : "Copiar Cobrança"}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <pre className="mt-3 whitespace-pre-wrap rounded-xl bg-white dark:bg-[#121218] border border-black/[0.06] dark:border-white/[0.08] p-3.5 text-[11px] font-sans text-neutral-700 dark:text-neutral-200 leading-relaxed max-h-56 overflow-y-auto">
                      {getMessageForGroup(g)}
                    </pre>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
