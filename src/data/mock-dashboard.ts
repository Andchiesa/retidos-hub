export interface TratativaItem {
  name: string;
  shortName: string;
  qtd: number;
  valor: number;
  critica: boolean;
  color: string;
}

export interface BaseCriticaItem {
  base: string;
  tratativa: string;
  qtd: number;
  valor: number;
  tipo: "Franquia" | "Base";
}

export interface ResponsavelItem {
  name: string;
  mention: string;
  initials: string;
  accent: string;
}

export const TRATATIVAS_DATA: TratativaItem[] = [
  {
    name: "Em base",
    shortName: "Em base",
    qtd: 1637,
    valor: 119247.41,
    critica: true,
    color: "#E60012",
  },
  {
    name: "Pedido sem prestação de conta",
    shortName: "Sem prest.",
    qtd: 2106,
    valor: 111008.71,
    critica: true,
    color: "#FF4D5E",
  },
  {
    name: "Expedido mas não chegou",
    shortName: "Exp. s/ cheg.",
    qtd: 970,
    valor: 52809.2,
    critica: true,
    color: "#FB923C",
  },
  {
    name: "Em Trânsito (24h)",
    shortName: "Trânsito",
    qtd: 1083,
    valor: 53973.39,
    critica: false,
    color: "#64748B",
  },
  {
    name: "Realizar nova tentativa de entrega",
    shortName: "Nova tent.",
    qtd: 497,
    valor: 35217.34,
    critica: false,
    color: "#94A3B8",
  },
  {
    name: "Outras tratativas",
    shortName: "Outros",
    qtd: 786,
    valor: 45168.91,
    critica: false,
    color: "#CBD5E1",
  },
];

export const BAR_CHART_SERIES = [
  { label: "Em base", retidos: 119.2, semMov: 48.8, critico: 95.4 },
  { label: "Sem prest.", retidos: 111.0, semMov: 62.4, critico: 88.2 },
  { label: "Trânsito", retidos: 54.0, semMov: 28.5, critico: 24.0 },
  { label: "Exp. s/ ch.", retidos: 52.8, semMov: 31.2, critico: 46.5 },
  { label: "Nova tent.", retidos: 35.2, semMov: 14.1, critico: 18.0 },
];

export const TOP_BASES_CRITICAS: BaseCriticaItem[] = [
  {
    base: "F RCB-RJ",
    tratativa: "Pedido sem prestação de conta",
    qtd: 163,
    valor: 18972.54,
    tipo: "Franquia",
  },
  {
    base: "F BRM-RJ",
    tratativa: "Em base",
    qtd: 122,
    valor: 12632.01,
    tipo: "Franquia",
  },
  {
    base: "F GTB-RJ",
    tratativa: "Em base",
    qtd: 97,
    valor: 12274.12,
    tipo: "Franquia",
  },
  {
    base: "F STC-RJ",
    tratativa: "Em base",
    qtd: 199,
    valor: 11941.83,
    tipo: "Franquia",
  },
  {
    base: "F MAR-RJ",
    tratativa: "Expedido mas não chegou",
    qtd: 70,
    valor: 8131.76,
    tipo: "Franquia",
  },
];

export const RESPONSAVEIS_FEISHU: ResponsavelItem[] = [
  {
    name: "Bruno Sotelo",
    mention: "@Bruno Sotelo de Souza Henrique",
    initials: "BS",
    accent: "from-[#E60012] to-[#FF4D5E]",
  },
  {
    name: "Ana Carolina",
    mention: "@ANA CAROLINA DE ALMEIDA GOMES",
    initials: "AC",
    accent: "from-rose-600 to-orange-500",
  },
  {
    name: "Débora Pereira",
    mention: "@DEBORA DOS SANTOS PEREIRA",
    initials: "DP",
    accent: "from-neutral-800 to-neutral-600",
  },
  {
    name: "Vanesa Carvalho",
    mention: "@VANESA MATIAS DE CARVALHO",
    initials: "VC",
    accent: "from-red-700 to-rose-500",
  },
  {
    name: "Eduardo Costa",
    mention: "@Eduardo dos Santos Costa",
    initials: "EC",
    accent: "from-zinc-700 to-red-600",
  },
];

export function formatBRL(value: number): string {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}
