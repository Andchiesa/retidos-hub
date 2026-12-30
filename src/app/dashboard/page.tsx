"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Bell,
  Bot,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileSpreadsheet,
  GitCompare,
  LayoutGrid,
  LogOut,
  MessageSquarePlus,
  MoreHorizontal,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Send,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Upload,
  Users,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CobrancasModal } from "@/components/cobrancas-modal";
import { CrimsonCardWebGL } from "@/components/crimson-card-webgl";
import { FeedbackModal } from "@/components/feedback-modal";
import { FeishuReportModal } from "@/components/feishu-report-modal";
import { InteractiveCard } from "@/components/interactive-card";
import { JmsCrossRefModal } from "@/components/jms-crossref-modal";
import { JTLogo } from "@/components/jt-logo";
import { JTSplashLoader } from "@/components/jt-splash-loader";
import { LanguageToggle } from "@/components/language-toggle";
import { MoltenBackdrop } from "@/components/molten-backdrop";
import { RmConfigModal } from "@/components/rm-config-modal";
import { SmartConsultantModal } from "@/components/smart-consultant-modal";
import { ThemeToggle } from "@/components/theme-toggle";
import { TipsCarousel } from "@/components/tips-carousel";
import { createClient } from "@/lib/supabase/client";
import {
  AuthUser,
  getCurrentUser,
  signOutUser,
  updateAvatarUrl,
  updateDisplayName,
} from "@/lib/auth";
import {
  groupByTratativa,
  isCriticalTratativa,
  ParsedWorkbookData,
  parseRetidosWorkbook,
} from "@/lib/excel-parser";
import { CrossRefStatus, CrossRefSummary } from "@/lib/jms-matcher";
import { BilingualTitle, translateTratativa, useLanguage } from "@/lib/i18n";
import {
  formatSnapshotDateBR,
  listAvailableSnapshotDates,
  loadLatestSnapshot,
  loadOffendersByPeriod,
  loadSnapshotByRange,
  saveDailySnapshot,
} from "@/lib/snapshots";
import {
  BAR_CHART_SERIES,
  formatBRL,
  RESPONSAVEIS_FEISHU,
  TOP_BASES_CRITICAS,
  TRATATIVAS_DATA,
} from "@/data/mock-dashboard";
import { getBaseDirectoryInfo } from "@/data/feishu-directory";

type NavTab = "dashboard" | "reportes" | "jms" | "cobrancas";
type ScopeTab = "geral" | "retidos" | "sem_mov";
type UnitFilter = "Franquia" | "Base" | "Todos";

const DEFAULT_RMS = ["Assis", "Aurélio", "Sunny", "Willie"];

const CHART_COLORS = [
  "#E60012",
  "#FF4D5E",
  "#FB923C",
  "#64748B",
  "#94A3B8",
  "#CBD5E1",
];

