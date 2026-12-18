import * as XLSX from "xlsx";

export type SheetKind = "Retidos" | "Sem Mov";

export interface ShipmentRecord {
  sheet: SheetKind;
  remessa: string;
  aging: string;
  base: string;
  origem: string;
  tratativa: string;
  motorista: string;
  rm: string;
  supervisor: string;
  uf: string;
  direcionado: string;
  valor: number;
  count?: number;
}

export interface ParsedWorkbookData {
  fileName: string;
  uploadedAt: string;
  records: ShipmentRecord[];
  availableSheets: SheetKind[];
  rms: string[];
  ufs: string[];
  direcionados: string[];
}

export interface PivotRow {
  label: string;
  qtd: number;
  valor: number;
  critica?: boolean;
}

export const CRITICAL_TRATATIVAS = [
  "Em base",
  "Pedido sem prestação de conta",
  "Expedido mas não chegou",
] as const;

export const KNOWN_TRATATIVAS = [
  "Avaria",
  "Coletado pelo motorista, mas não processado",
  "Coletado, mas não processado",
  "Devolução aprovada - etiqueta impressa",
  "Devolução aprovada e aguardando fluxo",
  "Devolução embarcador",
  "Em base",
  "Em transferência",
  "Em Trânsito (24h)",
  "Erro de triagem",
  "Expedido mas não chegou",
  "Fiscalização tributária",
  "Insucesso",
  "Mercadorias incompletas",
  "Pacote fora do padrão",
  "Pedido em lote",
  "Pedido sem prestação de conta",
  "Realizar nova tentativa de entrega",
  "Revisão em andamento",
  "Solicitar Devolução",
] as const;

export function normalizeText(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

export function isCriticalTratativa(tratativa: string): boolean {
  const norm = tratativa.trim().toLowerCase();
  return CRITICAL_TRATATIVAS.some((c) => c.toLowerCase() === norm);
}

function parseNumericValue(val: unknown): number {
  if (typeof val === "number" && !Number.isNaN(val)) return val;
  if (typeof val === "string") {
    const cleaned = val
      .replace(/[R$\s.]/g, "")
      .replace(",", ".");
    const parsed = parseFloat(cleaned);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

function findColumn(row: Record<string, unknown>, candidates: string[]): unknown {
  const keys = Object.keys(row);
  for (const candidate of candidates) {
    const exact = keys.find(
      (k) => k.trim().toLowerCase() === candidate.toLowerCase()
    );
    if (exact !== undefined) return row[exact];
  }
  return "";
}

export async function parseRetidosWorkbook(
  file: File
): Promise<ParsedWorkbookData> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: "array" });

  const records: ShipmentRecord[] = [];
  const availableSheets: SheetKind[] = [];

  const retidosSheetName = wb.SheetNames.find(
    (n) => n.trim().toLowerCase() === "retidos" || n.trim().toLowerCase() === "retido"
  );
  const semMovSheetName = wb.SheetNames.find(
    (n) =>
      n.trim().toLowerCase() === "sem mov" ||
      n.trim().toLowerCase() === "sem movimentação" ||
      n.trim().toLowerCase() === "sem movimentacao"
  );

  const extractSheet = (sheetName: string | undefined, kind: SheetKind) => {
    if (!sheetName) return;
    const sheet = wb.Sheets[sheetName];
    if (!sheet) return;
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
      defval: "",
    });
    if (rows.length > 0) {
      availableSheets.push(kind);
    }

    for (const row of rows) {
      const remessa = normalizeText(findColumn(row, ["Remessa", "Waybill", "Pedido"]));
      const tratativa = normalizeText(findColumn(row, ["Tratativa"]));
      const base = normalizeText(
        findColumn(row, [
          "Nome da base de entrega",
          "Unidade responsável",
          "Unidade responsavel",
          "Base",
        ])
      );

      if (!remessa && !tratativa && !base) continue;

      records.push({
        sheet: kind,
        remessa: remessa || "-",
        aging: normalizeText(
          findColumn(row, ["Tempo de retenção", "Tempo de retencao", "Days"])
        ),
        base: base || "Sem Base",
        origem: normalizeText(findColumn(row, ["Origem do Pedido", "Origem"])),
        tratativa: tratativa || "Sem Tratativa",
        motorista: normalizeText(findColumn(row, ["Motorista"])),
        rm: normalizeText(findColumn(row, ["RM"])) || "Não informado",
        supervisor: normalizeText(findColumn(row, ["Supervisor"])),
        uf: normalizeText(findColumn(row, ["UF"])),
        direcionado: normalizeText(findColumn(row, ["direcionado", "Direcionado"])) || "Outros",
        valor: parseNumericValue(findColumn(row, ["Valor", "Value"])),
      });
    }
  };

  extractSheet(retidosSheetName, "Retidos");
  extractSheet(semMovSheetName, "Sem Mov");

  const rms = Array.from(new Set(records.map((r) => r.rm).filter(Boolean))).sort();
  const ufs = Array.from(new Set(records.map((r) => r.uf).filter(Boolean))).sort();
  const direcionados = Array.from(
    new Set(records.map((r) => r.direcionado).filter(Boolean))
  ).sort();

  return {
    fileName: file.name,
    uploadedAt: new Date().toLocaleString("pt-BR"),
    records,
    availableSheets,
    rms,
    ufs,
    direcionados,
  };
}

export function groupByTratativa(records: ShipmentRecord[]): PivotRow[] {
  const map = new Map<string, { qtd: number; valor: number }>();
  for (const r of records) {
    const key = r.tratativa || "Sem Tratativa";
    const curr = map.get(key) || { qtd: 0, valor: 0 };
    curr.qtd += r.count ?? 1;
    curr.valor += r.valor;
    map.set(key, curr);
  }

  return Array.from(map.entries())
    .map(([label, stats]) => ({
      label,
      qtd: stats.qtd,
      valor: stats.valor,
      critica: isCriticalTratativa(label),
    }))
    .sort((a, b) => b.valor - a.valor);
}

export function groupByBaseForTratativa(
  records: ShipmentRecord[],
  tratativaTarget: string
): PivotRow[] {
  const targetNorm = tratativaTarget.trim().toLowerCase();
  const map = new Map<string, { qtd: number; valor: number }>();

  for (const r of records) {
    if (r.tratativa.trim().toLowerCase() !== targetNorm) continue;
    const key = r.base || "Sem Base";
    const curr = map.get(key) || { qtd: 0, valor: 0 };
    curr.qtd += r.count ?? 1;
    curr.valor += r.valor;
    map.set(key, curr);
  }

  return Array.from(map.entries())
    .map(([label, stats]) => ({
      label,
      qtd: stats.qtd,
      valor: stats.valor,
    }))
    .sort((a, b) => b.valor - a.valor);
}
