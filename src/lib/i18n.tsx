"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type LangMode = "pt" | "bilingual" | "zh";

const STORAGE_KEY = "jt_hub_lang_mode";

export const DICT = {
  dashboard: { pt: "Dashboard", zh: "仪表盘" },
  reporteFeishu: { pt: "Reporte Feishu", zh: "飞书汇报" },
  cruzamentoJms: { pt: "Cruzamento JMS", zh: "JMS核对" },
  cobrancas: { pt: "Cobranças", zh: "催办记录" },
  ola: { pt: "Olá,", zh: "您好，" },
  incluirPlanilha: { pt: "Incluir Planilha", zh: "导入表格" },
  consolidado: { pt: "Consolidado", zh: "数据汇总" },
  geral: { pt: "Geral", zh: "全部" },
  retidos: { pt: "Retidos", zh: "滞留件" },
  semMov: { pt: "Sem Mov", zh: "无动静" },
  franquia: { pt: "Franquia", zh: "加盟商" },
  base: { pt: "Base", zh: "网点" },
  todos: { pt: "Todos", zh: "全部" },
  todas: { pt: "Todas", zh: "全部" },
  valorTotalAberto: { pt: "Valor Total em Aberto", zh: "待处理总金额" },
  totalRemessas: { pt: "Total de Remessas", zh: "总票数" },
  tresCriticas: { pt: "3 Críticas", zh: "三大重点" },
  impacto3Criticas: { pt: "Impacto das 3 Críticas", zh: "三大重点影响" },
  criticasTotalGeral: { pt: "Críticas / Total Geral", zh: "重点问题 / 总计" },
  participacao: { pt: "Participação", zh: "占比" },
  tratativas: { pt: "Tratativas", zh: "处理状态" },
  total: { pt: "Total", zh: "总计" },
  focoCobranca: { pt: "Foco da Cobrança", zh: "催办重点" },
  volumeCritico: { pt: "Volume Crítico para Reporte", zh: "重点汇报金额" },
  remessas: { pt: "remessas", zh: "票" },
  pacotes: { pt: "pacotes", zh: "件" },
  gerarReporte: {
    pt: "Gerar Reporte Feishu (Texto + 4 Prints)",
    zh: "生成飞书汇报（文本 + 4张图）",
  },
  responsaveisFeishu: { pt: "Responsáveis Feishu", zh: "飞书负责人" },
  mencoes5: { pt: "5 menções", zh: "5位负责人" },
  basesOfensoras: { pt: "Bases Mais Ofensoras", zh: "高发网点排名" },
  dia: { pt: "Dia", zh: "日" },
  semana: { pt: "Semana", zh: "周" },
  mes: { pt: "Mês", zh: "月" },
  ano: { pt: "Ano", zh: "年" },
  impactoAging: { pt: "Impacto por Tempo Parado (Aging)", zh: "滞留时长影响" },
  agingSub: {
    pt: "Distribuição de pacotes e valor retido por faixa de dias",
    zh: "按滞留天数统计包裹数及金额分布",
  },
  consultorJT: { pt: "Consultor J&T", zh: "极兔顾问" },
  meusRmsTodos: { pt: "Meus RMs: Todos", zh: "我的RM：全部" },
  buscarPlaceholder: {
    pt: "Buscar base ou remessa...",
    zh: "搜索网点或运单号...",
  },
} as const;

export type DictKey = keyof typeof DICT;

const TRATATIVA_ZH: Record<string, string> = {
  "em base": "滞留网点",
  "pedido sem prestação de conta": "未核销订单",
  "expedido mas não chegou": "有发未到",
  "em trânsito (24h)": "运输中(24h)",
  "em transferência": "中转中",
  "realizar nova tentativa de entrega": "重新派送",
  "solicitar devolução": "申请退件",
  "pedido em lote": "批量件",
  "insucesso": "派送失败",
  "revisão em andamento": "审核中",
  "avaria": "破损件",
  "pacote fora do padrão": "超规件",
  "erro de triagem": "分拣错误",
  "devolução aprovada - etiqueta impressa": "退件已批(已打单)",
  "devolução aprovada e aguardando fluxo": "退件已批待流转",
  "devolução embarcador": "退回发件人",
  "mercadorias incompletas": "货物不全",
  "fiscalização tributária": "税务查验",
  "coletado pelo motorista, mas não processado": "司机已揽未处理",
  "coletado, mas não processado": "已揽未处理",
};

export function translateTratativa(name: string, lang: LangMode): string {
  if (lang !== "zh") return name;
  return TRATATIVA_ZH[name.trim().toLowerCase()] || name;
}

interface LanguageContextValue {
  lang: LangMode;
  setLang: (mode: LangMode) => void;
  t: (key: DictKey) => string;
  zhOf: (key: DictKey) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: "pt",
  setLang: () => {},
  t: (key) => DICT[key].pt,
  zhOf: (key) => DICT[key].zh,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<LangMode>("pt");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as LangMode | null;
      if (saved === "pt" || saved === "bilingual" || saved === "zh") {
        setLangState(saved);
      }
    } catch {
      // ignore
    }
  }, []);

  const setLang = (mode: LangMode) => {
    setLangState(mode);
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // ignore
    }
  };

  const t = (key: DictKey): string => {
    const entry = DICT[key];
    if (lang === "zh") return entry.zh;
    return entry.pt;
  };

  const zhOf = (key: DictKey): string => DICT[key].zh;

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, zhOf }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}

export function BilingualTitle({
  k,
  suffix,
  className = "",
}: {
  k: DictKey;
  suffix?: string;
  className?: string;
}) {
  const { lang, t, zhOf } = useLanguage();
  return (
    <span className={`inline-flex items-baseline gap-1.5 ${className}`}>
      <span>
        {t(k)}
        {suffix ? ` ${suffix}` : ""}
      </span>
      {lang === "bilingual" && (
        <span className="text-[0.78em] font-normal text-neutral-400 dark:text-neutral-500 tracking-wide">
          {zhOf(k)}
        </span>
      )}
    </span>
  );
}
