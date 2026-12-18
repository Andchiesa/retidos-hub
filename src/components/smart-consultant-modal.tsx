"use client";

import React, { useRef, useState } from "react";
import { Bot, Mic, MicOff, Send, Sparkles, X } from "lucide-react";
import { formatBRL } from "@/data/mock-dashboard";
import { translateTratativa, useLanguage } from "@/lib/i18n";
import {
  formatSnapshotDateBR,
  loadSnapshotByRange,
} from "@/lib/snapshots";
import { ShipmentRecord } from "@/lib/excel-parser";

interface SmartConsultantModalProps {
  open: boolean;
  onClose: () => void;
  activeRecords: ShipmentRecord[];
  activeDate: string | null;
  availableDates: string[];
  selectedRms: string[];
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  auditLine?: string;
  comparison?: {
    dateA: string;
    qtdA: number;
    valorA: number;
    dateB: string;
    qtdB: number;
    valorB: number;
    diffQtd: number;
    diffValor: number;
    diffPct: number;
  };
  metrics?: {
    qtd: number;
    valor: number;
    listTitle: string;
    items: Array<{ label: string; qtd: number; valor: number }>;
  };
}

const SUGGESTIONS_PT = [
  "Qual é o top 5 bases em franquia?",
  "Compare 14/12 com 15/12 em franquia",
  "Quantos pacotes de expedido mas não chegou no dia 14/12?",
  "Quais as tratativas de hoje em franquia?",
];

const SUGGESTIONS_ZH = [
  "加盟商排名前5的网点有哪些？",
  "对比14/12和15/12的加盟商数据",
  "14/12有发未到的包裹有多少？",
  "今天加盟商各处理状态统计",
];

const KNOWN_RMS = ["assis", "aurélio", "aurelio", "sunny", "willie"];

const TRATATIVA_KEYWORDS: Array<{ key: string; label: string }> = [
  { key: "expedido mas não chegou", label: "Expedido mas não chegou" },
  { key: "expedido mas nao chegou", label: "Expedido mas não chegou" },
  { key: "sem prestação de conta", label: "Pedido sem prestação de conta" },
  { key: "sem prestacao de conta", label: "Pedido sem prestação de conta" },
  { key: "prestação de conta", label: "Pedido sem prestação de conta" },
  { key: "em base", label: "Em base" },
  { key: "solicitar devolu", label: "Solicitar Devolução" },
  { key: "devolução", label: "Devolução" },
  { key: "em transferência", label: "Em transferência" },
  { key: "em transferencia", label: "Em transferência" },
  { key: "em trânsito", label: "Em Trânsito (24h)" },
  { key: "em transito", label: "Em Trânsito (24h)" },
  { key: "erro de triagem", label: "Erro de triagem" },
  { key: "avaria", label: "Avaria" },
  { key: "insucesso", label: "Insucesso" },
  { key: "nova tentativa", label: "Realizar nova tentativa de entrega" },
];

