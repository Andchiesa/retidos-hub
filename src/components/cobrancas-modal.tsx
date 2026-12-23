"use client";

import React, { useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileSpreadsheet,
  FileUp,
  GitCompare,
  Pencil,
  Search,
  Send,
  Settings2,
  X,
} from "lucide-react";
import { AuthUser } from "@/lib/auth";
import { ShipmentRecord } from "@/lib/excel-parser";
import {
  crossReferenceWithJms,
  CrossRefSummary,
  JmsRecord,
  parseJmsFile,
} from "@/lib/jms-matcher";
import {
  FeishuChannelId,
  loadFeishuWebhooks,
  sendToFeishuWebhook,
} from "@/lib/feishu-webhook";
import { FeishuWebhookModal } from "@/components/feishu-webhook-modal";
import { createClient } from "@/lib/supabase/client";
import { formatBRL } from "@/data/mock-dashboard";
import {
  getBaseDirectoryInfo,
  getSupervisorMention,
} from "@/data/feishu-directory";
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
  onJmsSummaryChange?: (summary: CrossRefSummary | null) => void;
  onUploadDailyExcel?: () => void;
  onOpenJms: () => void;
  onNotify: (msg: string) => void;
}

type FocusMode = "foco" | "devolucao" | "todas";

interface BaseGroup {
  base: string;
  mention: string | null;
  supervisor: string;
  supervisorMention: string | null;
  qtd: number;
  valor: number;
  maxDays: number;
  defaultTemplateId: string;
  items: Array<{
    remessa: string;
    aging: string;
    days: number;
    tratativa: string;
    valor: number;
    reason?: string;
  }>;
}

function parseAgingDays(aging?: string): number {
  if (!aging || /^\d{4}-\d{2}-\d{2}$/.test(aging)) return 0;
  const m = aging.match(/\d+/);
  return m ? Number(m[0]) : 0;
}

function getCriticalityStyle(days: number): {
  label: string;
  badgeClass: string;
} {
  if (days >= 8) {
    return {
      label: `Crítico (${days}d+)`,
      badgeClass: "bg-[#E60012] text-white",
    };
  }
  if (days >= 4) {
    return {
      label: `Alta (${days}d)`,
      badgeClass: "bg-orange-500 text-white",
    };
  }
  if (days >= 2) {
    return {
      label: `Atenção (${days}d)`,
      badgeClass: "bg-amber-400 text-neutral-950",
    };
  }
  return {
    label: days === 1 ? "1 dia" : "D0",
    badgeClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  };
}

