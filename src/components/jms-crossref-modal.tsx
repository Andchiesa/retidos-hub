"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  FileUp,
  GitCompare,
  RotateCcw,
  Search,
  ShieldAlert,
  X,
} from "lucide-react";
import { ShipmentRecord } from "@/lib/excel-parser";
import {
  crossReferenceWithJms,
  CrossRefStatus,
  CrossRefSummary,
  JmsRecord,
  parseJmsFile,
} from "@/lib/jms-matcher";
import { formatBRL } from "@/data/mock-dashboard";
import { getBaseDirectoryInfo } from "@/data/feishu-directory";
import {
  buildCollectionMessage,
  COLLECTION_TEMPLATES,
  matchTemplateForTratativa,
} from "@/data/collection-templates";

interface JmsCrossRefModalProps {
  open: boolean;
  onClose: () => void;
  shipments: ShipmentRecord[];
  initialFilter?: CrossRefStatus | "TODOS";
  onSummaryChange?: (summary: CrossRefSummary) => void;
  onNotify: (msg: string) => void;
}

export function JmsCrossRefModal({
  open,
  onClose,
  shipments,
  initialFilter = "DEVOLUCAO",
  onSummaryChange,
  onNotify,
}: JmsCrossRefModalProps) {
  const jmsInputRef = useRef<HTMLInputElement>(null);
  const [jmsMap, setJmsMap] = useState<Map<string, JmsRecord> | null>(null);
  const [jmsFileNames, setJmsFileNames] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<CrossRefStatus | "TODOS">(
    initialFilter
  );
  const [search, setSearch] = useState("");

  const hasRealWaybills = useMemo(
    () =>
      shipments.some(
        (s) =>
          s.remessa && !s.remessa.startsWith("SNAP-") && /\d{8,}/.test(s.remessa)
      ),
    [shipments]
  );

  const summary = useMemo(() => {
    if (!jmsMap) return null;
    return crossReferenceWithJms(shipments, jmsMap);
  }, [shipments, jmsMap]);

  useEffect(() => {
    if (summary) {
      onSummaryChange?.(summary);
    }
  }, [summary, onSummaryChange]);

  useEffect(() => {
    if (open) {
      setStatusFilter(initialFilter);
    }
  }, [open, initialFilter]);

  const visibleItems = useMemo(() => {
    if (!summary) return [];
    const q = search.trim().toLowerCase();
    return summary.items
      .filter((item) => {
        if (statusFilter !== "TODOS" && item.status !== statusFilter) return false;
        if (
          q &&
          !item.shipment.remessa.toLowerCase().includes(q) &&
          !item.shipment.base.toLowerCase().includes(q) &&
          !item.shipment.tratativa.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .slice(0, 120);
  }, [summary, statusFilter, search]);

  if (!open) return null;

  const handleUploadJms = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setLoading(true);
    try {
      const merged = new Map<string, JmsRecord>(jmsMap ?? []);
      const addedNames: string[] = [];
      let totalParsed = 0;

      for (const file of files) {
        const parsed = await parseJmsFile(file);
        if (parsed.size > 0) {
          totalParsed += parsed.size;
          addedNames.push(file.name);
          for (const [k, v] of parsed.entries()) {
            merged.set(k, v);
          }
        }
      }

      if (totalParsed === 0) {
        onNotify(
          "Não encontramos a coluna de Remessa/Waybill no(s) arquivo(s) JMS enviado(s)."
        );
      } else {
        setJmsMap(merged);
        setJmsFileNames((prev) => Array.from(new Set([...prev, ...addedNames])));
        onNotify(
          `${addedNames.length} lote(s) JMS adicionado(s) — total acumulado: ${merged.size.toLocaleString("pt-BR")} IDs únicos!`
        );
      }
    } catch {
      onNotify("Erro ao ler arquivo do JMS (.xlsx ou .csv).");
    } finally {
      setLoading(false);
      if (jmsInputRef.current) jmsInputRef.current.value = "";
    }
  };

  const handleClearJms = () => {
    setJmsMap(null);
    setJmsFileNames([]);
    onNotify("Lotes JMS limpos.");
  };

  const handleCopyBaseCollection = (base: string) => {
    if (!summary) return;
    const activeStatus = statusFilter === "DEVOLUCAO" ? "DEVOLUCAO" : "COBRAR";
    const baseItems = summary.items.filter(
      (i) => i.status === activeStatus && i.shipment.base === base
    );
    if (baseItems.length === 0) return;

    const dir = getBaseDirectoryInfo(base);
    const primaryItem = baseItems[0];
    const templateById = primaryItem?.recommendedTemplateId
      ? COLLECTION_TEMPLATES.find(
          (t) => t.id === primaryItem.recommendedTemplateId
        )
      : undefined;
    const template =
      activeStatus === "DEVOLUCAO"
        ? COLLECTION_TEMPLATES[0]
        : templateById ||
          matchTemplateForTratativa(primaryItem?.shipment.tratativa || "");

    const text = buildCollectionMessage({
      base,
      mention: dir?.mention,
      template,
      remessas: baseItems.slice(0, 30).map((i) => ({
        remessa: i.shipment.remessa,
        aging: i.shipment.aging,
        tratativa: i.shipment.tratativa,
        valorFormatted: formatBRL(i.shipment.valor),
      })),
    });

    const finalText =
      baseItems.length > 30
        ? `${text}\n... e mais ${baseItems.length - 30} remessas.`
        : text;

    navigator.clipboard?.writeText(finalText).catch(() => {});
    onNotify(
      `Cobrança (${baseItems.length === 1 ? "singular" : "plural"}) da base ${base} copiada!`
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-6">
      <input
        ref={jmsInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        multiple
        onChange={handleUploadJms}
        className="hidden"
      />

      <div className="w-full max-w-6xl max-h-[92vh] rounded-[28px] bg-white dark:bg-[#121218] border border-black/10 dark:border-white/10 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-black/[0.06] dark:border-white/[0.08]">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl jt-crimson-gradient text-white shadow-crimson-glow">
              <GitCompare className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-base sm:text-lg font-extrabold">
                Cruzamento Cirúrgico — Planilha × JMS
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Suba o arquivo exportado do JMS (.xlsx ou .csv) para separar o que já foi baixado do que exige cobrança real
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="pill-btn h-9 w-9 bg-neutral-100 dark:bg-[#1F1F28] text-neutral-600 dark:text-neutral-300 hover:bg-[#E60012] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Upload Dropzone / Active File Bar */}
          <div className="rounded-3xl border-2 border-dashed border-[#E60012]/30 bg-[#FFF0F1]/40 dark:bg-[#E60012]/[0.06] p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E60012] text-white shadow-crimson-glow">
                <FileUp className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold">
                  {jmsFileNames.length === 1
                    ? `Arquivo JMS ativo: ${jmsFileNames[0]}`
                    : jmsFileNames.length > 1
                      ? `${jmsFileNames.length} lotes JMS acumulados`
                      : "Carregar arquivo(s) exportado(s) do JMS"}
                </p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  {summary && jmsMap
                    ? `${summary.matchedInJms.toLocaleString(
                        "pt-BR"
                      )} de ${summary.total.toLocaleString(
                        "pt-BR"
                      )} remessas localizadas no JMS • ${jmsMap.size.toLocaleString(
                        "pt-BR"
                      )} IDs únicos lidos do arquivo`
                    : `${shipments.length.toLocaleString(
                        "pt-BR"
                      )} remessas da planilha prontas para cruzamento (não precisa converter coluna A)`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {jmsFileNames.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearJms}
                  className="pill-btn h-10 px-4 bg-white dark:bg-[#1A1A24] border border-black/10 dark:border-white/10 text-neutral-600 dark:text-neutral-300 hover:border-[#E60012] hover:text-[#E60012] text-xs font-semibold"
                >
                  Limpar
                </button>
              )}
              <button
                type="button"
                disabled={loading}
                onClick={() => jmsInputRef.current?.click()}
                className="pill-btn h-10 px-5 bg-[#E60012] hover:bg-[#C80010] text-white text-xs font-semibold shadow-crimson-glow disabled:opacity-60"
              >
                {loading
                  ? "Cruzando dados..."
                  : jmsFileNames.length > 0
                    ? "+ Adicionar Lote JMS"
                    : "Selecionar Arquivo(s) JMS"}
              </button>
            </div>
          </div>

          {!hasRealWaybills && (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 px-4 py-3 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200">
              <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">
                  Modo Histórico (resumo sem IDs individuais)
                </p>
                <p className="mt-0.5 text-amber-800/90 dark:text-amber-200/80">
                  O painel está exibindo o resumo salvo no histórico. Para cruzar
                  os IDs do JMS com as remessas do dia, importe primeiro a
                  planilha detalhada (<code>Retidos e Sem Mov - Detalhamento XX-XX.xlsx</code>)
                  usando o botão <strong>Incluir Planilha</strong> no topo do
                  dashboard e depois suba o arquivo do JMS aqui.
                </p>
              </div>
            </div>
          )}

          {summary && (
            <>
              {/* 4 KPI Buckets (including Solicitar Devolução) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <button
                  type="button"
                  onClick={() => setStatusFilter("DEVOLUCAO")}
                  className={`text-left rounded-3xl p-4 border transition ${
                    statusFilter === "DEVOLUCAO"
                      ? "bg-purple-50 dark:bg-purple-500/15 border-purple-500"
                      : "bg-neutral-50 dark:bg-[#181820] border-black/[0.06] dark:border-white/[0.08]"
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold text-purple-600 dark:text-purple-400">
                    <span>Solicitar Devolução</span>
                    <RotateCcw className="h-4 w-4" />
                  </div>
                  <p className="text-xl font-extrabold font-mono mt-1.5">
                    {formatBRL(summary.devolucaoValor)}
                  </p>
                  <p className="text-[11px] text-neutral-500 mt-0.5">
                    {summary.devolucaoQtd} casos ({summary.finalizadoresQtd} finaliz. • {summary.criterio3xQtd} 3×)
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setStatusFilter("COBRAR")}
                  className={`text-left rounded-3xl p-4 border transition ${
                    statusFilter === "COBRAR"
                      ? "bg-[#FFF0F1] dark:bg-[#E60012]/15 border-[#E60012]"
                      : "bg-neutral-50 dark:bg-[#181820] border-black/[0.06] dark:border-white/[0.08]"
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold text-[#E60012]">
                    <span>Cobrança Cirúrgica</span>
                    <ShieldAlert className="h-4 w-4" />
                  </div>
                  <p className="text-xl font-extrabold font-mono mt-1.5">
                    {formatBRL(summary.cobrarValor)}
                  </p>
                  <p className="text-[11px] text-neutral-500 mt-0.5">
                    {summary.cobrarQtd.toLocaleString("pt-BR")} remessas sem baixa
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setStatusFilter("ATENCAO")}
                  className={`text-left rounded-3xl p-4 border transition ${
                    statusFilter === "ATENCAO"
                      ? "bg-amber-50 dark:bg-amber-500/15 border-amber-500"
                      : "bg-neutral-50 dark:bg-[#181820] border-black/[0.06] dark:border-white/[0.08]"
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold text-amber-600 dark:text-amber-400">
                    <span>Atenção / Inválidos</span>
                    <AlertTriangle className="h-4 w-4" />
                  </div>
                  <p className="text-xl font-extrabold font-mono mt-1.5">
                    {formatBRL(summary.atencaoValor)}
                  </p>
                  <p className="text-[11px] text-neutral-500 mt-0.5">
                    {summary.atencaoQtd.toLocaleString("pt-BR")} em rota ou base ≠ destino
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setStatusFilter("RESOLVIDO")}
                  className={`text-left rounded-3xl p-4 border transition ${
                    statusFilter === "RESOLVIDO"
                      ? "bg-emerald-50 dark:bg-emerald-500/15 border-emerald-500"
                      : "bg-neutral-50 dark:bg-[#181820] border-black/[0.06] dark:border-white/[0.08]"
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    <span>Já Resolvidos</span>
                    <CheckCircle2 className="h-4 w-4" />
                  </div>
                  <p className="text-xl font-extrabold font-mono mt-1.5">
                    {formatBRL(summary.resolvidoValor)}
                  </p>
                  <p className="text-[11px] text-neutral-500 mt-0.5">
                    {summary.resolvidoQtd.toLocaleString("pt-BR")} entregues no JMS
                  </p>
                </button>
              </div>

              {/* Search + Filter Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex items-center w-full sm:w-72">
                  <Search className="h-4 w-4 text-neutral-400 absolute left-3.5" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filtrar remessa, base ou tratativa..."
                    className="w-full h-9 rounded-full bg-neutral-100 dark:bg-[#1B1B24] pl-10 pr-4 text-xs focus:outline-none focus:ring-2 focus:ring-[#E60012]/30"
                  />
                </div>

                <div className="inline-flex rounded-full bg-neutral-100 dark:bg-[#1B1B24] p-1">
                  {(["DEVOLUCAO", "COBRAR", "ATENCAO", "RESOLVIDO", "TODOS"] as const).map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusFilter(st)}
                        className={`pill-btn px-3 py-1 text-[11px] font-semibold ${
                          statusFilter === st
                            ? "bg-[#111217] dark:bg-[#E60012] text-white"
                            : "text-neutral-500 dark:text-neutral-400"
                        }`}
                      >
                        {st === "DEVOLUCAO"
                          ? "Devolução"
                          : st === "COBRAR"
                            ? "Cobrar"
                            : st === "ATENCAO"
                              ? "Atenção"
                              : st === "RESOLVIDO"
                                ? "Resolvidos"
                                : "Todos"}
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* Results Table */}
              <div className="overflow-x-auto rounded-2xl border border-black/[0.06] dark:border-white/[0.08]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 dark:bg-[#181820] text-neutral-500 dark:text-neutral-400">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">Remessa</th>
                      <th className="py-2.5 px-3 font-semibold">Destino × Base Recente</th>
                      <th className="py-2.5 px-3 font-semibold">Validação</th>
                      <th className="py-2.5 px-3 font-semibold">Bipe / Retorno JMS</th>
                      <th className="py-2.5 px-3 font-semibold text-right">
                        Valor
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right">
                        Ação
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                    {visibleItems.map((item) => (
                      <tr
                        key={`${item.shipment.sheet}-${item.shipment.remessa}`}
                        className="hover:bg-neutral-50/80 dark:hover:bg-white/[0.02]"
                      >
                        <td className="py-2.5 px-3 font-mono font-semibold">
                          <div>{item.shipment.remessa}</div>
                          <div className="text-[10px] font-sans font-normal text-neutral-400">
                            {item.shipment.tratativa}
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-bold">{item.shipment.base}</div>
                          {item.jms?.baseMaisRecente && (
                            <div className="text-[10px] text-neutral-500">
                              Último: {item.jms.baseMaisRecente}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3">
                          {item.jms ? (
                            <span
                              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                item.jms.validacao === "Válido"
                                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                  : "bg-neutral-200 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300"
                              }`}
                            >
                              {item.jms.validacao}
                            </span>
                          ) : (
                            <span className="text-[10px] text-neutral-400">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              item.status === "DEVOLUCAO"
                                ? "bg-purple-500/15 text-purple-700 dark:text-purple-300"
                                : item.status === "COBRAR"
                                  ? "bg-[#E60012]/10 text-[#E60012]"
                                  : item.status === "ATENCAO"
                                    ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                                    : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                            }`}
                          >
                            {item.reason}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold">
                          {formatBRL(item.shipment.valor)}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          {item.status === "COBRAR" && (
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyBaseCollection(item.shipment.base)
                              }
                              className="pill-btn h-7 px-2.5 bg-[#111217] dark:bg-white text-white dark:text-[#111217] text-[10px] font-semibold hover:bg-[#E60012] dark:hover:bg-[#E60012] dark:hover:text-white"
                            >
                              <Copy className="h-3 w-3" />
                              Cobrar Base
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