export function SmartConsultantModal({
  open,
  onClose,
  activeRecords,
  activeDate,
  availableDates,
  selectedRms,
}: SmartConsultantModalProps) {
  const { lang } = useLanguage();
  const isZh = lang === "zh";
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const welcomeMessage: ChatMessage = {
    id: "welcome",
    role: "assistant",
    text: isZh
      ? "您好！我是极兔智能顾问。您可以文字或语音查询 Top 5 / Top 10、对比日期（如 14/12 和 15/12）、查询指定网点（如 F BRM-RJ）、RM 或任意处理状态。"
      : "Olá! Sou o Consultor J&T. Pergunte por texto ou voz sobre Top 5 / Top 10, compare dias (ex.: 14/12 com 15/12), consulte uma base específica (ex.: F BRM-RJ), um RM ou qualquer tratativa.",
  };

  const displayMessages = [welcomeMessage, ...messages];
  const suggestions = isZh ? SUGGESTIONS_ZH : SUGGESTIONS_PT;

  if (!open) return null;

  const filterRecords = (
    records: ShipmentRecord[],
    lower: string,
    originalQ: string
  ) => {
    let filtered = records;

    // RM mentioned in question overrides or uses active selectedRms
    const mentionedRm = KNOWN_RMS.find((rm) => lower.includes(rm));
    let rmLabel =
      selectedRms.length > 0 ? selectedRms.join(", ") : "Todos os RMs";
    if (mentionedRm) {
      filtered = filtered.filter((r) =>
        r.rm.toLowerCase().includes(mentionedRm.replace("é", "e")) ||
        r.rm.toLowerCase().includes(mentionedRm)
      );
      rmLabel = mentionedRm.charAt(0).toUpperCase() + mentionedRm.slice(1);
    } else if (selectedRms.length > 0) {
      filtered = filtered.filter((r) => selectedRms.includes(r.rm));
    }

    // Sheet (Retidos / Sem Mov)
    let sheetLabel = "Retidos + Sem Mov";
    if (lower.includes("sem mov")) {
      filtered = filtered.filter((r) => r.sheet === "Sem Mov");
      sheetLabel = "Sem Mov";
    } else if (lower.includes("retido")) {
      filtered = filtered.filter((r) => r.sheet === "Retidos");
      sheetLabel = "Retidos";
    }

    // Unit (Franquia / Base)
    let unitLabel = isZh ? "加盟商 + 网点" : "Franquia + Base";
    if (lower.includes("franquia") || lower.includes("加盟商")) {
      filtered = filtered.filter(
        (r) => r.direcionado.toLowerCase() === "franquia"
      );
      unitLabel = isZh ? "加盟商" : "Franquia";
    } else if (
      /\bde base\b|\bna base\b|\bgrupo base\b/.test(lower) ||
      lower.includes("网点")
    ) {
      filtered = filtered.filter(
        (r) => r.direcionado.toLowerCase() === "base"
      );
      unitLabel = isZh ? "网点" : "Base";
    }

    // Specific Base code (e.g. "F BRM-RJ", "F VTR-RJ", "PA RIO-RJ")
    let baseLabel: string | null = null;
    const baseMatch = originalQ.match(/\b([A-Z]{1,3}\s+[A-Z0-9]{2,6}-[A-Z]{2})\b/i);
    if (baseMatch) {
      const targetBase = baseMatch[1].trim().toUpperCase();
      filtered = filtered.filter((r) => r.base.toUpperCase().includes(targetBase));
      baseLabel = targetBase;
    }

    // Tratativa
    let tratativaLabel = "Todas as tratativas";
    const matchedTratativa = TRATATIVA_KEYWORDS.find((t) =>
      lower.includes(t.key)
    );
    if (matchedTratativa) {
      filtered = filtered.filter((r) =>
        r.tratativa.toLowerCase().includes(matchedTratativa.key)
      );
      tratativaLabel = matchedTratativa.label;
    }

    return {
      filtered,
      rmLabel,
      sheetLabel,
      unitLabel,
      baseLabel,
      tratativaLabel,
    };
  };

  const answerQuestion = async (question: string) => {
    const q = question.trim();
    if (!q) return;
    const lower = q.toLowerCase();

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "user", text: q },
    ]);
    setInput("");
    setLoading(true);

    try {
      const dateMatches = Array.from(
        q.matchAll(/(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](\d{2,4}))?/g)
      );

      const resolveIsoDate = (m: RegExpMatchArray): string => {
        const day = m[1].padStart(2, "0");
        const month = m[2].padStart(2, "0");
        const explicitYear = m[3]
          ? m[3].length === 2
            ? `20${m[3]}`
            : m[3]
          : null;
        if (explicitYear) return `${explicitYear}-${month}-${day}`;
        const toggleVoiceInput = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const SpeechRecognitionCtor =
      typeof window !== "undefined"
        ? (
            window as unknown as {
              SpeechRecognition?: new () => {
                lang: string;
                interimResults: boolean;
                continuous: boolean;
                onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }> }) => void) | null;
                onerror: (() => void) | null;
                onend: (() => void) | null;
                start: () => void;
                stop: () => void;
              };
              webkitSpeechRecognition?: new () => {
                lang: string;
                interimResults: boolean;
                continuous: boolean;
                onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }> }) => void) | null;
                onerror: (() => void) | null;
                onend: (() => void) | null;
                start: () => void;
                stop: () => void;
              };
            }
          ).SpeechRecognition ||
          (
            window as unknown as {
              webkitSpeechRecognition?: new () => {
                lang: string;
                interimResults: boolean;
                continuous: boolean;
                onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }> }) => void) | null;
                onerror: (() => void) | null;
                onend: (() => void) | null;
                start: () => void;
                stop: () => void;
              };
            }
          ).webkitSpeechRecognition
        : undefined;

    if (!SpeechRecognitionCtor) {
      setMessages((prev) => [
        ...prev,
        {
          id: `v-${Date.now()}`,
          role: "assistant",
          text: "Seu navegador não suporta reconhecimento de voz nativo. Use Google Chrome ou Microsoft Edge para falar com o Consultor.",
        },
      ]);
      return;
    }

    const recognition = new SpeechRecognitionCtor();
    recognition.lang = isZh ? "zh-CN" : "pt-BR";
    recognition.interimResults = true;
    recognition.continuous = false;

    let finalTranscript = "";

    recognition.onresult = (event) => {
      let interim = "";
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        const text = res[0]?.transcript || "";
        if (res.isFinal) finalTranscript += text;
        else interim += text;
      }
      setInput((finalTranscript + interim).trim());
    };

    recognition.onerror = () => {
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
      if (finalTranscript.trim()) {
        answerQuestion(finalTranscript.trim());
      }
    };

    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  return (
          availableDates.find((d) => d.endsWith(`-${month}-${day}`)) ||
          `${new Date().getFullYear()}-${month}-${day}`
        );
      };

      // Mode A: Compare two specific dates
      const isCompare =
        dateMatches.length >= 2 &&
        (lower.includes("compar") ||
          lower.includes("diferen") ||
          lower.includes("对比") ||
          lower.includes(" vs ") ||
          lower.includes(" x "));

      if (isCompare) {
        const dA = resolveIsoDate(dateMatches[0]);
        const dB = resolveIsoDate(dateMatches[1]);
        const [snapA, snapB] = await Promise.all([
          loadSnapshotByRange(dA, dA),
          loadSnapshotByRange(dB, dB),
        ]);

        if (!snapA || !snapB) {
          setMessages((prev) => [
            ...prev,
            {
              id: `a-${Date.now()}`,
              role: "assistant",
              text: `Não encontrei dados salvos para ambas as datas (${formatSnapshotDateBR(dA)} e ${formatSnapshotDateBR(dB)}).`,
            },
          ]);
          setLoading(false);
          return;
        }

        const resA = filterRecords(snapA.workbook.records, lower, q);
        const resB = filterRecords(snapB.workbook.records, lower, q);
        const qtdA = resA.filtered.reduce((a, r) => a + (r.count ?? 1), 0);
        const valorA = resA.filtered.reduce((a, r) => a + r.valor, 0);
        const qtdB = resB.filtered.reduce((a, r) => a + (r.count ?? 1), 0);
        const valorB = resB.filtered.reduce((a, r) => a + r.valor, 0);
        const diffQtd = qtdB - qtdA;
        const diffValor = valorB - valorA;
        const diffPct = valorA > 0 ? Math.round((diffValor / valorA) * 100) : 0;

        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            text: `Comparativo entre ${formatSnapshotDateBR(dA)} e ${formatSnapshotDateBR(dB)}:`,
            auditLine: `Filtros: ${resA.tratativaLabel} • ${resA.sheetLabel} • ${resA.unitLabel} • ${resA.rmLabel}${resA.baseLabel ? ` • Base ${resA.baseLabel}` : ""}`,
            comparison: {
              dateA: formatSnapshotDateBR(dA),
              qtdA,
              valorA,
              dateB: formatSnapshotDateBR(dB),
              qtdB,
              valorB,
              diffQtd,
              diffValor,
              diffPct,
            },
          },
        ]);
        setLoading(false);
        return;
      }

      // Mode B: Single date, Date Range, or Active Dashboard
      let targetRecords = activeRecords;
      let dateLabel = activeDate ? formatSnapshotDateBR(activeDate) : "Painel atual";

      if (dateMatches.length >= 2) {
        const d1 = resolveIsoDate(dateMatches[0]);
        const d2 = resolveIsoDate(dateMatches[1]);
        const startIso = d1 <= d2 ? d1 : d2;
        const endIso = d1 <= d2 ? d2 : d1;
        const snap = await loadSnapshotByRange(startIso, endIso);
        if (snap) {
          targetRecords = snap.workbook.records;
          dateLabel = `${formatSnapshotDateBR(startIso)} até ${formatSnapshotDateBR(endIso)}`;
        } else {
          setMessages((prev) => [
            ...prev,
            {
              id: `a-${Date.now()}`,
              role: "assistant",
              text: `Não encontrei registros salvos no período de ${formatSnapshotDateBR(startIso)} até ${formatSnapshotDateBR(endIso)}.`,
            },
          ]);
          setLoading(false);
          return;
        }
      } else if (dateMatches.length === 1) {
        const foundIso = resolveIsoDate(dateMatches[0]);
        const snap = await loadSnapshotByRange(foundIso, foundIso);
        if (snap) {
          targetRecords = snap.workbook.records;
          dateLabel = formatSnapshotDateBR(foundIso);
        } else {
          setMessages((prev) => [
            ...prev,
            {
              id: `a-${Date.now()}`,
              role: "assistant",
              text: `Não encontrei registros salvos para o dia ${formatSnapshotDateBR(foundIso)}.`,
            },
          ]);
          setLoading(false);
          return;
        }
      }

      const {
        filtered,
        rmLabel,
        sheetLabel,
        unitLabel,
        baseLabel,
        tratativaLabel,
      } = filterRecords(targetRecords, lower, q);

      // Detect dynamic Top N (e.g. "top 5", "top 10", "10 pedidos", "10 maiores")
      const topMatch =
        lower.match(/top\s*(\d{1,2})/) ||
        lower.match(
          /(\d{1,2})\s*(?:maiores|principais|ofensoras|bases|tratativas|pedidos|remessas|pacotes)/
        );
      const topN = topMatch ? Math.min(20, Math.max(1, Number(topMatch[1]))) : 5;

      // Detect if user specifically asked for individual orders/remessas
      const wantsIndividualOrders =
        (lower.includes("pedidos") || lower.includes("remessas")) &&
        (lower.includes("quais") ||
          lower.includes("maior valor") ||
          lower.includes("maiores") ||
          lower.includes("listar"));

      if (wantsIndividualOrders) {
        const realOrders = filtered.filter(
          (r) => r.remessa && !r.remessa.startsWith("SNAP-")
        );
        if (realOrders.length > 0) {
          const topOrders = [...realOrders]
            .sort((a, b) => b.valor - a.valor)
            .slice(0, topN)
            .map((r) => ({
              label: `${r.remessa} (${r.base})`,
              qtd: 1,
              valor: r.valor,
            }));
          const totalQtd = realOrders.length;
          const totalValor = realOrders.reduce((a, r) => a + r.valor, 0);
          setMessages((prev) => [
            ...prev,
            {
              id: `a-${Date.now()}`,
              role: "assistant",
              text: `Top ${topOrders.length} pedidos individuais com maior valor em ${dateLabel}:`,
              auditLine: `Filtros: ${tratativaLabel} • ${sheetLabel} • ${unitLabel} • ${rmLabel}${baseLabel ? ` • Base ${baseLabel}` : ""}`,
              metrics: {
                qtd: totalQtd,
                valor: totalValor,
                listTitle: `Top ${topOrders.length} Remessas (maior valor agregado)`,
                items: topOrders,
              },
            },
          ]);
          setLoading(false);
          return;
        } else {
          setMessages((prev) => [
            ...prev,
            {
              id: `a-${Date.now()}`,
              role: "assistant",
              text: `O histórico salvo de ${dateLabel} guarda o resumo consolidado por Base e Tratativa (sem os códigos individuais de remessa). Para listar os ${topN} pedidos individuais de maior valor, clique em "Incluir Planilha" com o arquivo de ${dateLabel} e faça a mesma pergunta!`,
              auditLine: `Filtros: ${tratativaLabel} • ${sheetLabel} • ${unitLabel} • ${rmLabel}`,
            },
          ]);
          setLoading(false);
          return;
        }
      }

      // Detect if user wants breakdown by Tratativa instead of by Base
      const groupByTratativaMode =
        lower.includes("quais as tratativas") ||
        lower.includes("por tratativa") ||
        lower.includes("ranking de tratativa") ||
        Boolean(baseLabel);

      let totalQtd = 0;
      let totalValor = 0;
      const map = new Map<string, { label: string; qtd: number; valor: number }>();

      for (const r of filtered) {
        const qCount = r.count ?? 1;
        totalQtd += qCount;
        totalValor += r.valor;
        const key = groupByTratativaMode ? r.tratativa : r.base;
        const curr = map.get(key) || { label: key, qtd: 0, valor: 0 };
        curr.qtd += qCount;
        curr.valor += r.valor;
        map.set(key, curr);
      }

      const items = Array.from(map.values())
        .sort((a, b) => b.valor - a.valor)
        .slice(0, topN);

      const listTitle = groupByTratativaMode
        ? isZh
          ? `前 ${items.length} 项处理状态`
          : `Top ${items.length} Tratativas`
        : isZh
          ? `前 ${items.length} 高发网点（按金额）`
          : `Top ${items.length} Bases (por maior valor)`;

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: isZh ? `${dateLabel} 查询结果：` : `Resultado em ${dateLabel}:`,
          auditLine: `${isZh ? "筛选条件" : "Filtros"}: ${translateTratativa(
            tratativaLabel,
            lang
          )} • ${sheetLabel} • ${unitLabel} • ${rmLabel}${
            baseLabel ? ` • ${baseLabel}` : ""
          }`,
          metrics: {
            qtd: totalQtd,
            valor: totalValor,
            listTitle,
            items: items.map((it) => ({
              ...it,
              label: groupByTratativaMode
                ? translateTratativa(it.label, lang)
                : it.label,
            })),
          },
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: "Ocorreu um erro ao consultar o histórico. Tente novamente.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const toggleVoiceInput = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const SpeechRecognitionCtor =
      typeof window !== "undefined"
        ? (
            window as unknown as {
              SpeechRecognition?: new () => {
                lang: string;
                interimResults: boolean;
                continuous: boolean;
                onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }> }) => void) | null;
                onerror: (() => void) | null;
                onend: (() => void) | null;
                start: () => void;
                stop: () => void;
              };
              webkitSpeechRecognition?: new () => {
                lang: string;
                interimResults: boolean;
                continuous: boolean;
                onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }> }) => void) | null;
                onerror: (() => void) | null;
                onend: (() => void) | null;
                start: () => void;
                stop: () => void;
              };
            }
          ).SpeechRecognition ||
          (
            window as unknown as {
              webkitSpeechRecognition?: new () => {
                lang: string;
                interimResults: boolean;
                continuous: boolean;
                onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }> }) => void) | null;
                onerror: (() => void) | null;
                onend: (() => void) | null;
                start: () => void;
                stop: () => void;
              };
            }
          ).webkitSpeechRecognition
        : undefined;

    if (!SpeechRecognitionCtor) {
      setMessages((prev) => [
        ...prev,
        {
          id: `v-${Date.now()}`,
          role: "assistant",
          text: "Seu navegador não suporta reconhecimento de voz nativo. Use Google Chrome ou Microsoft Edge para falar com o Consultor.",
        },
      ]);
      return;
    }

    const recognition = new SpeechRecognitionCtor();
    recognition.lang = isZh ? "zh-CN" : "pt-BR";
    recognition.interimResults = true;
    recognition.continuous = false;

    let finalTranscript = "";

    recognition.onresult = (event) => {
      let interim = "";
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        const text = res[0]?.transcript || "";
        if (res.isFinal) finalTranscript += text;
        else interim += text;
      }
      setInput((finalTranscript + interim).trim());
    };

    recognition.onerror = () => {
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
      if (finalTranscript.trim()) {
        answerQuestion(finalTranscript.trim());
      }
    };

    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-3 sm:p-6">
      <div className="w-full max-w-xl h-[80vh] sm:h-[620px] rounded-[28px] bg-white dark:bg-[#121218] border border-black/10 dark:border-white/10 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-black/[0.06] dark:border-white/[0.08]">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl jt-crimson-gradient text-white shadow-crimson-glow">
              <Bot className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold">
                {isZh ? "极兔智能顾问" : "Consultor Inteligente J&T"}
              </h3>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                {isZh
                  ? "Top N 排名、日期对比、网点、RM 与语音查询"
                  : "Top N, comparativos, bases, RMs, datas e comando de voz"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-full bg-neutral-100 dark:bg-[#1F1F28] flex items-center justify-center text-neutral-500 hover:text-[#E60012]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {displayMessages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${
                m.role === "user" ? "items-end" : "items-start"
              }`}
            >
              <div
                className={`max-w-[90%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                  m.role === "user"
                    ? "bg-[#E60012] text-white font-semibold selection:bg-white selection:text-[#E60012]"
                    : "bg-neutral-100 dark:bg-[#1B1B24] text-neutral-800 dark:text-neutral-100"
                }`}
              >
                <p className="font-semibold">{m.text}</p>
                {m.auditLine && (
                  <p className="text-[10px] font-mono text-neutral-500 dark:text-neutral-400 mt-1">
                    {m.auditLine}
                  </p>
                )}

                {m.comparison && (
                  <div className="mt-3 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-xl bg-white dark:bg-[#121218] p-2.5 border border-black/[0.05] dark:border-white/[0.06]">
                        <p className="text-[10px] font-mono text-neutral-400">
                          {m.comparison.dateA}
                        </p>
                        <p className="text-sm font-extrabold font-mono">
                          {formatBRL(m.comparison.valorA)}
                        </p>
                        <p className="text-[10px] font-mono text-neutral-500">
                          {m.comparison.qtdA.toLocaleString("pt-BR")} pacotes
                        </p>
                      </div>
                      <div className="rounded-xl bg-white dark:bg-[#121218] p-2.5 border border-black/[0.05] dark:border-white/[0.06]">
                        <p className="text-[10px] font-mono text-neutral-400">
                          {m.comparison.dateB}
                        </p>
                        <p className="text-sm font-extrabold font-mono text-[#E60012]">
                          {formatBRL(m.comparison.valorB)}
                        </p>
                        <p className="text-[10px] font-mono text-neutral-500">
                          {m.comparison.qtdB.toLocaleString("pt-BR")} pacotes
                        </p>
                      </div>
                    </div>
                    <div className="rounded-xl bg-white dark:bg-[#121218] px-3 py-2 border border-black/[0.05] dark:border-white/[0.06] flex items-center justify-between text-[11px] font-mono">
                      <span className="text-neutral-500">Variação:</span>
                      <span
                        className={`font-extrabold ${
                          m.comparison.diffValor > 0
                            ? "text-[#E60012]"
                            : "text-emerald-600 dark:text-emerald-400"
                        }`}
                      >
                        {m.comparison.diffValor >= 0 ? "+" : ""}
                        {formatBRL(m.comparison.diffValor)} (
                        {m.comparison.diffPct >= 0 ? "+" : ""}
                        {m.comparison.diffPct}%)
                      </span>
                    </div>
                  </div>
                )}

                {m.metrics && (
                  <div className="mt-3 space-y-2.5">
                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-xl bg-white dark:bg-[#121218] p-2.5 border border-black/[0.05] dark:border-white/[0.06]">
                        <p className="text-[10px] text-neutral-400 uppercase font-mono">
                          Pacotes
                        </p>
                        <p className="text-base font-extrabold font-mono text-neutral-900 dark:text-white">
                          {m.metrics.qtd.toLocaleString("pt-BR")}
                        </p>
                      </div>
                      <div className="rounded-xl bg-white dark:bg-[#121218] p-2.5 border border-black/[0.05] dark:border-white/[0.06]">
                        <p className="text-[10px] text-neutral-400 uppercase font-mono">
                          Valor Total
                        </p>
                        <p className="text-base font-extrabold font-mono text-[#E60012]">
                          {formatBRL(m.metrics.valor)}
                        </p>
                      </div>
                    </div>

                    {m.metrics.items.length > 0 && (
                      <div className="rounded-xl bg-white dark:bg-[#121218] p-2.5 border border-black/[0.05] dark:border-white/[0.06]">
                        <p className="text-[10px] text-neutral-400 uppercase font-mono mb-1.5">
                          {m.metrics.listTitle}
                        </p>
                        <div className="space-y-1">
                          {m.metrics.items.map((item, idx) => (
                            <div
                              key={item.label}
                              className="flex items-center justify-between gap-2 text-[11px]"
                            >
                              <span className="font-bold truncate">
                                {idx + 1}. {item.label}
                              </span>
                              <span className="font-mono text-neutral-600 dark:text-neutral-300 shrink-0">
                                {item.qtd.toLocaleString("pt-BR")} •{" "}
                                {formatBRL(item.valor)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <p className="text-xs text-neutral-400 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#E60012] animate-pulse" />
              Consultando base histórica...
            </p>
          )}
        </div>

        {/* Quick Suggestions */}
        <div className="px-4 py-2 flex items-center gap-1.5 overflow-x-auto border-t border-black/[0.04] dark:border-white/[0.05]">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => answerQuestion(s)}
              className="shrink-0 rounded-full bg-neutral-100 dark:bg-[#1B1B24] hover:bg-[#E60012]/10 hover:text-[#E60012] px-3 py-1.5 text-[11px] font-medium text-neutral-600 dark:text-neutral-300 transition"
            >
              {s}
            </button>
          ))}
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            answerQuestion(input);
          }}
          className="p-3.5 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center gap-2"
        >
          <button
            type="button"
            onClick={toggleVoiceInput}
            title={listening ? "Parar gravação" : "Falar pergunta por voz (pt-BR)"}
            aria-label={listening ? "Parar gravação" : "Pesquisar por voz"}
            className={`pill-btn h-11 w-11 shrink-0 transition ${
              listening
                ? "bg-[#E60012] text-white animate-pulse shadow-crimson-glow"
                : "bg-neutral-100 dark:bg-[#1B1B24] text-neutral-600 dark:text-neutral-300 hover:text-[#E60012]"
            }`}
          >
            {listening ? (
              <MicOff className="h-4 w-4" />
            ) : (
              <Mic className="h-4 w-4" />
            )}
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              listening
                ? isZh
                  ? "正在聆听... 请说出您的问题"
                  : "Ouvindo... fale sua pergunta em português"
                : isZh
                  ? "例如：加盟商排名前5的网点？或 对比14/12和15/12"
                  : "Ex.: Qual o top 5 do Willie em franquia? ou Compare 14/12 com 15/12"
            }
            className="flex-1 h-11 rounded-full bg-neutral-100 dark:bg-[#1B1B24] px-4 text-xs focus:outline-none focus:ring-2 focus:ring-[#E60012]/30"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="pill-btn h-11 px-4 bg-[#E60012] hover:bg-[#C80010] text-white text-xs font-bold disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