export function CobrancasModal({
  open,
  onClose,
  user,
  shipments,
  jmsSummary,
  onJmsSummaryChange,
  onUploadDailyExcel,
  onOpenJms,
  onNotify,
}: CobrancasModalProps) {
  const { lang } = useLanguage();
  const isZh = lang === "zh";

  const jmsInputRef = useRef<HTMLInputElement>(null);
  const [localJmsMap, setLocalJmsMap] = useState<Map<string, JmsRecord> | null>(
    null
  );
  const [jmsFileCount, setJmsFileCount] = useState(0);
  const [jmsLoading, setJmsLoading] = useState(false);

  const [focus, setFocus] = useState<FocusMode>("foco");
  const [minDays, setMinDays] = useState<number>(0);
  const [search, setSearch] = useState("");
  const [templateOverrides, setTemplateOverrides] = useState<
    Record<string, string>
  >({});
  const [customMessages, setCustomMessages] = useState<Record<string, string>>(
    {}
  );
  const [expandedBase, setExpandedBase] = useState<string | null>(null);
  const [doneBases, setDoneBases] = useState<Record<string, boolean>>({});
  const [webhookModalOpen, setWebhookModalOpen] = useState(false);
  const [targetChannel, setTargetChannel] = useState<FeishuChannelId>("teste");
  const [sendingBase, setSendingBase] = useState<string | null>(null);

  const handleUploadJmsHere = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setJmsLoading(true);
    try {
      const merged = new Map<string, JmsRecord>(localJmsMap ?? []);
      let addedFiles = 0;
      for (const file of files) {
        const parsed = await parseJmsFile(file);
        if (parsed.size > 0) {
          addedFiles += 1;
          for (const [k, v] of parsed.entries()) {
            merged.set(k, v);
          }
        }
      }
      if (addedFiles === 0) {
        onNotify("Nenhuma remessa localizada no(s) arquivo(s) JMS enviado(s).");
      } else {
        setLocalJmsMap(merged);
        setJmsFileCount((c) => c + addedFiles);
        const nextSummary = crossReferenceWithJms(shipments, merged);
        onJmsSummaryChange?.(nextSummary);
        onNotify(
          `JMS cruzado: ${nextSummary.matchedInJms.toLocaleString("pt-BR")} remessas localizadas (${merged.size.toLocaleString("pt-BR")} IDs únicos)!`
        );
      }
    } catch {
      onNotify("Erro ao ler arquivo(s) JMS (.xlsx ou .csv).");
    } finally {
      setJmsLoading(false);
      if (jmsInputRef.current) jmsInputRef.current.value = "";
    }
  };

  const handleClearJmsHere = () => {
    setLocalJmsMap(null);
    setJmsFileCount(0);
    onJmsSummaryChange?.(null);
    onNotify("Lotes JMS limpos.");
  };

  const hasRealWaybills = useMemo(
    () =>
      shipments.some(
        (s) =>
          s.remessa && !s.remessa.startsWith("SNAP-") && /\d{8,}/.test(s.remessa)
      ),
    [shipments]
  );

  const baseGroups = useMemo<BaseGroup[]>(() => {
    const map = new Map<string, BaseGroup>();

    const addEntry = (entry: {
      base: string;
      supervisor: string;
      remessa: string;
      aging: string;
      tratativa: string;
      valor: number;
      count: number;
      defaultTpl: string;
      reason?: string;
    }) => {
      const days = parseAgingDays(entry.aging);
      if (minDays > 0 && days < minDays) return;

      const b = entry.base || "Sem Base";
      const dir = getBaseDirectoryInfo(b);
      const supName = dir?.supervisor || entry.supervisor || "";
      const supMention = getSupervisorMention(supName);
      const existing = map.get(b);

      if (existing) {
        existing.qtd += entry.count;
        existing.valor += entry.valor;
        if (days > existing.maxDays) existing.maxDays = days;
        existing.items.push({
          remessa: entry.remessa,
          aging: entry.aging,
          days,
          tratativa: entry.tratativa,
          valor: entry.valor,
          reason: entry.reason,
        });
      } else {
        map.set(b, {
          base: b,
          mention: dir?.mention || null,
          supervisor: supName,
          supervisorMention: supMention,
          qtd: entry.count,
          valor: entry.valor,
          maxDays: days,
          defaultTemplateId: entry.defaultTpl,
          items: [
            {
              remessa: entry.remessa,
              aging: entry.aging,
              days,
              tratativa: entry.tratativa,
              valor: entry.valor,
              reason: entry.reason,
            },
          ],
        });
      }
    };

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

        addEntry({
          base: item.shipment.base,
          supervisor: item.shipment.supervisor,
          remessa: item.shipment.remessa,
          aging: item.shipment.aging,
          tratativa: item.shipment.tratativa,
          valor: item.shipment.valor,
          count: item.shipment.count ?? 1,
          defaultTpl:
            item.recommendedTemplateId ||
            matchTemplateForTratativa(item.shipment.tratativa).id,
          reason: item.reason,
        });
      }
    } else {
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

        addEntry({
          base: r.base,
          supervisor: r.supervisor,
          remessa: r.remessa,
          aging: r.aging,
          tratativa: r.tratativa,
          valor: r.valor,
          count: r.count ?? 1,
          defaultTpl: matchTemplateForTratativa(r.tratativa).id,
        });
      }
    }

    const q = search.trim().toLowerCase();
    return Array.from(map.values())
      .filter((g) => {
        if (!q) return true;
        return (
          g.base.toLowerCase().includes(q) ||
          (g.mention || "").toLowerCase().includes(q) ||
          (g.supervisorMention || "").toLowerCase().includes(q) ||
          g.supervisor.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.valor - a.valor);
  }, [jmsSummary, shipments, focus, minDays, search]);

  if (!open) return null;

  // All real individual IDs sorted by criticality (days desc, then valor desc) for JMS lookup
  const allFilteredRealIds = baseGroups
    .flatMap((g) => g.items)
    .filter((i) => i.remessa && !i.remessa.startsWith("SNAP-"))
    .sort((a, b) => b.days - a.days || b.valor - a.valor);

  const handleCopy1000Ids = async () => {
    const batch = allFilteredRealIds.slice(0, 1000).map((i) => i.remessa);
    if (batch.length === 0) {
      onNotify(
        "Inclua a planilha do dia (.xlsx) para copiar os IDs individuais para o JMS."
      );
      return;
    }
    try {
      await navigator.clipboard.writeText(batch.join("\n"));
      onNotify(
        `${batch.length.toLocaleString("pt-BR")} IDs mais críticos copiados! Cole direto na consulta do JMS.`
      );
    } catch {
      onNotify("Não foi possível copiar os IDs automaticamente.");
    }
  };

  const handleDownload2000Xlsx = () => {
    const batch = allFilteredRealIds.slice(0, 2000);
    if (batch.length === 0) {
      onNotify(
        "Inclua a planilha do dia (.xlsx) para gerar o lote de até 2.000 IDs para o JMS."
      );
      return;
    }
    const wsData = [
      ["Número de pedido JMS"],
      ...batch.map((i) => [i.remessa]),
    ];
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Consulta_JMS");
    XLSX.writeFile(wb, `Lote_JMS_${batch.length}_IDs.xlsx`);
    onNotify(
      `Planilha com ${batch.length.toLocaleString("pt-BR")} IDs gerada para subir no JMS!`
    );
  };

  const getDefaultMessageForGroup = (g: BaseGroup) => {
    const tplId = templateOverrides[g.base] || g.defaultTemplateId;
    const template =
      COLLECTION_TEMPLATES.find((t) => t.id === tplId) ||
      COLLECTION_TEMPLATES[2];
    const msg = buildCollectionMessage({
      base: g.base,
      mention: g.mention,
      supervisorMention: g.supervisorMention,
      template,
      remessas: g.items.slice(0, 30).map((i) => ({
        remessa: i.remessa,
        aging: i.aging,
        tratativa: i.tratativa,
        valor: i.valor,
        valorFormatted: formatBRL(i.valor),
      })),
    });
    return g.items.length > 30
      ? `${msg}\n... e mais ${g.items.length - 30} remessas.`
      : msg;
  };

  const getActiveMessageForGroup = (g: BaseGroup) =>
    customMessages[g.base] ?? getDefaultMessageForGroup(g);

  const handleCopyAndLog = async (g: BaseGroup) => {
    const text = getActiveMessageForGroup(g);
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

    const supabase = createClient();
    if (supabase && process.env.NEXT_PUBLIC_DEMO_MODE !== "true") {
      supabase
        .from("collection_logs")
        .insert({
          user_id: user.id,
          base: g.base,
          mention: [g.mention, g.supervisorMention].filter(Boolean).join(" "),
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

  const handleSendFeishu = async (g: BaseGroup) => {
    const cfg = loadFeishuWebhooks();
    const entry = cfg[targetChannel];
    if (!entry?.url?.trim()) {
      setWebhookModalOpen(true);
      onNotify(
        `Configure a URL do Webhook (${targetChannel.toUpperCase()}) para enviar direto ao Feishu.`
      );
      return;
    }
    const msg = getActiveMessageForGroup(g);
    setSendingBase(g.base);
    const res = await sendToFeishuWebhook({
      webhookUrl: entry.url,
      secret: entry.secret,
      title: `Cobrança • ${g.base} (${g.qtd} ${g.qtd === 1 ? "pacote" : "pacotes"})`,
      text: msg,
    });
    setSendingBase(null);
    if (res.ok) {
      setDoneBases((prev) => ({ ...prev, [g.base]: true }));
      onNotify(
        `Cobrança de ${g.base} enviada direto para o Feishu (${targetChannel.toUpperCase()})!`
      );
    } else {
      onNotify(`Erro ao enviar ao Feishu: ${res.error || "tente novamente"}`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-6">
      <FeishuWebhookModal
        open={webhookModalOpen}
        onClose={() => setWebhookModalOpen(false)}
        onNotify={onNotify}
      />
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
                    ? "基于当日表格 • 支持导出1000/2000单号至JMS查询"
                    : "Baseado na planilha do dia • Exporte até 1.000/2.000 IDs para consultar no JMS"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={jmsInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              multiple
              onChange={handleUploadJmsHere}
              className="hidden"
            />
            <button
              type="button"
              onClick={handleCopy1000Ids}
              title="Copiar até 1.000 IDs mais críticos para colar no JMS"
              className="pill-btn h-9 px-3 bg-neutral-100 dark:bg-[#1F1F28] text-neutral-700 dark:text-neutral-200 hover:text-[#E60012] text-[11px] font-bold"
            >
              <Copy className="h-3.5 w-3.5" />
              1. Copiar 1.000 IDs
            </button>
            <button
              type="button"
              onClick={handleDownload2000Xlsx}
              title="Baixar planilha .xlsx com até 2.000 IDs para importar no JMS"
              className="pill-btn h-9 px-3 bg-neutral-100 dark:bg-[#1F1F28] text-neutral-700 dark:text-neutral-200 hover:text-[#E60012] text-[11px] font-bold"
            >
              <Download className="h-3.5 w-3.5" />
              Lote 2.000 (.xlsx)
            </button>
            <button
              type="button"
              disabled={jmsLoading}
              onClick={() => jmsInputRef.current?.click()}
              title="Subir 1 ou mais arquivos baixados do JMS direto aqui"
              className="pill-btn h-9 px-3.5 bg-[#E60012] hover:bg-[#C80010] text-white text-xs font-bold shadow-crimson-glow disabled:opacity-60"
            >
              <FileUp className="h-3.5 w-3.5" />
              {jmsLoading
                ? "Cruzando..."
                : jmsFileCount > 0 || jmsSummary
                  ? "+ Adicionar Lote JMS"
                  : "2. Subir Retorno JMS"}
            </button>
            {(jmsFileCount > 0 || jmsSummary) && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenJms();
                  }}
                  title="Abrir tabela detalhada do cruzamento JMS"
                  className="pill-btn h-9 px-3 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-[11px] font-bold"
                >
                  <GitCompare className="h-3.5 w-3.5" />
                  Ver Tabela JMS
                </button>
                <button
                  type="button"
                  onClick={handleClearJmsHere}
                  className="pill-btn h-9 px-2.5 bg-neutral-100 dark:bg-[#1F1F28] text-neutral-500 hover:text-[#E60012] text-[11px] font-bold"
                >
                  Limpar
                </button>
              </>
            )}
            <select
              value={targetChannel}
              onChange={(e) =>
                setTargetChannel(e.target.value as FeishuChannelId)
              }
              title="Grupo de destino do disparo automático no Feishu"
              className="h-9 rounded-full bg-neutral-100 dark:bg-[#1F1F28] text-neutral-700 dark:text-neutral-200 px-3 text-[11px] font-bold focus:outline-none"
            >
              <option value="teste">Feishu: Grupo Teste</option>
              <option value="base">Feishu: Grupo Base</option>
              <option value="franquia">Feishu: Grupo Franquia</option>
            </select>
            <button
              type="button"
              onClick={() => setWebhookModalOpen(true)}
              title="Configurar Webhooks dos grupos do Feishu"
              className="pill-btn h-9 px-3 bg-neutral-100 dark:bg-[#1F1F28] text-neutral-700 dark:text-neutral-200 hover:text-[#E60012] text-[11px] font-bold"
            >
              <Settings2 className="h-3.5 w-3.5" />
              Webhooks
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

        {/* Snapshot Mode Guard Banner (prevents SNAP-xxxx in collections) */}
        {!hasRealWaybills && (
          <div className="px-6 py-3 bg-amber-50 dark:bg-amber-500/10 border-b border-amber-500/25 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200">
            <div className="flex items-start gap-2.5 max-w-2xl">
              <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
              <p>
                <strong>Modo Histórico (resumo sem IDs individuais):</strong> os
                códigos <code>SNAP-...</code> são apenas o resumo salvo no
                histórico. Para gerar cobranças com os{" "}
                <strong>IDs reais das remessas</strong> e cruzar com o JMS,
                importe a planilha detalhada do dia.
              </p>
            </div>
            {onUploadDailyExcel && (
              <button
                type="button"
                onClick={onUploadDailyExcel}
                className="pill-btn h-8 px-3.5 bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold shrink-0"
              >
                <FileUp className="h-3.5 w-3.5" />
                Subir Planilha do Dia
              </button>
            )}
          </div>
        )}

        {/* Inline JMS Summary Strip when JMS is active */}
        {jmsSummary && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-2 bg-[#FFF0F1]/60 dark:bg-[#E60012]/[0.08] border-b border-[#E60012]/15 text-[11px]">
            <span className="font-bold text-neutral-700 dark:text-neutral-200">
              JMS ativo: {jmsSummary.matchedInJms.toLocaleString("pt-BR")} de{" "}
              {jmsSummary.total.toLocaleString("pt-BR")} remessas cruzadas
              {localJmsMap
                ? ` • ${localJmsMap.size.toLocaleString("pt-BR")} IDs únicos (${jmsFileCount} lote${jmsFileCount === 1 ? "" : "s"})`
                : ""}
            </span>
            <div className="flex flex-wrap items-center gap-2 font-mono font-bold">
              <span className="px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-700 dark:text-purple-300">
                Devolução: {jmsSummary.devolucaoQtd}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#E60012]/15 text-[#E60012]">
                Cobrar: {jmsSummary.cobrarQtd}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300">
                Atenção: {jmsSummary.atencaoQtd}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                Resolvidos: {jmsSummary.resolvidoQtd}
              </span>
            </div>
          </div>
        )}

        {/* Filter Bar: Focus + Aging Criticality + Search */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-6 py-3 bg-neutral-50/80 dark:bg-[#16161E] border-b border-black/[0.05] dark:border-white/[0.06]">
          <div className="flex flex-wrap items-center gap-2">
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

            {/* Aging Criticality Filter */}
            <div className="inline-flex items-center gap-1 rounded-full bg-white dark:bg-[#1E1E28] px-2 py-1 border border-black/[0.06] dark:border-white/[0.08]">
              <span className="text-[10px] font-mono uppercase text-neutral-400 pl-1">
                Dias:
              </span>
              {[
                { val: 0, label: "Todos" },
                { val: 2, label: ">1d" },
                { val: 4, label: "≥4d" },
                { val: 8, label: "≥8d" },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setMinDays(opt.val)}
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold transition ${
                    minDays === opt.val
                      ? "bg-[#111217] dark:bg-white text-white dark:text-[#111217]"
                      : "text-neutral-500 dark:text-neutral-400 hover:text-[#E60012]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative flex items-center">
            <Search className="h-3.5 w-3.5 text-neutral-400 absolute left-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isZh ? "搜索网点或负责人..." : "Filtrar base ou @menção..."
              }
              className="h-8 w-48 rounded-full bg-white dark:bg-[#1E1E28] border border-black/[0.08] dark:border-white/10 pl-8 pr-3 text-xs focus:outline-none focus:ring-1 focus:ring-[#E60012]"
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
              const crit = getCriticalityStyle(g.maxDays);
              const topValItem = [...g.items].sort((a, b) => b.valor - a.valor)[0];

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
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${crit.badgeClass}`}
                        >
                          {crit.label}
                        </span>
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
                        {[g.mention, g.supervisorMention]
                          .filter(Boolean)
                          .join(" ") ||
                          "⚠️ Marcação pendente na planilha Retornos e Marcações"}
                      </p>
                      {topValItem && !topValItem.remessa.startsWith("SNAP-") && (
                        <p className="text-[10px] font-mono text-neutral-400 mt-0.5 truncate">
                          Maior valor: {topValItem.remessa}
                          {topValItem.aging ? ` (${topValItem.aging})` : ""} •{" "}
                          {formatBRL(topValItem.valor)}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={selectedTpl}
                        onChange={(e) => {
                          const nextTpl = e.target.value;
                          setTemplateOverrides((prev) => ({
                            ...prev,
                            [g.base]: nextTpl,
                          }));
                          // Clear manual edit when switching template
                          setCustomMessages((prev) => {
                            const copy = { ...prev };
                            delete copy[g.base];
                            return copy;
                          });
                        }}
                        className="h-9 max-w-[200px] rounded-full bg-white dark:bg-[#121218] border border-black/[0.08] dark:border-white/10 px-3 text-[11px] font-semibold focus:outline-none"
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
                        <Pencil className="h-3 w-3" />
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                        Editar
                      </button>

                      <button
                        type="button"
                        disabled={sendingBase === g.base}
                        onClick={() => handleSendFeishu(g)}
                        className="pill-btn h-9 px-3.5 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 hover:bg-[#E60012] dark:hover:bg-[#E60012] dark:hover:text-white text-xs font-bold transition disabled:opacity-50"
                      >
                        <Send className="h-3.5 w-3.5" />
                        {sendingBase === g.base ? "Enviando..." : "Enviar Feishu"}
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
                    <div className="mt-3 space-y-1.5">
                      <textarea
                        rows={8}
                        value={getActiveMessageForGroup(g)}
                        onChange={(e) =>
                          setCustomMessages((prev) => ({
                            ...prev,
                            [g.base]: e.target.value,
                          }))
                        }
                        className="w-full rounded-xl bg-white dark:bg-[#121218] border border-[#E60012]/35 p-3.5 text-[11px] font-sans text-neutral-700 dark:text-neutral-200 leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#E60012]/30"
                      />
                    </div>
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
