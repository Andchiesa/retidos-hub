"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { toBlob, toPng } from "html-to-image";
import {
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  Pencil,
  RotateCcw,
  Send,
  Settings2,
  X,
} from "lucide-react";
import {
  FEISHU_RMS,
  FeishuChannelId,
  FeishuRmName,
  loadFeishuWebhooks,
  matchFeishuRmName,
  sendFileToFeishuChat,
  sendToFeishuWebhook,
} from "@/lib/feishu-webhook";
import { FeishuWebhookModal } from "@/components/feishu-webhook-modal";
import { PillDropdown } from "@/components/pill-dropdown";
import {
  buildTreatedReportWorkbook,
  CRITICAL_TRATATIVAS,
  groupByBaseForTratativa,
  groupByTratativa,
  PivotRow,
  SheetKind,
  ShipmentRecord,
} from "@/lib/excel-parser";
import { formatBRL, RESPONSAVEIS_FEISHU } from "@/data/mock-dashboard";

const REPORT_MENTION_USERS: Array<{ name: string; email: string }> = [
  // Willie
  {
    name: "Bruno Sotelo de Souza Henrique",
    email: "bruno.sotelo@jtexpress.com.br",
  },
  {
    name: "ANA CAROLINA DE ALMEIDA GOMES",
    email: "ana.carolina.dealmeida@jtexpress.com.br",
  },
  {
    name: "DEBORA DOS SANTOS PEREIRA",
    email: "debora.santos.pereira@jtexpress.com.br",
  },
  {
    name: "VANESA MATIAS DE CARVALHO",
    email: "vanesa.carvalho@jtexpress.com.br",
  },
  {
    name: "Eduardo dos Santos Costa",
    email: "eduardo_santos@jtexpress.com.br",
  },
  // Assis
  {
    name: "Luiz Alberto Sousa Marangoni",
    email: "luiz.marangoni@jtexpress.com.br",
  },
  {
    name: "EMERSON GONCALVES",
    email: "emerson.goncalves@jtexpress.com.br",
  },
  // Aurélio
  {
    name: "ADRIANO GUEDES DOS SANTOS",
    email: "adriano.guedes@jtexpress.com.br",
  },
  {
    name: "ELTON ROCHA SCHUMACKER",
    email: "elton.schumacker@jtexpress.com.br",
  },
  {
    name: "JEFERSON DE SOUZA FERREIRA",
    email: "jeferson.souza@jtexpress.com.br",
  },
  {
    name: "FERNANDO LIMA DOS SANTOS",
    email: "fernando.lima@jtexpress.com.br",
  },
  {
    name: "VINICIUS SILVA RODRIGUES",
    email: "vinicius.rodrigues@jtexpress.com.br",
  },
  // Sunny
  {
    name: "ANDRE LUIZ GOMES DRUMOND",
    email: "andre.drumond@jtexpress.com.br",
  },
  {
    name: "JULIO RAMOS LIMA",
    email: "julio.lima@jtexpress.com.br",
  },
  {
    name: "RAYSAN CEZARIO DA SILVA",
    email: "raysan.silva@jtexpress.com.br",
  },
];

const RM_MENTIONS_MAP: Record<FeishuRmName, string> = {
  Willie:
    "@Bruno Sotelo de Souza Henrique @ANA CAROLINA DE ALMEIDA GOMES @DEBORA DOS SANTOS PEREIRA @VANESA MATIAS DE CARVALHO @Eduardo dos Santos Costa",
  Assis: "@Luiz Alberto Sousa Marangoni @EMERSON GONCALVES",
  Aurélio:
    "@ADRIANO GUEDES DOS SANTOS @ELTON ROCHA SCHUMACKER @JEFERSON DE SOUZA FERREIRA @FERNANDO LIMA DOS SANTOS @VINICIUS SILVA RODRIGUES",
  Sunny:
    "@ANDRE LUIZ GOMES DRUMOND @JULIO RAMOS LIMA @RAYSAN CEZARIO DA SILVA @FERNANDO LIMA DOS SANTOS",
};

function getMentionsForRm(rm: string): string {
  const matched = matchFeishuRmName(rm);
  if (matched) return RM_MENTIONS_MAP[matched];
  return RM_MENTIONS_MAP.Willie;
}

interface FeishuReportModalProps {
  open: boolean;
  onClose: () => void;
  records: ShipmentRecord[];
  fileName?: string;
  defaultSheet: SheetKind;
  defaultUnit: string;
  defaultRm?: string;
  rms: string[];
  ufs: string[];
  onNotify: (msg: string) => void;
}