export default function DashboardPage() {
  const router = useRouter();
  const { lang, t } = useLanguage();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const [user, setUser] = useState<AuthUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeNav, setActiveNav] = useState<NavTab>("dashboard");
  const [scopeTab, setScopeTab] = useState<ScopeTab>("geral");
  const [unitFilter, setUnitFilter] = useState<UnitFilter>("Franquia");
  const [donutFilter, setDonutFilter] = useState<"todas" | "criticas">("todas");
  const [offenderPeriod, setOffenderPeriod] = useState<
    "Dia" | "Semana" | "Mês" | "Ano"
  >("Dia");
  const [searchQuery, setSearchQuery] = useState("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Real Excel Workbook state (auto-synced with Supabase daily_snapshots)
  const [workbookData, setWorkbookData] = useState<ParsedWorkbookData | null>(
    null
  );
  const [activeSnapshotDate, setActiveSnapshotDate] = useState<string | null>(
    null
  );
  const [rangeStartDate, setRangeStartDate] = useState<string | null>(null);
  const [availableDates, setAvailableDates] = useState<string[]>([]);
  const [dateMenuOpen, setDateMenuOpen] = useState(false);
  const [draftStart, setDraftStart] = useState("");
  const [draftEnd, setDraftEnd] = useState("");
  const [loadingDateRange, setLoadingDateRange] = useState(false);
  const [periodOffenders, setPeriodOffenders] = useState<Array<{
    base: string;
    tratativa: string;
    qtd: number;
    valor: number;
  }> | null>(null);
  const [uploading, setUploading] = useState(false);
  const [feishuOpen, setFeishuOpen] = useState(false);
  const [jmsOpen, setJmsOpen] = useState(false);
  const [cobrancasOpen, setCobrancasOpen] = useState(false);
  const [consultantOpen, setConsultantOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [jmsSummary, setJmsSummary] = useState<CrossRefSummary | null>(null);
  const [jmsInitialFilter, setJmsInitialFilter] = useState<
    CrossRefStatus | "TODOS"
  >("DEVOLUCAO");
  const [selectedRms, setSelectedRms] = useState<string[]>([]);
  const [customRms, setCustomRms] = useState<string[]>([]);
  const [rmModalOpen, setRmModalOpen] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [savingName, setSavingName] = useState(false);

  useEffect(() => {
    getCurrentUser().then((current) => {
      if (!current) {
        router.replace("/login");
      } else {
        setUser(current);
        loadLatestSnapshot().then((snap) => {
          if (snap) {
            setWorkbookData(snap.workbook);
            setActiveSnapshotDate(snap.snapshotDate);
            setRangeStartDate(snap.snapshotDate);
            setDraftStart(snap.snapshotDate);
            setDraftEnd(snap.snapshotDate);
          }
        });
        listAvailableSnapshotDates().then((dates) => {
          setAvailableDates(dates);
        });
        try {
          const saved = localStorage.getItem(`jt_hub_rms_${current.username}`);
          if (saved) {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed)) setSelectedRms(parsed);
          }
          const savedCustom = localStorage.getItem(
            `jt_hub_custom_rms_${current.username}`
          );
          let localCustom: string[] = [];
          if (savedCustom) {
            const parsedCustom = JSON.parse(savedCustom);
            if (Array.isArray(parsedCustom)) localCustom = parsedCustom;
          }
          setCustomRms(localCustom);
          // Sync custom RMs from cloud account so mobile & desktop stay in sync
          const sb = createClient();
          if (sb && process.env.NEXT_PUBLIC_DEMO_MODE !== "true") {
            sb.auth.getUser().then(({ data }) => {
              const cloudRms = data?.user?.user_metadata?.custom_rms;
              if (Array.isArray(cloudRms)) {
                const merged = Array.from(
                  new Set([
                    ...cloudRms.filter(
                      (r): r is string =>
                        typeof r === "string" && r.trim().length > 0 && r.trim() !== "-"
                    ),
                    ...localCustom,
                  ])
                );
                setCustomRms(merged);
                try {
                  localStorage.setItem(
                    `jt_hub_custom_rms_${current.username}`,
                    JSON.stringify(merged)
                  );
                } catch {
                  // ignore
                }
              }
            });
          }
          const confirmed = sessionStorage.getItem(
            `jt_hub_rm_confirmed_${current.username}`
          );
          if (!confirmed) {
            setRmModalOpen(true);
          }
        } catch {
          // ignore storage errors
        }
      }
      setCheckingAuth(false);
    });
  }, [router]);

  const availableRms = useMemo(() => {
    const merged = new Set<string>(
      [...DEFAULT_RMS, ...customRms, ...(workbookData?.rms || [])]
        .map((r) => r.trim())
        .filter((r) => r.length > 0 && r !== "-" && r !== "—")
    );
    return Array.from(merged).sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [workbookData, customRms]);

  const handleCloseRmModal = () => {
    setRmModalOpen(false);
    if (user) {
      try {
        sessionStorage.setItem(`jt_hub_rm_confirmed_${user.username}`, "1");
      } catch {
        // ignore
      }
    }
  };

  const persistCustomRms = (next: string[]) => {
    if (user) {
      try {
        localStorage.setItem(
          `jt_hub_custom_rms_${user.username}`,
          JSON.stringify(next)
        );
      } catch {
        // ignore
      }
      const sb = createClient();
      if (sb && process.env.NEXT_PUBLIC_DEMO_MODE !== "true") {
        sb.auth.updateUser({ data: { custom_rms: next } }).catch(() => {});
      }
    }
  };

  const handleAddCustomRm = (rm: string) => {
    const cleaned = rm.trim();
    if (!cleaned || cleaned === "-") return;
    setCustomRms((prev) => {
      const next = prev.includes(cleaned) ? prev : [...prev, cleaned];
      persistCustomRms(next);
      return next;
    });
    if (!selectedRms.includes(cleaned)) {
      toggleRm(cleaned);
    }
  };

  const handleRemoveCustomRm = (rm: string) => {
    setCustomRms((prev) => {
      const next = prev.filter((item) => item !== rm);
      persistCustomRms(next);
      return next;
    });
    setSelectedRms((prev) => {
      const next = prev.filter((item) => item !== rm);
      if (user) {
        try {
          localStorage.setItem(
            `jt_hub_rms_${user.username}`,
            JSON.stringify(next)
          );
        } catch {
          // ignore
        }
      }
      return next;
    });
  };

  const toggleRm = (rm: string) => {
    setSelectedRms((prev) => {
      const next = prev.includes(rm)
        ? prev.filter((item) => item !== rm)
        : [...prev, rm];
      if (user) {
        try {
          localStorage.setItem(
            `jt_hub_rms_${user.username}`,
            JSON.stringify(next)
          );
        } catch {
          // ignore
        }
      }
      return next;
    });
  };

  const clearSelectedRms = () => {
    setSelectedRms([]);
    if (user) {
      try {
        localStorage.removeItem(`jt_hub_rms_${user.username}`);
      } catch {
        // ignore
      }
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = () => {
            const size = 160;
            const canvas = document.createElement("canvas");
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext("2d");
            if (!ctx) return reject(new Error("Canvas unavailable"));
            const minSide = Math.min(img.width, img.height);
            const sx = (img.width - minSide) / 2;
            const sy = (img.height - minSide) / 2;
            ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
            resolve(canvas.toDataURL("image/jpeg", 0.82));
          };
          img.onerror = reject;
          img.src = String(reader.result);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const { error } = await updateAvatarUrl(dataUrl, user.id);
      if (error) {
        showToast(`Erro ao salvar foto: ${error}`);
        return;
      }
      setUser({ ...user, avatarUrl: dataUrl });
      showToast("Foto de perfil atualizada com sucesso!");
    } catch {
      showToast("Não foi possível processar a imagem selecionada.");
    } finally {
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameDraft.trim() || !user) return;
    setSavingName(true);
    const { displayName, error } = await updateDisplayName(nameDraft);
    setSavingName(false);
    if (error) {
      showToast(`Erro ao atualizar nome: ${error}`);
      return;
    }
    setUser({ ...user, displayName });
    setEditingName(false);
    showToast(`Nome atualizado para "${displayName}"!`);
  };

  const handleSignOut = async () => {
    await signOutUser();
    router.replace("/login");
  };

  useEffect(() => {
    if (!activeSnapshotDate) return;
    let cancelled = false;
    loadOffendersByPeriod({
      period: offenderPeriod,
      latestDate: activeSnapshotDate,
      unitFilter,
      selectedRms,
    }).then((res) => {
      if (!cancelled) setPeriodOffenders(res);
    });
    return () => {
      cancelled = true;
    };
  }, [offenderPeriod, activeSnapshotDate, unitFilter, selectedRms]);

  const handleSelectDateRange = async (start: string, end: string) => {
    if (!start || !end) return;
    const s = start <= end ? start : end;
    const e = start <= end ? end : start;
    setLoadingDateRange(true);
    const res = await loadSnapshotByRange(s, e);
    setLoadingDateRange(false);
    if (res) {
      setWorkbookData(res.workbook);
      setRangeStartDate(res.startDate);
      setActiveSnapshotDate(res.endDate);
      setDraftStart(res.startDate);
      setDraftEnd(res.endDate);
      setDateMenuOpen(false);
      showToast(
        s === e
          ? `Exibindo dia ${formatSnapshotDateBR(e)}`
          : `Exibindo período ${formatSnapshotDateBR(s)} até ${formatSnapshotDateBR(e)}`
      );
    } else {
      showToast("Nenhum dado salvo encontrado para esse período.");
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    try {
      let latestParsed: ParsedWorkbookData | null = null;
      let latestDate = "";
      let savedDays = 0;

      for (const file of files) {
        const parsed = await parseRetidosWorkbook(file);
        if (parsed.records.length === 0) continue;

        if (user) {
          const res = await saveDailySnapshot(user.id, parsed);
          if (res.ok) {
            savedDays += 1;
            if (!latestDate || res.snapshotDate >= latestDate) {
              latestDate = res.snapshotDate;
              latestParsed = parsed;
            }
          }
        } else {
          latestParsed = parsed;
        }
      }

      if (!latestParsed) {
        showToast(
          "Não encontramos as abas 'Retidos' ou 'Sem Mov' com dados nas planilhas selecionadas."
        );
      } else {
        setWorkbookData(latestParsed);
        if (latestDate) {
          setActiveSnapshotDate(latestDate);
          setRangeStartDate(latestDate);
          setDraftStart(latestDate);
          setDraftEnd(latestDate);
        }
        listAvailableSnapshotDates().then(setAvailableDates);
        if (files.length > 1) {
          showToast(
            `${savedDays} de ${files.length} planilhas salvas no histórico! Exibindo ${
              latestDate ? formatSnapshotDateBR(latestDate) : latestParsed.fileName
            }.`
          );
        } else {
          showToast(
            `Planilha carregada e salva (${
              latestDate ? formatSnapshotDateBR(latestDate) : latestParsed.fileName
            }): ${latestParsed.records.length.toLocaleString("pt-BR")} remessas!`
          );
        }
      }
    } catch {
      showToast("Erro ao ler a planilha .xlsx. Verifique o arquivo.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const openFeishuGenerator = () => {
    if (!workbookData) {
      showToast("Importe primeiro a planilha .xlsx para gerar os prints do Feishu.");
      fileInputRef.current?.click();
      return;
    }
    setFeishuOpen(true);
  };

  const openJmsCrossRef = () => {
    if (!workbookData) {
      showToast("Importe primeiro a planilha de Retidos/Sem Mov para cruzar com o JMS.");
      fileInputRef.current?.click();
      return;
    }
    setJmsOpen(true);
  };

  // Filtered real records when workbook is loaded
  const filteredRealRecords = useMemo(() => {
    if (!workbookData) return null;
    const q = searchQuery.trim().toLowerCase();
    return workbookData.records.filter((r) => {
      if (scopeTab === "retidos" && r.sheet !== "Retidos") return false;
      if (scopeTab === "sem_mov" && r.sheet !== "Sem Mov") return false;
      if (
        unitFilter !== "Todos" &&
        r.direcionado.toLowerCase() !== unitFilter.toLowerCase()
      ) {
        return false;
      }
      if (selectedRms.length > 0 && !selectedRms.includes(r.rm)) {
        return false;
      }
      if (
        q &&
        !r.base.toLowerCase().includes(q) &&
        !r.remessa.toLowerCase().includes(q) &&
        !r.tratativa.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [workbookData, scopeTab, unitFilter, selectedRms, searchQuery]);

  const feishuRecords = useMemo(() => {
    if (!workbookData) return [];
    if (selectedRms.length === 0) return workbookData.records;
    return workbookData.records.filter((r) => selectedRms.includes(r.rm));
  }, [workbookData, selectedRms]);

  // Derived metrics (Real Excel OR Mock fallback)
  const {
    totalQtd,
    totalValor,
    criticasQtd,
    criticasValor,
    criticasPct,
    tratativasDisplay,
    criticasDisplay,
    barSeriesDisplay,
    topBasesDisplay,
  } = useMemo(() => {
    if (!filteredRealRecords) {
      const mult = scopeTab === "geral" ? 1 : scopeTab === "retidos" ? 0.68 : 0.32;
      const tQtd = Math.round(
        TRATATIVAS_DATA.reduce((a, i) => a + i.qtd, 0) * mult
      );
      const tVal = TRATATIVAS_DATA.reduce((a, i) => a + i.valor, 0) * mult;
      const crits = TRATATIVAS_DATA.filter((i) => i.critica);
      const cQtd = Math.round(crits.reduce((a, i) => a + i.qtd, 0) * mult);
      const cVal = crits.reduce((a, i) => a + i.valor, 0) * mult;
      return {
        totalQtd: tQtd,
        totalValor: tVal,
        criticasQtd: cQtd,
        criticasValor: cVal,
        criticasPct: tVal > 0 ? Math.round((cVal / tVal) * 100) : 0,
        tratativasDisplay: TRATATIVAS_DATA,
        criticasDisplay: crits,
        barSeriesDisplay: BAR_CHART_SERIES,
        topBasesDisplay: TOP_BASES_CRITICAS,
      };
    }

    const grouped = groupByTratativa(filteredRealRecords);
    const tQtd = filteredRealRecords.reduce((a, r) => a + (r.count ?? 1), 0);
    const tVal = filteredRealRecords.reduce((a, r) => a + r.valor, 0);

    const mappedTratativas = grouped.slice(0, 6).map((row, idx) => {
      const disp = translateTratativa(row.label, lang);
      return {
        name: disp,
        shortName: disp.length > 14 ? `${disp.slice(0, 12)}…` : disp,
        qtd: row.qtd,
        valor: row.valor,
        critica: Boolean(row.critica),
        color: CHART_COLORS[idx % CHART_COLORS.length],
      };
    });

    const crits = grouped
      .filter((r) => r.critica)
      .map((row, idx) => {
        const disp = translateTratativa(row.label, lang);
        return {
          name: disp,
          shortName: disp.length > 14 ? `${disp.slice(0, 12)}…` : disp,
          qtd: row.qtd,
          valor: row.valor,
          critica: true,
          color: CHART_COLORS[idx % 3],
        };
      });

    const cQtd = crits.reduce((a, i) => a + i.qtd, 0);
    const cVal = crits.reduce((a, i) => a + i.valor, 0);

    // Bar chart comparing Retidos vs Sem Mov for top 5 tratativas
    const top5Names = grouped.slice(0, 5).map((g) => g.label);
    const barSeries = top5Names.map((name) => {
      let ret = 0;
      let sm = 0;
      for (const r of filteredRealRecords) {
        if (r.tratativa === name) {
          if (r.sheet === "Retidos") ret += r.valor;
          else sm += r.valor;
        }
      }
      const disp = translateTratativa(name, lang);
      return {
        label: disp.length > 10 ? `${disp.slice(0, 9)}…` : disp,
        retidos: Number((ret / 1000).toFixed(1)),
        semMov: Number((sm / 1000).toFixed(1)),
      };
    });

    // Top 5 critical bases
    const baseMap = new Map<
      string,
      { base: string; tratativa: string; qtd: number; valor: number }
    >();
    for (const r of filteredRealRecords) {
      if (!isCriticalTratativa(r.tratativa)) continue;
      const curr = baseMap.get(r.base) || {
        base: r.base,
        tratativa: r.tratativa,
        qtd: 0,
        valor: 0,
      };
      curr.qtd += r.count ?? 1;
      curr.valor += r.valor;
      baseMap.set(r.base, curr);
    }
    const topBases = Array.from(baseMap.values())
      .sort((a, b) => b.valor - a.valor)
      .slice(0, 5);

    return {
      totalQtd: tQtd,
      totalValor: tVal,
      criticasQtd: cQtd,
      criticasValor: cVal,
      criticasPct: tVal > 0 ? Math.round((cVal / tVal) * 100) : 0,
      tratativasDisplay: mappedTratativas,
      criticasDisplay: crits,
      barSeriesDisplay: barSeries,
      topBasesDisplay: topBases,
    };
  }, [filteredRealRecords, scopeTab, lang]);

  // Impacto por Aging (1 dia, 2 dias, 3-4 dias, 5-7 dias, 8+ dias)
  const agingBuckets = useMemo(() => {
    const isZh = lang === "zh";
    const defs = [
      { id: "1d", label: isZh ? "1天" : "1 dia", qtd: 0, valor: 0 },
      { id: "2d", label: isZh ? "2天" : "2 dias", qtd: 0, valor: 0 },
      { id: "3-4d", label: isZh ? "3-4天" : "3 a 4 dias", qtd: 0, valor: 0 },
      { id: "5-7d", label: isZh ? "5-7天" : "5 a 7 dias", qtd: 0, valor: 0 },
      { id: "8d+", label: isZh ? "8天以上" : "8+ dias", qtd: 0, valor: 0 },
    ];
    if (!filteredRealRecords) return [];
    let hasAging = false;
    for (const r of filteredRealRecords) {
      if (!r.aging || /^\d{4}-\d{2}-\d{2}$/.test(r.aging)) continue;
      const numMatch = r.aging.match(/\d+/);
      if (!numMatch) continue;
      hasAging = true;
      const days = Number(numMatch[0]);
      const inc = r.count ?? 1;
      const bucket =
        days <= 1
          ? defs[0]
          : days === 2
            ? defs[1]
            : days <= 4
              ? defs[2]
              : days <= 7
                ? defs[3]
                : defs[4];
      bucket.qtd += inc;
      bucket.valor += r.valor;
    }
    return hasAging ? defs.filter((b) => b.qtd > 0) : [];
  }, [filteredRealRecords, lang]);

  if (checkingAuth || !user) {
    return <JTSplashLoader />;
  }

  const donutData =
    donutFilter === "criticas" ? criticasDisplay : tratativasDisplay;
  const donutCenterQtd = donutData.reduce((acc, i) => acc + i.qtd, 0);

  return (
    <div className="relative min-h-screen bg-[#F5F6F8] dark:bg-[#0B0B0E] text-neutral-900 dark:text-neutral-100 transition-colors duration-300 overflow-x-hidden">
      {/* Hidden Excel File Input (supports single or multiple daily files at once) */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls"
        multiple
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Hidden Avatar Photo Input */}
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/*"
        onChange={handleAvatarChange}
        className="hidden"
      />

      {/* Subtle Interactive Molten Backdrop */}
      <MoltenBackdrop intensity="subtle" />

      {/* Feishu Report Generator Modal */}
      {workbookData && (
        <FeishuReportModal
          open={feishuOpen}
          onClose={() => setFeishuOpen(false)}
          records={workbookData.records}
          fileName={workbookData.fileName}
          defaultSheet={scopeTab === "sem_mov" ? "Sem Mov" : "Retidos"}
          defaultUnit={unitFilter}
          defaultRm={selectedRms.length === 1 ? selectedRms[0] : "Todos"}
          rms={workbookData.rms}
          ufs={workbookData.ufs}
          onNotify={showToast}
        />
      )}

      {/* RM Login Confirmation & Selector Modal */}
      <RmConfigModal
        open={rmModalOpen}
        onClose={handleCloseRmModal}
        userName={user.displayName}
        availableRms={availableRms}
        customRms={customRms}
        selectedRms={selectedRms}
        onToggleRm={toggleRm}
        onClearRms={clearSelectedRms}
        onAddCustomRm={handleAddCustomRm}
        onRemoveCustomRm={handleRemoveCustomRm}
      />

      {/* JMS Cross-Reference Modal */}
      {workbookData && (
        <JmsCrossRefModal
          open={jmsOpen}
          onClose={() => setJmsOpen(false)}
          shipments={filteredRealRecords || workbookData.records}
          initialFilter={jmsInitialFilter}
          onSummaryChange={setJmsSummary}
          onNotify={showToast}
        />
      )}

      {/* Cobranças Workspace Modal */}
      <CobrancasModal
        open={cobrancasOpen}
        onClose={() => setCobrancasOpen(false)}
        user={user}
        shipments={filteredRealRecords || workbookData?.records || []}
        jmsSummary={jmsSummary}
        onJmsSummaryChange={setJmsSummary}
        onUploadDailyExcel={() => {
          setCobrancasOpen(false);
          fileInputRef.current?.click();
        }}
        onOpenJms={openJmsCrossRef}
        onNotify={showToast}
      />

      {/* Feedback & Melhorias Modal */}
      <FeedbackModal
        open={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        user={user}
        onNotify={showToast}
      />

      {/* Smart J&T Consultant Modal */}
      <SmartConsultantModal
        open={consultantOpen}
        onClose={() => setConsultantOpen(false)}
        activeRecords={filteredRealRecords || workbookData?.records || []}
        activeDate={activeSnapshotDate}
        availableDates={availableDates}
        selectedRms={selectedRms}
      />

      {/* Floating Smart Consultant Trigger (with subtle Three.js WebGL liquid crimson) */}
      <button
        type="button"
        onClick={() => setConsultantOpen(true)}
        className="fixed bottom-6 right-6 z-40 pill-btn h-12 px-5 bg-[#B8000F] text-white text-xs font-extrabold shadow-crimson-glow hover:scale-105 transition-transform overflow-hidden"
      >
        <CrimsonCardWebGL opacityClass="opacity-45" />
        <span className="relative z-10 flex items-center gap-2 drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
          <Bot className="h-4 w-4" />
          <BilingualTitle k="consultorJT" />
        </span>
      </button>

      {/* Subtle Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-full bg-[#111217] dark:bg-white text-white dark:text-[#111217] px-5 py-3 text-xs font-semibold shadow-2xl">
          <Sparkles className="h-4 w-4 text-[#E60012]" />
          {toastMessage}
        </div>
      )}

      <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-5">
        {/* TOP NAVIGATION BAR */}
        <header className="flex flex-wrap xl:flex-nowrap items-center justify-between gap-3 pb-6">
          <div className="flex items-center gap-3.5 min-w-0">
            <JTLogo variant="auto" className="h-7 w-[110px]" />

            {/* Pill Navigation */}
            <nav className="hidden lg:flex items-center gap-1 rounded-full bg-white/80 dark:bg-[#141419] p-1 border border-black/[0.05] dark:border-white/[0.06] shadow-sm">
              {(
                [
                  { id: "dashboard", label: t("dashboard"), icon: LayoutGrid },
                  { id: "reportes", label: t("reporteFeishu"), icon: Send },
                  { id: "jms", label: t("cruzamentoJms"), icon: GitCompare },
                  { id: "cobrancas", label: t("cobrancas"), icon: FileSpreadsheet },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id === "reportes") {
                        openFeishuGenerator();
                        return;
                      }
                      if (item.id === "jms") {
                        openJmsCrossRef();
                        return;
                      }
                      if (item.id === "cobrancas") {
                        setCobrancasOpen(true);
                        return;
                      }
                      setActiveNav(item.id);
                    }}
                    className={`pill-btn px-3 py-2 text-xs font-semibold whitespace-nowrap ${
                      active
                        ? "bg-[#E60012] text-white shadow-crimson-glow"
                        : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Right Controls: Search + Theme + Bell + User */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden md:flex items-center relative">
              <Search className="h-4 w-4 text-neutral-400 absolute left-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("buscarPlaceholder")}
                className="h-10 w-40 xl:w-44 rounded-full bg-white dark:bg-[#141419] border border-black/[0.05] dark:border-white/[0.06] pl-9 pr-3 text-xs focus:outline-none focus:ring-2 focus:ring-[#E60012]/30 shadow-sm"
              />
            </div>

            <LanguageToggle />
            <ThemeToggle />

            <button
              type="button"
              onClick={() => setFeedbackOpen(true)}
              title="Feedback & Melhorias"
              aria-label="Feedback e Melhorias"
              className="pill-btn h-10 w-10 bg-white dark:bg-[#1C1C23] border border-black/[0.06] dark:border-white/[0.08] text-neutral-700 dark:text-neutral-200 hover:text-[#E60012] shadow-sm"
            >
              <MessageSquarePlus className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() =>
                showToast("3 tratativas críticas aguardando reporte de hoje.")
              }
              aria-label="Notificações"
              className="relative pill-btn h-10 w-10 bg-white dark:bg-[#1C1C23] border border-black/[0.06] dark:border-white/[0.08] text-neutral-700 dark:text-neutral-200 hover:text-[#E60012] shadow-sm"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-[#E60012]" />
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              title="Sair"
              className="pill-btn h-10 pl-1.5 pr-3.5 bg-white dark:bg-[#1C1C23] border border-black/[0.06] dark:border-white/[0.08] shadow-sm hover:border-[#E60012]/40"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E60012] text-white text-xs font-bold overflow-hidden">
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.displayName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  user.displayName.slice(0, 2).toUpperCase()
                )}
              </span>
              <span className="hidden sm:inline text-xs font-semibold max-w-[110px] truncate">
                {user.displayName}
              </span>
              <LogOut className="h-3.5 w-3.5 text-neutral-400" />
            </button>
          </div>
        </header>

        {/* MAIN SHELL: Left Slim Icon Rail + Bento Content */}
        <div className="flex gap-5">
          {/* Left Slim Icon Rail */}
          <aside className="hidden xl:flex flex-col items-center justify-between py-2 w-12 shrink-0">
            <div className="flex flex-col items-center gap-3">
              {[
                {
                  icon: LayoutGrid,
                  active: true,
                  label: "Visão Geral",
                  onClick: () => setActiveNav("dashboard"),
                },
                {
                  icon: FileSpreadsheet,
                  active: false,
                  label: "Importar Planilha",
                  onClick: () => fileInputRef.current?.click(),
                },
                {
                  icon: Send,
                  active: false,
                  label: "Reporte Feishu",
                  onClick: openFeishuGenerator,
                },
                {
                  icon: GitCompare,
                  active: false,
                  label: "Cruzamento JMS",
                  onClick: openJmsCrossRef,
                },
                {
                  icon: Settings,
                  active: false,
                  label: "Configurações",
                  onClick: () => showToast("Configurações em breve."),
                },
              ].map((item, idx) => {
                const Icon = item.icon;
                return (
                  <button
                    key={idx}
                    type="button"
                    title={item.label}
                    onClick={item.onClick}
                    className={`pill-btn h-11 w-11 ${
                      item.active
                        ? "bg-[#111217] dark:bg-[#E60012] text-white shadow-md"
                        : "bg-white dark:bg-[#141419] text-neutral-500 dark:text-neutral-400 border border-black/[0.05] dark:border-white/[0.06] hover:text-[#E60012]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Main Dashboard Area */}
          <div className="flex-1 min-w-0">
            {/* SUB-HEADER ROW: Prominent User Greeting + Actions */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  title="Clique para alterar sua foto de perfil"
                  className="group relative hidden sm:flex h-12 w-12 items-center justify-center rounded-2xl jt-crimson-gradient text-white font-extrabold text-base shadow-crimson-glow shrink-0 overflow-hidden"
                >
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.displayName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    user.displayName.slice(0, 2).toUpperCase()
                  )}
                  <span className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Camera className="h-4 w-4 text-white" />
                  </span>
                </button>
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {editingName ? (
                      <form
                        onSubmit={handleSaveName}
                        className="flex items-center gap-1.5"
                      >
                        <input
                          type="text"
                          value={nameDraft}
                          onChange={(e) => setNameDraft(e.target.value)}
                          placeholder="Como deseja exibir seu nome"
                          autoFocus
                          className="h-9 w-52 sm:w-64 rounded-full bg-white dark:bg-[#1A1A22] border border-[#E60012]/40 px-3.5 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#E60012]/30"
                        />
                        <button
                          type="submit"
                          disabled={savingName}
                          className="pill-btn h-9 px-3 bg-[#E60012] text-white text-xs font-bold"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingName(false)}
                          className="pill-btn h-9 w-9 bg-neutral-100 dark:bg-[#1F1F28] text-neutral-500"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    ) : (
                      <>
                        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                          {t("ola")}{" "}
                          <span className="bg-gradient-to-r from-[#E60012] to-[#FF4D5E] bg-clip-text text-transparent">
                            {user.displayName}
                          </span>
                        </h1>
                        <button
                          type="button"
                          onClick={() => {
                            setNameDraft(user.displayName);
                            setEditingName(true);
                          }}
                          title="Editar como seu nome aparece"
                          aria-label="Editar nome de exibição"
                          className="h-7 w-7 rounded-full flex items-center justify-center text-neutral-400 hover:text-[#E60012] hover:bg-white/80 dark:hover:bg-white/10 transition"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {/* Dynamic RM (Gerentes) Multi-Select Button */}
                <button
                  type="button"
                  onClick={() => setRmModalOpen(true)}
                  className={`pill-btn h-10 px-3.5 sm:px-4 text-xs font-semibold shadow-sm border transition whitespace-nowrap shrink-0 ${
                    selectedRms.length > 0
                      ? "bg-[#111217] dark:bg-white text-white dark:text-[#111217] border-transparent"
                      : "bg-white dark:bg-[#141419] text-neutral-700 dark:text-neutral-200 border-black/[0.06] dark:border-white/[0.06] hover:border-[#E60012]/40"
                  }`}
                >
                  <Users className="h-3.5 w-3.5 text-[#E60012]" />
                  <span>
                    {selectedRms.length === 0
                      ? "Meus RMs: Todos"
                      : selectedRms.length === 1
                        ? `RM: ${selectedRms[0]}`
                        : `${selectedRms.length} RMs ativos`}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>

                {/* Franquia / Base / Todos Switcher */}
                <div className="inline-flex items-center rounded-full bg-white dark:bg-[#141419] p-1 border border-black/[0.06] dark:border-white/[0.06] shadow-sm">
                  {(["Franquia", "Base", "Todos"] as const).map((unit) => (
                    <button
                      key={unit}
                      type="button"
                      onClick={() => setUnitFilter(unit)}
                      className={`pill-btn px-3.5 py-1.5 text-xs font-semibold ${
                        unitFilter === unit
                          ? "bg-[#111217] dark:bg-white text-white dark:text-[#111217]"
                          : "text-neutral-500 dark:text-neutral-400"
                      }`}
                    >
                      {unit === "Franquia"
                        ? t("franquia")
                        : unit === "Base"
                          ? t("base")
                          : t("todos")}
                    </button>
                  ))}
                </div>

                {/* Primary CTA: Importar Planilha (.xlsx) */}
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="pill-btn h-10 px-4 bg-[#E60012] hover:bg-[#C80010] text-white text-xs font-semibold shadow-crimson-glow disabled:opacity-60"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {uploading ? "Lendo planilha..." : t("incluirPlanilha")}
                </button>

                {/* Interactive Date / Range Selector Pill */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setDateMenuOpen((v) => !v)}
                    className="pill-btn h-10 px-4 bg-white dark:bg-[#141419] border border-black/[0.06] dark:border-white/[0.06] hover:border-[#E60012]/40 text-xs font-semibold text-neutral-700 dark:text-neutral-200 shadow-sm whitespace-nowrap"
                  >
                    <Calendar className="h-3.5 w-3.5 text-[#E60012]" />
                    <span>
                      {activeSnapshotDate
                        ? rangeStartDate && rangeStartDate !== activeSnapshotDate
                          ? `${formatSnapshotDateBR(rangeStartDate).slice(0, 5)} → ${formatSnapshotDateBR(activeSnapshotDate).slice(0, 5)}`
                          : formatSnapshotDateBR(activeSnapshotDate)
                        : workbookData
                          ? "Planilha Ativa"
                          : "11/12/2026"}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 text-neutral-400" />
                  </button>

                  {dateMenuOpen && (
                    <div className="fixed inset-x-3 top-24 sm:top-auto sm:inset-x-auto sm:absolute sm:left-0 lg:left-auto lg:right-0 sm:mt-2 sm:w-80 max-w-[calc(100vw-1.5rem)] max-h-[75vh] overflow-y-auto rounded-2xl bg-white/95 dark:bg-[#141419]/95 backdrop-blur-xl border border-black/[0.08] dark:border-white/[0.08] shadow-2xl p-4 z-[90] space-y-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                          Consultar Dia ou Período
                        </span>
                        <button
                          type="button"
                          onClick={() => setDateMenuOpen(false)}
                          className="text-neutral-400 hover:text-[#E60012]"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>

                      {/* Saved Days Chips */}
                      {availableDates.length > 0 ? (
                        <div>
                          <p className="text-[11px] font-semibold text-neutral-500 mb-2">
                            Dias salvos ({availableDates.length})
                          </p>
                          <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                            {availableDates.map((d) => {
                              const isSelected =
                                activeSnapshotDate === d &&
                                (!rangeStartDate || rangeStartDate === d);
                              return (
                                <button
                                  key={d}
                                  type="button"
                                  disabled={loadingDateRange}
                                  onClick={() => handleSelectDateRange(d, d)}
                                  className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-bold transition ${
                                    isSelected
                                      ? "bg-[#E60012] text-white"
                                      : "bg-neutral-100 dark:bg-[#1E1E28] text-neutral-700 dark:text-neutral-200 hover:bg-[#E60012]/15 hover:text-[#E60012]"
                                  }`}
                                >
                                  {formatSnapshotDateBR(d).slice(0, 5)}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-neutral-400">
                          Importe planilhas para consultar o histórico por dia.
                        </p>
                      )}

                      {/* Custom Range (Modern Presets + De -> Até) */}
                      {availableDates.length > 1 && (
                        <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.06] space-y-2.5">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                            Comparar / Somar Período
                          </p>
                          <div className="grid grid-cols-3 gap-1.5">
                            {[
                              { label: "3 dias", count: 3 },
                              { label: "7 dias", count: 7 },
                              { label: "Mês todo", count: availableDates.length },
                            ].map((p) => (
                              <button
                                key={p.label}
                                type="button"
                                disabled={loadingDateRange}
                                onClick={() => {
                                  const end = availableDates[0];
                                  const start =
                                    availableDates[
                                      Math.min(p.count - 1, availableDates.length - 1)
                                    ];
                                  handleSelectDateRange(start, end);
                                }}
                                className="rounded-xl bg-neutral-100 dark:bg-[#1E1E28] hover:bg-[#E60012] hover:text-white py-1.5 text-[11px] font-bold text-neutral-700 dark:text-neutral-200 transition"
                              >
                                {p.label}
                              </button>
                            ))}
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div className="rounded-xl bg-neutral-100 dark:bg-[#1E1E28] px-2.5 py-1.5 border border-black/[0.04] dark:border-white/[0.06]">
                              <span className="block text-[9px] font-mono uppercase text-neutral-400">
                                Início
                              </span>
                              <select
                                value={draftStart}
                                onChange={(e) => setDraftStart(e.target.value)}
                                className="w-full bg-transparent text-xs font-mono font-bold focus:outline-none"
                              >
                                {[...availableDates].reverse().map((d) => (
                                  <option key={d} value={d} className="text-black">
                                    {formatSnapshotDateBR(d)}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="rounded-xl bg-neutral-100 dark:bg-[#1E1E28] px-2.5 py-1.5 border border-black/[0.04] dark:border-white/[0.06]">
                              <span className="block text-[9px] font-mono uppercase text-neutral-400">
                                Fim
                              </span>
                              <select
                                value={draftEnd}
                                onChange={(e) => setDraftEnd(e.target.value)}
                                className="w-full bg-transparent text-xs font-mono font-bold focus:outline-none"
                              >
                                {availableDates.map((d) => (
                                  <option key={d} value={d} className="text-black">
                                    {formatSnapshotDateBR(d)}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={loadingDateRange}
                            onClick={() =>
                              handleSelectDateRange(draftStart, draftEnd)
                            }
                            className="w-full pill-btn h-9 bg-[#E60012] hover:bg-[#C80010] text-white text-xs font-bold shadow-crimson-glow"
                          >
                            {loadingDateRange
                              ? "Carregando..."
                              : "Aplicar Período"}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* INTERACTIVE TIPS CAROUSEL (Pause / Prev / Next) */}
            <TipsCarousel />

            {/* DEVOLUÇÃO ELIGIBLE HIGHLIGHT BANNER (FAQ Qualidade — Finalizadores + 3×) */}
            {jmsSummary && jmsSummary.devolucaoQtd > 0 && (
              <div className="mb-5 rounded-[24px] border border-purple-500/30 bg-gradient-to-r from-purple-600/10 via-[#E60012]/10 to-purple-500/5 dark:from-purple-950/50 dark:via-[#2A0A10]/60 dark:to-purple-950/30 p-4 sm:p-5 shadow-sm backdrop-blur-md">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-purple-600 text-white shadow-lg shadow-purple-600/25">
                      <RotateCcw className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-purple-600 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                          Solicitar Devolução
                        </span>
                        <span className="text-xs font-bold text-purple-700 dark:text-purple-300">
                          Critérios FAQ de Qualidade atendidos no JMS
                        </span>
                      </div>
                      <p className="mt-1 text-sm sm:text-base font-extrabold text-neutral-900 dark:text-white">
                        {jmsSummary.devolucaoQtd.toLocaleString("pt-BR")} remessas elegíveis{" "}
                        <span className="text-purple-600 dark:text-purple-400 font-mono">
                          ({formatBRL(jmsSummary.devolucaoValor)})
                        </span>
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/80 dark:bg-white/10 px-2.5 py-0.5 text-neutral-700 dark:text-neutral-200">
                          Finalizadores (D16a / D65e / Interceptado):{" "}
                          <strong className="font-mono text-purple-600 dark:text-purple-300">
                            {jmsSummary.finalizadoresQtd.toLocaleString("pt-BR")}
                          </strong>
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/80 dark:bg-white/10 px-2.5 py-0.5 text-neutral-700 dark:text-neutral-200">
                          Critério 3× (3 saídas + 3 problemáticos iguais em dias distintos):{" "}
                          <strong className="font-mono text-purple-600 dark:text-purple-300">
                            {jmsSummary.criterio3xQtd.toLocaleString("pt-BR")}
                          </strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setJmsInitialFilter("DEVOLUCAO");
                      setJmsOpen(true);
                    }}
                    className="pill-btn bg-purple-600 hover:bg-purple-700 text-white px-4 py-2.5 text-xs font-bold shadow-md shadow-purple-600/20 shrink-0"
                  >
                    Ver Casos para Devolução
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* 3-COLUMN BENTO GRID */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* COLUMN 1 (Left Tall Card - 4 cols): Consolidado Geral + Capsule Bar Chart */}
              <InteractiveCard className="lg:col-span-4 bento-card p-6 flex flex-col justify-between relative overflow-hidden">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 h-44 w-64 rounded-full bg-gradient-to-br from-[#E60012]/30 via-[#FF4D5E]/25 to-orange-300/20 dark:from-[#E60012]/35 dark:via-[#FF3B4B]/20 dark:to-transparent blur-2xl"
                />

                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-5">
                    <h2 className="text-base font-bold">
                      <BilingualTitle
                        k="consolidado"
                        suffix={`(${
                          unitFilter === "Franquia"
                            ? t("franquia")
                            : unitFilter === "Base"
                              ? t("base")
                              : t("todos")
                        })`}
                      />
                    </h2>
                    <button
                      type="button"
                      aria-label="Filtros"
                      onClick={openFeishuGenerator}
                      className="h-8 w-8 rounded-full bg-neutral-100 dark:bg-[#1F1F27] flex items-center justify-center text-neutral-500 hover:text-[#E60012] transition"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Segmented Pill Tabs: Geral | Retidos | Sem Mov */}
                  <div className="grid grid-cols-3 gap-1 rounded-full bg-white/80 dark:bg-[#1D1D25]/90 backdrop-blur-md p-1 border border-black/[0.05] dark:border-white/[0.08] mb-5">
                    {(
                      [
                        { id: "geral", label: "Geral" },
                        { id: "retidos", label: "Retidos" },
                        { id: "sem_mov", label: "Sem Mov" },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setScopeTab(tab.id)}
                        className={`pill-btn py-1.5 text-xs font-semibold ${
                          scopeTab === tab.id
                            ? "bg-[#111217] dark:bg-[#E60012] text-white shadow-sm"
                            : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* Hero KPI Glass Box */}
                  <div className="rounded-3xl bg-white/75 dark:bg-[#1B1B23]/80 backdrop-blur-xl border border-black/[0.04] dark:border-white/[0.06] p-5 mb-5">
                    <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                      {t("valorTotalAberto")}
                    </p>
                    <p className="text-2xl sm:text-3xl font-extrabold font-mono tracking-tight mt-1">
                      {formatBRL(totalValor)}
                    </p>

                    <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-black/[0.05] dark:border-white/[0.06]">
                      <div>
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                          {t("totalRemessas")}
                        </p>
                        <p className="text-sm font-bold font-mono mt-0.5">
                          {totalQtd.toLocaleString("pt-BR")}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                          {t("tresCriticas")}
                        </p>
                        <p className="text-sm font-bold font-mono text-[#E60012] mt-0.5">
                          {criticasQtd.toLocaleString("pt-BR")}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Capsule Bar Chart */}
                <div className="relative z-10">
                  <div className="h-[200px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={barSeriesDisplay}
                        barGap={4}
                        margin={{ top: 8, right: 4, left: -24, bottom: 0 }}
                      >
                        <XAxis
                          dataKey="label"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 10, fill: "#8A8F98" }}
                        />
                        <YAxis
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 10, fill: "#8A8F98" }}
                          tickFormatter={(v) => `${v}k`}
                        />
                        <Tooltip
                          cursor={{ fill: "rgba(230,0,18,0.05)", radius: 10 }}
                          contentStyle={{
                            borderRadius: "14px",
                            border: "none",
                            backgroundColor: "#111217",
                            color: "#fff",
                            fontSize: "12px",
                          }}
                          formatter={(value: number) => [
                            `R$ ${value.toFixed(1)}k`,
                            "",
                          ]}
                        />
                        <Bar
                          dataKey="retidos"
                          name="Retidos"
                          fill="#E60012"
                          radius={[99, 99, 99, 99]}
                          barSize={10}
                        />
                        <Bar
                          dataKey="semMov"
                          name="Sem Mov"
                          fill="#FDA4AF"
                          radius={[99, 99, 99, 99]}
                          barSize={10}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="flex items-center justify-center gap-5 mt-2 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#E60012]" />
                      {lang === "zh" ? "滞留件 (千雷亚尔)" : "Retidos (R$ mil)"}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#FDA4AF]" />
                      {lang === "zh" ? "无动静 (千雷亚尔)" : "Sem Mov (R$ mil)"}
                    </span>
                  </div>
                </div>
              </InteractiveCard>

              {/* COLUMN 2 (Center Stack - 4 cols): Críticos Progress + Donut + Tratativas */}
              <div className="lg:col-span-4 flex flex-col gap-5">
                {/* Card 2A: Concentração de Críticos */}
                <InteractiveCard className="bento-card p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-base font-bold">
                      <BilingualTitle k="impacto3Criticas" />
                    </h2>
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-neutral-100 dark:bg-[#1F1F27] text-neutral-500">
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </div>

                  <div className="flex items-end justify-between gap-2 mb-3">
                    <div>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        {t("criticasTotalGeral")}
                      </p>
                      <p className="text-sm font-bold font-mono mt-0.5">
                        {formatBRL(criticasValor)}{" "}
                        <span className="text-neutral-400 font-normal">
                          / {formatBRL(totalValor)}
                        </span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        {t("participacao")}
                      </p>
                      <p className="text-sm font-extrabold font-mono text-[#E60012]">
                        {criticasPct}%
                      </p>
                    </div>
                  </div>

                  <div className="h-2.5 w-full rounded-full bg-neutral-100 dark:bg-[#22222B] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#E60012] via-[#FF4D5E] to-[#FB923C] transition-all duration-500"
                      style={{ width: `${criticasPct}%` }}
                    />
                  </div>
                </InteractiveCard>

                {/* Card 2B: Donut Distribuição por Tratativa */}
                <InteractiveCard className="bento-card p-6 flex-1 flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-base font-bold">
                      <BilingualTitle k="tratativas" />
                    </h2>
                    <div className="inline-flex rounded-full bg-neutral-100 dark:bg-[#1E1E26] p-1">
                      {(
                        [
                          { id: "todas", label: t("todas") },
                          { id: "criticas", label: t("tresCriticas") },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setDonutFilter(opt.id)}
                          className={`pill-btn px-3 py-1 text-[11px] font-semibold ${
                            donutFilter === opt.id
                              ? "bg-[#111217] dark:bg-[#E60012] text-white"
                              : "text-neutral-500 dark:text-neutral-400"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-12 items-center gap-2 my-auto">
                    <div className="col-span-6 relative h-[170px]">
                      <div className="pointer-events-none absolute inset-0 z-0 flex flex-col items-center justify-center">
                        <span className="text-[10px] text-neutral-400">{t("total")}</span>
                        <span className="text-base font-extrabold font-mono">
                          {donutCenterQtd.toLocaleString("pt-BR")}
                        </span>
                      </div>
                      <div className="relative z-10 h-full w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={donutData}
                              dataKey="qtd"
                              nameKey="name"
                              innerRadius={48}
                              outerRadius={72}
                              paddingAngle={3}
                              strokeWidth={0}
                            >
                              {donutData.map((entry) => (
                                <Cell key={entry.name} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip
                              wrapperStyle={{ zIndex: 50, pointerEvents: "none" }}
                              contentStyle={{
                                borderRadius: "12px",
                                border: "1px solid rgba(255,255,255,0.14)",
                                backgroundColor: "#111217",
                                color: "#ffffff",
                                fontSize: "11px",
                                boxShadow: "0 12px 28px rgba(0,0,0,0.35)",
                              }}
                              itemStyle={{ color: "#ffffff", fontWeight: 600 }}
                              labelStyle={{ color: "#FDA4AF", fontWeight: 700 }}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="col-span-6 space-y-2">
                      {donutData.map((item) => (
                        <div
                          key={item.name}
                          className="flex items-center justify-between gap-2 text-[11px]"
                        >
                          <span className="inline-flex items-center gap-1.5 truncate text-neutral-600 dark:text-neutral-300">
                            <span
                              className="h-2 w-2 rounded-full shrink-0"
                              style={{ backgroundColor: item.color }}
                            />
                            <span className="truncate">{item.shortName}</span>
                          </span>
                          <span className="font-mono font-semibold text-neutral-800 dark:text-neutral-200">
                            {item.qtd.toLocaleString("pt-BR")}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </InteractiveCard>

                {/* Card 2C: Mini Breakdown das 3 Críticas */}
                <InteractiveCard className="bento-card p-5">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-sm font-bold">
                      <BilingualTitle k="focoCobranca" />
                    </h2>
                    <MoreHorizontal className="h-4 w-4 text-neutral-400" />
                  </div>
                  <div className="space-y-2.5">
                    {criticasDisplay.map((item) => {
                      const pct =
                        criticasValor > 0
                          ? Math.round((item.valor / criticasValor) * 100)
                          : 0;
                      return (
                        <div key={item.name}>
                          <div className="flex items-center justify-between text-[11px] mb-1">
                            <span className="font-medium text-neutral-700 dark:text-neutral-300 truncate max-w-[170px]">
                              {item.name}
                            </span>
                            <span className="font-mono font-semibold">
                              {formatBRL(item.valor)}
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-neutral-100 dark:bg-[#22222B] overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{
                                width: `${pct}%`,
                                backgroundColor: item.color,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </InteractiveCard>
              </div>

              {/* COLUMN 3 (Right Stack - 4 cols): Hero Crimson Card + Responsáveis + Top Bases */}
              <div className="lg:col-span-4 flex flex-col gap-5">
                {/* Card 3A: Hero Crimson Card (Three.js WebGL Liquid Silk + 3D Tilt) */}
                <div className="relative pt-3">
                  <div className="absolute top-0 inset-x-7 h-8 rounded-t-[22px] bg-[#111217]/80 dark:bg-white/10" />
                  <div className="absolute top-1.5 inset-x-4 h-8 rounded-t-[22px] bg-[#FF4D5E]/70" />

                  <InteractiveCard
                    as="div"
                    tiltStrength={6}
                    className="relative rounded-[26px] jt-crimson-gradient p-6 text-white shadow-crimson-glow overflow-hidden"
                  >
                    <CrimsonCardWebGL />
                    <div className="relative z-10">
                      <div className="flex items-center justify-between mb-6">
                        <span className="rounded-full bg-white/20 backdrop-blur-md px-3 py-1 text-[11px] font-semibold">
                          {unitFilter === "Franquia"
                            ? t("franquia")
                            : unitFilter === "Base"
                              ? t("base")
                              : t("todos")}{" "}
                          •{" "}
                          {workbookData
                            ? lang === "zh"
                              ? "实时"
                              : "Real"
                            : lang === "zh"
                              ? "预览"
                              : "Preview"}
                        </span>
                        <JTLogo variant="white" className="h-5 w-[90px]" />
                      </div>

                      <p className="text-xs text-white/85 font-medium">
                        <BilingualTitle k="volumeCritico" className="[&>span:last-child]:text-white/75" />
                      </p>
                      <p className="text-3xl font-extrabold font-mono tracking-tight mt-1 drop-shadow-sm">
                        {formatBRL(criticasValor)}
                      </p>

                      <div className="flex items-center justify-between mt-6 pt-4 border-t border-white/25 text-xs">
                        <span className="font-mono text-white/95">
                          {criticasQtd.toLocaleString("pt-BR")} {t("remessas")}
                        </span>
                        <span className="font-mono font-semibold">
                          {activeSnapshotDate
                            ? formatSnapshotDateBR(activeSnapshotDate)
                            : workbookData
                              ? workbookData.availableSheets.join(" + ")
                              : "11/12/2026"}
                        </span>
                      </div>
                    </div>
                  </InteractiveCard>

                  {/* Pill Action under Hero Card */}
                  <button
                    type="button"
                    onClick={openFeishuGenerator}
                    className="mt-3 w-full pill-btn h-11 bg-white dark:bg-[#141419] border border-black/[0.06] dark:border-white/[0.08] text-xs font-semibold hover:border-[#E60012] hover:text-[#E60012] shadow-sm"
                  >
                    <Send className="h-3.5 w-3.5 text-[#E60012]" />
                    {t("gerarReporte")}
                  </button>
                </div>

                {/* Card 3B: Responsáveis Feishu */}
                <InteractiveCard className="bento-card p-5">
                  <div className="flex items-center justify-between mb-3.5">
                    <h2 className="text-sm font-bold">
                      <BilingualTitle k="responsaveisFeishu" />
                    </h2>
                    <span className="text-[11px] font-medium text-neutral-400">
                      {t("mencoes5")}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                    <button
                      type="button"
                      onClick={openFeishuGenerator}
                      title="Editar menções no Gerador Feishu"
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-dashed border-neutral-300 dark:border-neutral-700 text-neutral-400 hover:border-[#E60012] hover:text-[#E60012] transition"
                    >
                      <Plus className="h-4 w-4" />
                    </button>

                    {RESPONSAVEIS_FEISHU.map((person) => (
                      <button
                        key={person.name}
                        type="button"
                        title={person.mention}
                        onClick={() => showToast(`Menção: ${person.mention}`)}
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${person.accent} text-white text-xs font-bold shadow-sm hover:scale-105 transition-transform`}
                      >
                        {person.initials}
                      </button>
                    ))}
                  </div>
                </InteractiveCard>

                {/* Card 3C: Ranking de Bases Ofensoras (Dia / Semana / Mês / Ano) */}
                <InteractiveCard className="bento-card p-5 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
                    <h2 className="text-sm font-bold">
                      <BilingualTitle k="basesOfensoras" />
                    </h2>
                    <div className="inline-flex items-center rounded-full bg-neutral-100 dark:bg-[#1B1B23] p-0.5 border border-black/[0.04] dark:border-white/[0.06]">
                      {(["Dia", "Semana", "Mês", "Ano"] as const).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setOffenderPeriod(p)}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold transition ${
                            offenderPeriod === p
                              ? "bg-[#E60012] text-white"
                              : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
                          }`}
                        >
                          {p === "Dia"
                            ? t("dia")
                            : p === "Semana"
                              ? t("semana")
                              : p === "Mês"
                                ? t("mes")
                                : t("ano")}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    {(periodOffenders || topBasesDisplay).length === 0 ? (
                      <p className="text-xs text-neutral-400 py-4 text-center">
                        Nenhuma base ofensora para o filtro atual.
                      </p>
                    ) : (
                      (periodOffenders || topBasesDisplay).map((item, rankIdx) => {
                        const dir = getBaseDirectoryInfo(item.base);
                        return (
                          <button
                            key={item.base}
                            type="button"
                            onClick={() => {
                              if (dir?.mention) {
                                navigator.clipboard?.writeText(dir.mention).catch(() => {});
                                showToast(
                                  `${item.base} (${dir.supervisor}) — ${dir.mention} copiado!`
                                );
                              } else if (dir && !dir.mention) {
                                showToast(
                                  `${item.base} (${dir.supervisor}) está entre as 12 bases com marcação pendente.`
                                );
                              } else {
                                showToast(`${item.base} — ${item.tratativa}`);
                              }
                            }}
                            className="w-full text-left flex items-center justify-between gap-3 group rounded-xl p-1 -mx-1 hover:bg-neutral-50 dark:hover:bg-white/[0.03] transition"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFF0F1] dark:bg-[#E60012]/15 text-[#E60012] text-[11px] font-extrabold font-mono">
                                {item.qtd}
                              </span>
                              <div className="min-w-0">
                                <p className="text-xs font-bold truncate group-hover:text-[#E60012] transition">
                                  {item.base}
                                </p>
                                <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                                  {dir?.mention
                                    ? `${dir.mention}`
                                    : dir
                                      ? "⚠️ Marcação pendente"
                                      : item.tratativa}
                                </p>
                              </div>
                            </div>

                            <span className="text-xs font-bold font-mono shrink-0 text-neutral-800 dark:text-neutral-200">
                              {formatBRL(item.valor)}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </InteractiveCard>
              </div>
            </div>

            {/* IMPACTO POR AGING (1 dia, 2 dias, 3-4 dias, 5-7 dias, 8+ dias) */}
            {agingBuckets.length > 0 && (
              <InteractiveCard className="mt-5 bento-card p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FFF0F1] dark:bg-[#E60012]/15 text-[#E60012]">
                      <Clock className="h-4 w-4" />
                    </span>
                    <div>
                      <h2 className="text-sm sm:text-base font-bold">
                        <BilingualTitle k="impactoAging" />
                      </h2>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        {t("agingSub")}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  {agingBuckets.map((b) => {
                    const pct =
                      totalValor > 0
                        ? Math.round((b.valor / totalValor) * 100)
                        : 0;
                    return (
                      <div
                        key={b.id}
                        className="rounded-2xl bg-neutral-50 dark:bg-[#191922] border border-black/[0.05] dark:border-white/[0.06] p-3.5"
                      >
                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <span className="text-neutral-600 dark:text-neutral-300">
                            {b.label}
                          </span>
                          <span className="font-mono text-[#E60012]">
                            {pct}%
                          </span>
                        </div>
                        <p className="text-base font-extrabold font-mono mt-1.5 text-neutral-900 dark:text-white">
                          {formatBRL(b.valor)}
                        </p>
                        <p className="text-[11px] font-mono text-neutral-500 mt-0.5">
                          {b.qtd.toLocaleString("pt-BR")} {t("pacotes")}
                        </p>
                        <div className="mt-2.5 h-1.5 w-full rounded-full bg-neutral-200 dark:bg-[#252530] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#E60012] to-[#FB923C]"
                            style={{ width: `${Math.max(4, pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </InteractiveCard>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