function PivotPrintTable({
  id,
  title,
  columnTitle,
  rows,
  onCopyImage,
  onDownloadImage,
  onRegisterRef,
}: {
  id: string;
  title: string;
  columnTitle: string;
  rows: PivotRow[];
  onCopyImage: (el: HTMLDivElement | null, title: string) => void;
  onDownloadImage: (el: HTMLDivElement | null, filename: string) => void;
  onRegisterRef?: (el: HTMLDivElement | null) => void;
}) {
  const tableRef = useRef<HTMLDivElement>(null);
  const totalQtd = rows.reduce((acc, r) => acc + r.qtd, 0);
  const totalValor = rows.reduce((acc, r) => acc + r.valor, 0);

  const setRefs = (el: HTMLDivElement | null) => {
    (tableRef as React.MutableRefObject<HTMLDivElement | null>).current = el;
    onRegisterRef?.(el);
  };

  return (
    <div className="rounded-3xl bg-neutral-50 dark:bg-[#191921] border border-black/[0.06] dark:border-white/[0.08] p-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-neutral-700 dark:text-neutral-200">
            {title}
          </h4>
          <p className="text-[11px] text-neutral-500">
            {rows.length} linhas • {totalQtd.toLocaleString("pt-BR")} remessas
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onCopyImage(tableRef.current, title)}
            className="pill-btn h-8 px-3 bg-[#E60012] hover:bg-[#C80010] text-white text-[11px] font-semibold"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            Copiar Print
          </button>
          <button
            type="button"
            onClick={() => onDownloadImage(tableRef.current, `${id}.png`)}
            className="pill-btn h-8 px-3 bg-white dark:bg-[#23232E] border border-black/[0.08] dark:border-white/10 text-neutral-700 dark:text-neutral-200 hover:border-[#E60012] text-[11px] font-semibold"
          >
            <Download className="h-3.5 w-3.5" />
            PNG
          </button>
        </div>
      </div>

      {/* Print-ready table (clean white background + J&T crimson header matching corporate report) */}
      <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
        <div ref={setRefs} className="bg-white text-black min-w-[420px]">
          {columnTitle !== "Tratativa" && (
            <div className="bg-white px-3.5 py-2.5 text-sm font-extrabold text-neutral-900 border-b border-neutral-200">
              {title.replace(/^(Print\s*\d+\s*[—–-]\s*|\d+\.\s*)/i, "")}
            </div>
          )}
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-[#B8000F] text-white">
                <th className="py-2 px-3 text-left font-bold">{columnTitle}</th>
                <th className="py-2 px-3 text-center font-bold w-24">Qtd</th>
                <th className="py-2 px-3 text-right font-bold w-36">Valor</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={3}
                    className="py-6 text-center text-neutral-400 italic"
                  >
                    Nenhum registro encontrado para este filtro.
                  </td>
                </tr>
              ) : (
                rows.map((row, idx) => (
                  <tr
                    key={row.label}
                    className={idx % 2 === 1 ? "bg-neutral-50" : "bg-white"}
                  >
                    <td className="py-1.5 px-3 font-semibold text-neutral-900">
                      {row.label}
                    </td>
                    <td className="py-1.5 px-3 text-center font-bold font-mono text-neutral-900">
                      {row.qtd.toLocaleString("pt-BR")}
                    </td>
                    <td className="py-1.5 px-3 text-right font-bold font-mono text-neutral-900">
                      {formatBRL(row.valor)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot>
              <tr className="bg-[#B8000F] text-white font-bold">
                <td className="py-2 px-3">Total geral</td>
                <td className="py-2 px-3 text-center font-mono">
                  {totalQtd.toLocaleString("pt-BR")}
                </td>
                <td className="py-2 px-3 text-right font-mono">
                  {formatBRL(totalValor)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}

export function FeishuReportModal({
  open,
  onClose,
  records,
  fileName,
  defaultSheet,
  defaultUnit,
  defaultRm,
  rms,
  ufs,
  onNotify,
}: FeishuReportModalProps) {
  const [sheet, setSheet] = useState<SheetKind>("Retidos");
  const [unit, setUnit] = useState<string>("Base");
  const [rmFilter, setRmFilter] = useState<string>(defaultRm || "Todos");
  const [ufFilter, setUfFilter] = useState<string>("Todos");
  const [valueMode, setValueMode] = useState<"auto" | "custom">("auto");
  const [minValue, setMinValue] = useState<number>(400);
  const [mentions, setMentions] = useState<string>(
    getMentionsForRm(defaultRm || "Willie")
  );
  const [copiedText, setCopiedText] = useState(false);
  const [editingReportText, setEditingReportText] = useState(false);
  const [customReportText, setCustomReportText] = useState<string | null>(null);
  const [draftReportText, setDraftReportText] = useState("");
  const [copiedSteps, setCopiedSteps] = useState<Record<string, boolean>>({});
  const [webhookModalOpen, setWebhookModalOpen] = useState(false);
  const [targetChannel, setTargetChannel] = useState<FeishuChannelId>("teste");
  const [sendingFeishu, setSendingFeishu] = useState(false);
  const [batchProgress, setBatchProgress] = useState<string | null>(null);
  const tableRefs = useRef<Array<HTMLDivElement | null>>([null, null, null, null]);

  useEffect(() => {
    if (open) {
      setSheet("Retidos");
      setUnit("Base");
      const initRm = defaultRm || "Todos";
      setRmFilter(initRm);
      setMentions(getMentionsForRm(initRm));
      setCopiedSteps({});
      setEditingReportText(false);
      try {
        const saved = localStorage.getItem("jt_hub_custom_report_text");
        if (saved) setCustomReportText(saved);
      } catch {
        // ignore
      }
    }
  }, [open, defaultRm]);

  useEffect(() => {
    const matched = matchFeishuRmName(rmFilter);
    if (matched) {
      setMentions(RM_MENTIONS_MAP[matched]);
    }
  }, [rmFilter]);

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (r.sheet !== sheet) return false;
      if (unit !== "Todos" && r.direcionado.toLowerCase() !== unit.toLowerCase()) {
        return false;
      }
      if (rmFilter !== "Todos" && r.rm !== rmFilter) return false;
      if (ufFilter !== "Todos" && r.uf !== ufFilter) return false;
      return true;
    });
  }, [records, sheet, unit, rmFilter, ufFilter]);

  const tratativasRows = useMemo(
    () => groupByTratativa(filteredRecords),
    [filteredRecords]
  );

  const criticalTables = useMemo(
    () =>
      CRITICAL_TRATATIVAS.map((name) => {
        const allRows = groupByBaseForTratativa(filteredRecords, name);
        let rows = allRows;
        let appliedRule = "Todos os valores";

        if (valueMode === "auto") {
          const above500 = allRows.filter((r) => r.valor >= 500);
          const above400 = allRows.filter((r) => r.valor >= 400);
          const above24 = allRows.filter((r) => r.valor > 24);
          if (above500.length >= 5) {
            rows = above500;
            appliedRule = "Auto: ≥ R$ 500";
          } else if (above400.length > 0) {
            rows = above400;
            appliedRule = "Auto: ≥ R$ 400";
          } else if (above24.length > 0) {
            rows = above24;
            appliedRule = "Auto: > R$ 24";
          }
        } else if (minValue > 0) {
          rows = allRows.filter((r) => r.valor >= minValue);
          appliedRule = `Corte: ≥ R$ ${minValue.toLocaleString("pt-BR")}`;
        }

        return {
          name,
          appliedRule,
          rows,
        };
      }),
    [filteredRecords, valueMode, minValue]
  );

  if (!open) return null;

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Bom dia!" : hour < 18 ? "Boa tarde!" : "Boa noite!";

  const defaultReportText = `${greeting}\n\n${mentions}\n\nQuantidades e valores de casos classificados como problemáticos dos ${
    sheet === "Retidos" ? "retidos" : "sem movimentação"
  } (${unit}): Em Base, Pedido sem prestação de conta e Expedido mas não chegou.\n\nSolicito que verifiquem esses casos e tomem as devidas providências com urgência.`;

  const reportText = customReportText ?? defaultReportText;

  const handleSaveCustomText = () => {
    const cleaned = draftReportText.trim();
    if (!cleaned) return;
    setCustomReportText(cleaned);
    setEditingReportText(false);
    try {
      localStorage.setItem("jt_hub_custom_report_text", cleaned);
    } catch {
      // ignore
    }
    onNotify("Texto do reporte salvo!");
  };

  const handleResetReportText = () => {
    setCustomReportText(null);
    setEditingReportText(false);
    try {
      localStorage.removeItem("jt_hub_custom_report_text");
    } catch {
      // ignore
    }
    onNotify("Texto padrão restaurado.");
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(reportText);
      setCopiedText(true);
      setCopiedSteps((prev) => ({ ...prev, text: true }));
      onNotify("Texto do reporte Feishu copiado!");
      setTimeout(() => setCopiedText(false), 2000);
    } catch {
      onNotify("Não foi possível copiar o texto automaticamente.");
    }
  };

  const handleCopyStepImage = async (idx: number, label: string) => {
    await handleCopyImage(tableRefs.current[idx], label);
    setCopiedSteps((prev) => ({ ...prev, [`img-${idx}`]: true }));
  };

  const handleDownloadAllPrints = async () => {
    const names = [
      `1-tratativas-${sheet}-${unit}.png`,
      `2-em-base-${sheet}-${unit}.png`,
      `3-sem-prestacao-${sheet}-${unit}.png`,
      `4-expedido-${sheet}-${unit}.png`,
    ];
    for (let i = 0; i < 4; i++) {
      await handleDownloadImage(tableRefs.current[i], names[i]);
    }
    onNotify("Os 4 prints numerados (.png) foram baixados!");
  };

  const handleCopyImage = async (el: HTMLDivElement | null, title: string) => {
    if (!el) return;
    try {
      const blob = await toBlob(el, { pixelRatio: 2, backgroundColor: "#ffffff" });
      if (blob && navigator.clipboard && "write" in navigator.clipboard) {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": blob }),
        ]);
        onNotify(`Print "${title}" copiado! Cole direto no Feishu (Ctrl+V).`);
      } else {
        await handleDownloadImage(el, `${title.toLowerCase().replace(/\s+/g, "-")}.png`);
      }
    } catch {
      await handleDownloadImage(el, `${title.toLowerCase().replace(/\s+/g, "-")}.png`);
    }
  };

  const handleDownloadImage = async (
    el: HTMLDivElement | null,
    filename: string
  ) => {
    if (!el) return;
    try {
      const dataUrl = await toPng(el, { pixelRatio: 2, backgroundColor: "#ffffff" });
      const link = document.createElement("a");
      link.download = filename;
      link.href = dataUrl;
      link.click();
      onNotify(`Imagem ${filename} baixada com sucesso!`);
    } catch {
      onNotify("Erro ao gerar imagem da tabela.");
    }
  };

  const handleSendFeishuReport = async () => {
    const cfg = loadFeishuWebhooks();
    const unitKey: "base" | "franquia" =
      unit.toLowerCase().includes("base") ? "base" : "franquia";

    let targetEntries: Array<{ label: string; url: string; secret?: string }> =
      [];

    if (targetChannel === "teste") {
      if (cfg.teste.url.trim()) {
        targetEntries = [
          {
            label: "Grupo Teste",
            url: cfg.teste.url,
            secret: cfg.teste.secret,
          },
        ];
      }
    } else {
      const matchedRm = rmFilter !== "Todos" ? matchFeishuRmName(rmFilter) : null;
      if (matchedRm) {
        const entry = cfg.rms[matchedRm][unitKey];
        if (entry.url.trim()) {
          targetEntries = [
            {
              label: `RM ${matchedRm} | ${unit}`,
              url: entry.url,
              secret: entry.secret,
            },
          ];
        }
      } else {
        // Todos os RMs: envia para todos os RMs que tiverem webhook configurado para a unidade atual
        for (const rmName of Object.keys(cfg.rms) as Array<keyof typeof cfg.rms>) {
          const entry = cfg.rms[rmName][unitKey];
          if (entry.url.trim()) {
            targetEntries.push({
              label: `RM ${rmName} | ${unit}`,
              url: entry.url,
              secret: entry.secret,
            });
          }
        }
      }
    }

    if (targetEntries.length === 0) {
      setWebhookModalOpen(true);
      onNotify(
        "Configure a URL do Webhook do grupo de destino antes de disparar."
      );
      return;
    }

    const textToSend = (customReportText ?? reportText).trim();
    if (!textToSend) return;
    setSendingFeishu(true);
    try {
      const images: string[] = [];
      if (cfg.appId?.trim() && cfg.appSecret?.trim()) {
        for (const el of tableRefs.current) {
          if (!el) continue;
          try {
            const dataUrl = await toPng(el, {
              pixelRatio: 1.5,
              backgroundColor: "#ffffff",
            });
            images.push(dataUrl);
          } catch {
            // skip table if capture fails
          }
        }
      }

      let okCount = 0;
      let lastError = "";
      let lastImagesSent = 0;
      let anyFileSent = false;

      for (const target of targetEntries) {
        const res = await sendToFeishuWebhook({
          webhookUrl: target.url,
          secret: target.secret,
          title: "",
          text: textToSend,
          images,
          mentionUsers: REPORT_MENTION_USERS,
          appId: cfg.appId,
          appSecret: cfg.appSecret,
        });
        if (res.ok) {
          okCount += 1;
          lastImagesSent = res.imagesSent ?? 0;

          // Send binary XLSX strictly filtered to THIS target's RM + unit (Base or Franquia)
          if (/^oc_[a-zA-Z0-9]+$/.test(target.url)) {
            const targetRm =
              matchFeishuRmName(target.label) ||
              (rmFilter !== "Todos" ? matchFeishuRmName(rmFilter) : null);
            const xlsxRecords = records.filter((r) => {
              if (
                unit !== "Todos" &&
                r.direcionado.toLowerCase() !== unit.toLowerCase()
              ) {
                return false;
              }
              if (
                targetRm &&
                r.rm.toLowerCase() !== targetRm.toLowerCase()
              ) {
                return false;
              }
              if (
                ufFilter !== "Todos" &&
                r.uf.toLowerCase() !== ufFilter.toLowerCase()
              ) {
                return false;
              }
              return true;
            });

            if (
              xlsxRecords.some(
                (r) => r.remessa && !r.remessa.startsWith("SNAP-")
              )
            ) {
              try {
                const built = buildTreatedReportWorkbook(xlsxRecords, fileName);
                const fRes = await sendFileToFeishuChat({
                  chatId: target.url,
                  fileName: built.fileName,
                  bytes: built.bytes,
                  appId: cfg.appId,
                  appSecret: cfg.appSecret,
                });
                if (fRes.ok) anyFileSent = true;
                else if (fRes.error) lastError = fRes.error;
              } catch {
                // non-fatal
              }
            }
          }
        } else if (res.error) {
          lastError = res.error;
        }
      }

      if (okCount > 0) {
        setCopiedSteps((prev) => ({ ...prev, text: true }));
        const imgNote = lastImagesSent > 0 ? ` + ${lastImagesSent} prints` : "";
        const fileNote = anyFileSent ? " + planilha .xlsx (s/ Valor)" : "";
        onNotify(
          `Reporte (${unit} • ${sheet}${imgNote}${fileNote}) enviado para ${okCount} grupo(s) no Feishu!`
        );
      } else {
        onNotify(
          `Erro ao enviar ao Feishu: ${lastError || "verifique o Webhook"}`
        );
      }
    } finally {
      setSendingFeishu(false);
    }
  };

  const handleSendAllReports = async () => {
    const cfg = loadFeishuWebhooks();
    const steps: Array<{ u: "Base" | "Franquia"; s: SheetKind }> = [
      { u: "Base", s: "Retidos" },
      { u: "Base", s: "Sem Mov" },
      { u: "Franquia", s: "Retidos" },
      { u: "Franquia", s: "Sem Mov" },
    ];

    type Job = {
      rmLabel: string;
      rmFilterVal: string;
      u: "Base" | "Franquia";
      s: SheetKind;
      url: string;
      secret?: string;
    };

    const jobs: Job[] = [];

    if (targetChannel === "teste") {
      if (!cfg.teste.url.trim()) {
        setWebhookModalOpen(true);
        onNotify("Configure o Grupo de Teste em Webhooks antes de disparar.");
        return;
      }
      const targetRmLabel = rmFilter !== "Todos" ? rmFilter : "Todos";
      for (const st of steps) {
        jobs.push({
          rmLabel: targetRmLabel,
          rmFilterVal: rmFilter,
          u: st.u,
          s: st.s,
          url: cfg.teste.url.trim(),
          secret: cfg.teste.secret,
        });
      }
    } else {
      const matched = rmFilter !== "Todos" ? matchFeishuRmName(rmFilter) : null;
      const targetRms: FeishuRmName[] = matched ? [matched] : [...FEISHU_RMS];
      for (const rmName of targetRms) {
        for (const st of steps) {
          const unitKey = st.u === "Base" ? "base" : "franquia";
          const entry = cfg.rms[rmName][unitKey];
          if (entry.url.trim()) {
            jobs.push({
              rmLabel: rmName,
              rmFilterVal: rmName,
              u: st.u,
              s: st.s,
              url: entry.url.trim(),
              secret: entry.secret,
            });
          }
        }
      }
    }

    if (jobs.length === 0) {
      setWebhookModalOpen(true);
      onNotify(
        "Nenhum grupo configurado em Webhooks para o(s) RM(s) selecionado(s)."
      );
      return;
    }

    const prevRm = rmFilter;
    const prevUnit = unit;
    const prevSheet = sheet;

    setSendingFeishu(true);
    let okCount = 0;
    let failCount = 0;
    let lastError = "";

    const waitRender = () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() => setTimeout(resolve, 220))
        )
      );

    try {
      for (let i = 0; i < jobs.length; i++) {
        const job = jobs[i];
        setBatchProgress(
          `${i + 1}/${jobs.length} • ${job.rmLabel} (${job.u} • ${job.s})`
        );

        setRmFilter(job.rmFilterVal);
        setUnit(job.u);
        setSheet(job.s);
        await waitRender();

        const images: string[] = [];
        if (cfg.appId?.trim() && cfg.appSecret?.trim()) {
          for (const el of tableRefs.current) {
            if (!el) continue;
            try {
              const dataUrl = await toPng(el, {
                pixelRatio: 1.5,
                backgroundColor: "#ffffff",
              });
              images.push(dataUrl);
            } catch {
              // skip table if capture fails
            }
          }
        }

        const stepMentions = getMentionsForRm(job.rmLabel);
        const stepText = `${greeting}\n\n${stepMentions}\n\nQuantidades e valores de casos classificados como problemáticos dos ${
          job.s === "Retidos" ? "retidos" : "sem movimentação"
        } (${job.u}): Em Base, Pedido sem prestação de conta e Expedido mas não chegou.\n\nSolicito que verifiquem esses casos e tomem as devidas providências com urgência.`;

        const res = await sendToFeishuWebhook({
          webhookUrl: job.url,
          secret: job.secret,
          title: "",
          text: stepText,
          images,
          mentionUsers: REPORT_MENTION_USERS,
          appId: cfg.appId,
          appSecret: cfg.appSecret,
        });

        if (res.ok) {
          okCount += 1;

          // Send binary XLSX strictly filtered to THIS RM (Col H) + THIS unit Base/Franquia (Col K) once per group (on Sem Mov)
          if (job.s === "Sem Mov" && /^oc_[a-zA-Z0-9]+$/.test(job.url)) {
            const xlsxRecords = records.filter((r) => {
              if (r.direcionado.toLowerCase() !== job.u.toLowerCase()) {
                return false;
              }
              if (
                job.rmFilterVal !== "Todos" &&
                r.rm.toLowerCase() !== job.rmFilterVal.toLowerCase()
              ) {
                return false;
              }
              if (
                ufFilter !== "Todos" &&
                r.uf.toLowerCase() !== ufFilter.toLowerCase()
              ) {
                return false;
              }
              return true;
            });

            if (
              xlsxRecords.some(
                (r) => r.remessa && !r.remessa.startsWith("SNAP-")
              )
            ) {
              try {
                const built = buildTreatedReportWorkbook(xlsxRecords, fileName);
                const fRes = await sendFileToFeishuChat({
                  chatId: job.url,
                  fileName: built.fileName,
                  bytes: built.bytes,
                  appId: cfg.appId,
                  appSecret: cfg.appSecret,
                });
                if (!fRes.ok && fRes.error) {
                  lastError = fRes.error;
                }
              } catch {
                // non-fatal
              }
            }
          }
        } else {
          failCount += 1;
          if (res.error) lastError = res.error;
        }
      }

      if (failCount === 0) {
        onNotify(
          `Disparo automático concluído: ${okCount}/${jobs.length} reportes enviados no Feishu!`
        );
      } else {
        onNotify(
          `Concluído com avisos: ${okCount} enviados, ${failCount} falha(s) (${lastError || "verifique os grupos"}).`
        );
      }
    } finally {
      setRmFilter(prevRm);
      setUnit(prevUnit);
      setSheet(prevSheet);
      setBatchProgress(null);
      setSendingFeishu(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-6">
      <FeishuWebhookModal
        open={webhookModalOpen}
        onClose={() => setWebhookModalOpen(false)}
        onNotify={onNotify}
      />
      <div className="w-full max-w-6xl max-h-[92vh] rounded-[28px] bg-white dark:bg-[#121218] border border-black/10 dark:border-white/10 shadow-2xl flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-black/[0.06] dark:border-white/[0.08]">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl jt-crimson-gradient text-white shadow-crimson-glow">
              <Send className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-base sm:text-lg font-extrabold">
                Gerador de Reporte Feishu (Lark)
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Fluxo em 4 reportes (Base e Franquia • Retidos e Sem Mov) com corte inteligente de valor e 4 prints prontos
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <PillDropdown<FeishuChannelId>
              value={targetChannel}
              onChange={setTargetChannel}
              prefix="Feishu:"
              title="Grupo de destino do disparo no Feishu"
              align="right"
              options={[
                { value: "teste", label: "Grupo Teste" },
                { value: "rm_auto", label: "Grupo(s) do RM" },
              ]}
            />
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
              onClick={() => {
                const xlsxRecords = records.filter((r) => {
                  if (
                    unit !== "Todos" &&
                    r.direcionado.toLowerCase() !== unit.toLowerCase()
                  ) {
                    return false;
                  }
                  if (
                    rmFilter !== "Todos" &&
                    r.rm.toLowerCase() !== rmFilter.toLowerCase()
                  ) {
                    return false;
                  }
                  if (
                    ufFilter !== "Todos" &&
                    r.uf.toLowerCase() !== ufFilter.toLowerCase()
                  ) {
                    return false;
                  }
                  return true;
                });
                if (
                  !xlsxRecords.some(
                    (r) => r.remessa && !r.remessa.startsWith("SNAP-")
                  )
                ) {
                  onNotify(
                    "Importe a planilha detalhada do dia para gerar o arquivo sem Valor."
                  );
                  return;
                }
                const built = buildTreatedReportWorkbook(xlsxRecords, fileName);
                const blob = new Blob([built.bytes.buffer as ArrayBuffer], {
                  type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = built.fileName;
                a.click();
                URL.revokeObjectURL(url);
                onNotify(`Planilha "${built.fileName}" (sem coluna Valor) baixada!`);
              }}
              title="Baixar planilha tratada do dia sem a coluna Valor"
              className="pill-btn h-9 px-3 bg-neutral-100 dark:bg-[#1F1F28] text-neutral-700 dark:text-neutral-200 hover:text-[#E60012] text-[11px] font-bold"
            >
              <Download className="h-3.5 w-3.5" />
              Planilha s/ Valor
            </button>
            <button
              type="button"
              disabled={sendingFeishu}
              onClick={handleSendFeishuReport}
              title="Envia apenas o reporte selecionado na tela atual"
              className="pill-btn h-9 px-3.5 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 hover:opacity-90 text-xs font-bold disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {sendingFeishu && !batchProgress ? "Enviando..." : "Enviar Atual"}
            </button>
            <button
              type="button"
              disabled={sendingFeishu}
              onClick={handleSendAllReports}
              title="Envia automaticamente os 4 reportes (Base + Franquia • Retidos + Sem Mov) para o RM filtrado ou para todos os RMs configurados"
              className="pill-btn h-9 px-4 bg-[#E60012] hover:bg-[#C80010] text-white text-xs font-bold shadow-crimson-glow disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {batchProgress
                ? `Enviando ${batchProgress}`
                : rmFilter === "Todos"
                  ? "Enviar Todos os RMs"
                  : `Enviar Todos (${rmFilter})`}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              className="pill-btn h-9 w-9 bg-neutral-100 dark:bg-[#1F1F28] text-neutral-600 dark:text-neutral-300 hover:bg-[#E60012] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 4-Report Quick Flow Bar */}
        <div className="flex flex-wrap items-center gap-2 px-6 py-2.5 bg-white dark:bg-[#121218] border-b border-black/[0.05] dark:border-white/[0.06]">
          <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-neutral-400 mr-1">
            Sequência:
          </span>
          {(
            [
              { label: "1. Base • Retidos", u: "Base", s: "Retidos" },
              { label: "2. Base • Sem Mov", u: "Base", s: "Sem Mov" },
              { label: "3. Franquia • Retidos", u: "Franquia", s: "Retidos" },
              { label: "4. Franquia • Sem Mov", u: "Franquia", s: "Sem Mov" },
            ] as const
          ).map((preset) => {
            const active = unit === preset.u && sheet === preset.s;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setUnit(preset.u);
                  setSheet(preset.s);
                }}
                className={`pill-btn px-3 py-1 text-[11px] font-bold transition ${
                  active
                    ? "bg-[#E60012] text-white shadow-sm"
                    : "bg-neutral-100 dark:bg-[#1C1C24] text-neutral-600 dark:text-neutral-300 hover:text-[#E60012]"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-3 px-6 py-3.5 bg-neutral-50/80 dark:bg-[#16161E] border-b border-black/[0.05] dark:border-white/[0.06]">
          {/* Guia */}
          <div className="inline-flex rounded-full bg-white dark:bg-[#1E1E28] p-1 border border-black/[0.06] dark:border-white/[0.08]">
            {(["Retidos", "Sem Mov"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSheet(s)}
                className={`pill-btn px-3.5 py-1 text-xs font-semibold ${
                  sheet === s
                    ? "bg-[#E60012] text-white"
                    : "text-neutral-500 dark:text-neutral-400"
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          {/* Direcionado */}
          <div className="inline-flex rounded-full bg-white dark:bg-[#1E1E28] p-1 border border-black/[0.06] dark:border-white/[0.08]">
            {["Franquia", "Base", "Todos"].map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => setUnit(u)}
                className={`pill-btn px-3.5 py-1 text-xs font-semibold ${
                  unit === u
                    ? "bg-[#111217] dark:bg-white text-white dark:text-[#111217]"
                    : "text-neutral-500 dark:text-neutral-400"
                }`}
              >
                {u}
              </button>
            ))}
          </div>

          {/* Corte Inteligente de Valor (R$) */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-full bg-white dark:bg-[#1E1E28] px-2.5 py-1 border border-black/[0.06] dark:border-white/[0.08]">
            <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 pl-1">
              Corte R$:
            </span>
            <button
              type="button"
              onClick={() => setValueMode("auto")}
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition ${
                valueMode === "auto"
                  ? "bg-[#E60012] text-white"
                  : "text-neutral-500 dark:text-neutral-400 hover:text-[#E60012]"
              }`}
            >
              Auto
            </button>
            {[500, 400, 24, 0].map((val) => {
              const active = valueMode === "custom" && minValue === val;
              return (
                <button
                  key={val}
                  type="button"
                  onClick={() => {
                    setValueMode("custom");
                    setMinValue(val);
                  }}
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold transition ${
                    active
                      ? "bg-[#111217] dark:bg-white text-white dark:text-[#111217]"
                      : "text-neutral-500 dark:text-neutral-400 hover:text-[#E60012]"
                  }`}
                >
                  {val === 0 ? "Todos" : `≥${val}`}
                </button>
              );
            })}
            <input
              type="number"
              min={0}
              step={10}
              value={valueMode === "custom" ? minValue : ""}
              onChange={(e) => {
                setValueMode("custom");
                setMinValue(Math.max(0, Number(e.target.value) || 0));
              }}
              placeholder="Outro R$"
              className="w-20 h-6 rounded-full bg-neutral-100 dark:bg-[#14141B] px-2.5 text-[11px] font-mono text-neutral-800 dark:text-neutral-200 focus:outline-none focus:ring-1 focus:ring-[#E60012]"
            />
          </div>

          {/* RM Filter */}
          {rms.length > 0 && (
            <PillDropdown
              value={rmFilter}
              onChange={setRmFilter}
              prefix="RM:"
              options={[
                { value: "Todos", label: "Todos" },
                ...rms.map((rm) => ({ value: rm, label: rm })),
              ]}
            />
          )}

          {/* UF Filter */}
          {ufs.length > 0 && (
            <PillDropdown
              value={ufFilter}
              onChange={setUfFilter}
              prefix="UF:"
              options={[
                { value: "Todos", label: "Todas" },
                ...ufs.map((uf) => ({ value: uf, label: uf })),
              ]}
            />
          )}

          <span className="ml-auto text-xs font-mono font-semibold text-[#E60012]">
            {filteredRecords.length.toLocaleString("pt-BR")} registros filtrados
          </span>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Text Section */}
          <div className="rounded-3xl bg-neutral-50 dark:bg-[#191921] border border-black/[0.06] dark:border-white/[0.08] p-5 space-y-3">
            {/* Sequential 1-Click Copy Bar for Feishu */}
            <div className="flex flex-wrap items-center gap-1.5 pb-3 border-b border-black/[0.05] dark:border-white/[0.06]">
              <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 mr-1">
                Copiar em ordem:
              </span>
              <button
                type="button"
                onClick={handleCopyText}
                className={`pill-btn h-8 px-3 text-[11px] font-bold transition ${
                  copiedSteps.text
                    ? "bg-emerald-600 text-white"
                    : "bg-[#E60012] text-white"
                }`}
              >
                {copiedSteps.text ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                1. Texto
              </button>
              {[
                { idx: 0, label: "2. Tratativas" },
                { idx: 1, label: "3. Em Base" },
                { idx: 2, label: "4. Sem Prestação" },
                { idx: 3, label: "5. Expedido" },
              ].map((step) => {
                const done = copiedSteps[`img-${step.idx}`];
                return (
                  <button
                    key={step.idx}
                    type="button"
                    onClick={() => handleCopyStepImage(step.idx, step.label)}
                    className={`pill-btn h-8 px-3 text-[11px] font-bold transition ${
                      done
                        ? "bg-emerald-600 text-white"
                        : "bg-white dark:bg-[#23232E] border border-black/[0.08] dark:border-white/10 text-neutral-700 dark:text-neutral-200 hover:border-[#E60012] hover:text-[#E60012]"
                    }`}
                  >
                    {done ? <Check className="h-3 w-3" /> : <ImageIcon className="h-3 w-3" />}
                    {step.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={handleDownloadAllPrints}
                className="ml-auto pill-btn h-8 px-3 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-[11px] font-bold"
              >
                <Download className="h-3 w-3" />
                Baixar 4 PNGs
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-neutral-700 dark:text-neutral-200">
                1. Texto do Reporte (Feishu)
              </h4>
              <div className="flex flex-wrap items-center gap-2">
                {editingReportText ? (
                  <>
                    <button
                      type="button"
                      onClick={handleSaveCustomText}
                      className="pill-btn h-8 px-3.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Salvar Texto
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingReportText(false)}
                      className="pill-btn h-8 px-3 bg-white dark:bg-[#23232E] border border-black/[0.08] dark:border-white/10 text-xs font-semibold"
                    >
                      Cancelar
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftReportText(reportText);
                        setEditingReportText(true);
                      }}
                      className="pill-btn h-8 px-3.5 bg-white dark:bg-[#23232E] border border-black/[0.08] dark:border-white/10 text-neutral-700 dark:text-neutral-200 hover:border-[#E60012] hover:text-[#E60012] text-xs font-semibold"
                    >
                      <Pencil className="h-3 w-3" />
                      Editar Texto
                    </button>
                    {customReportText && (
                      <button
                        type="button"
                        onClick={handleResetReportText}
                        title="Restaurar texto padrão"
                        className="pill-btn h-8 px-3 bg-white dark:bg-[#23232E] border border-black/[0.08] dark:border-white/10 text-neutral-500 hover:text-[#E60012] text-xs font-semibold"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Padrão
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleCopyText}
                      className="pill-btn h-8 px-3.5 bg-[#E60012] hover:bg-[#C80010] text-white text-xs font-semibold shadow-crimson-glow"
                    >
                      {copiedText ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Copiado!
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copiar Texto
                        </>
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-500 mb-1">
                @Menções (editável)
              </label>
              <input
                type="text"
                value={mentions}
                onChange={(e) => setMentions(e.target.value)}
                className="w-full h-9 rounded-full bg-white dark:bg-[#121218] border border-black/[0.08] dark:border-white/10 px-4 text-xs focus:outline-none focus:ring-2 focus:ring-[#E60012]/30"
              />
            </div>

            {editingReportText ? (
              <textarea
                rows={10}
                value={draftReportText}
                onChange={(e) => setDraftReportText(e.target.value)}
                className="w-full rounded-2xl bg-white dark:bg-[#121218] border border-[#E60012]/40 p-4 text-xs font-sans text-neutral-800 dark:text-neutral-200 leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#E60012]/30"
              />
            ) : (
              <pre className="whitespace-pre-wrap rounded-2xl bg-white dark:bg-[#121218] border border-black/[0.06] dark:border-white/[0.08] p-4 text-xs font-sans text-neutral-800 dark:text-neutral-200 leading-relaxed">
                {reportText}
              </pre>
            )}
          </div>

          {/* 4 Print Tables Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <PivotPrintTable
              id={`tratativas-${sheet}-${unit}`}
              title="Print 1 — Consolidado por Tratativa"
              columnTitle="Tratativa"
              rows={tratativasRows}
              onCopyImage={handleCopyImage}
              onDownloadImage={handleDownloadImage}
              onRegisterRef={(el) => {
                tableRefs.current[0] = el;
              }}
            />

            {criticalTables.map((ct, i) => (
              <PivotPrintTable
                key={ct.name}
                id={`critica-${i + 2}-${sheet}-${unit}`}
                title={`Print ${i + 2} — ${ct.name}`}
                columnTitle="Nome da base de entrega"
                rows={ct.rows}
                onCopyImage={handleCopyImage}
                onDownloadImage={handleDownloadImage}
                onRegisterRef={(el) => {
                  tableRefs.current[i + 1] = el;
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
