import { createClient } from "./supabase/client";
import { ParsedWorkbookData, SheetKind, ShipmentRecord } from "./excel-parser";

export interface DailySnapshotRow {
  snapshot_date: string;
  file_name: string;
  sheet_kind: SheetKind;
  unit_type: string;
  rm: string;
  base: string;
  tratativa: string;
  qtd: number;
  valor: number;
}

export function inferSnapshotDate(fileName: string): string {
  // Match patterns like "15-12", "15_12", "15/12"
  const match = fileName.match(/(\d{1,2})[-_/](\d{1,2})(?:[-_/](\d{2,4}))?/);
  const now = new Date();
  if (match) {
    const day = Number(match[1]);
    const month = Number(match[2]);
    let year = match[3] ? Number(match[3]) : now.getFullYear();
    if (year < 100) year += 2000;
    if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }
  return now.toISOString().slice(0, 10);
}

export function formatSnapshotDateBR(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export async function saveDailySnapshot(
  userId: string,
  workbook: ParsedWorkbookData
): Promise<{ ok: boolean; snapshotDate: string; savedRows: number; error?: string }> {
  const supabase = createClient();
  const snapshotDate = inferSnapshotDate(workbook.fileName);

  if (!supabase || process.env.NEXT_PUBLIC_DEMO_MODE === "true") {
    return { ok: false, snapshotDate, savedRows: 0 };
  }

  // Aggregate records into compact daily summary rows
  const agg = new Map<
    string,
    {
      user_id: string;
      snapshot_date: string;
      file_name: string;
      sheet_kind: SheetKind;
      unit_type: string;
      rm: string;
      base: string;
      tratativa: string;
      qtd: number;
      valor: number;
    }
  >();

  for (const r of workbook.records) {
    const key = `${r.sheet}|${r.direcionado}|${r.rm}|${r.base}|${r.tratativa}`;
    const existing = agg.get(key);
    const incQtd = r.count ?? 1;
    if (existing) {
      existing.qtd += incQtd;
      existing.valor = Number((existing.valor + r.valor).toFixed(2));
    } else {
      agg.set(key, {
        user_id: userId,
        snapshot_date: snapshotDate,
        file_name: workbook.fileName,
        sheet_kind: r.sheet,
        unit_type: r.direcionado || "Franquia",
        rm: r.rm || "",
        base: r.base || "Sem Base",
        tratativa: r.tratativa || "Sem Tratativa",
        qtd: incQtd,
        valor: Number(r.valor.toFixed(2)),
      });
    }
  }

  const rows = Array.from(agg.values());

  // Replace existing snapshot for the same user + date to avoid duplicates
  await supabase
    .from("daily_snapshots")
    .delete()
    .eq("user_id", userId)
    .eq("snapshot_date", snapshotDate);

  // Insert in chunks of 400
  for (let i = 0; i < rows.length; i += 400) {
    const chunk = rows.slice(i, i + 400);
    const { error } = await supabase.from("daily_snapshots").insert(chunk);
    if (error) {
      return { ok: false, snapshotDate, savedRows: 0, error: error.message };
    }
  }

  return { ok: true, snapshotDate, savedRows: rows.length };
}

export async function loadLatestSnapshot(): Promise<{
  workbook: ParsedWorkbookData;
  snapshotDate: string;
} | null> {
  const supabase = createClient();
  if (!supabase || process.env.NEXT_PUBLIC_DEMO_MODE === "true") {
    return null;
  }

  const { data: latestRow, error: latestErr } = await supabase
    .from("daily_snapshots")
    .select("snapshot_date, file_name")
    .order("snapshot_date", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (latestErr || !latestRow) return null;

  // Paginate to fetch ALL rows for the latest snapshot_date (avoids Supabase 1000-row default cap)
  const rows: DailySnapshotRow[] = [];
  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from("daily_snapshots")
      .select(
        "snapshot_date, file_name, sheet_kind, unit_type, rm, base, tratativa, qtd, valor"
      )
      .eq("snapshot_date", latestRow.snapshot_date)
      .range(from, from + pageSize - 1);

    if (error || !data || data.length === 0) break;
    rows.push(...(data as DailySnapshotRow[]));
    if (data.length < pageSize) break;
  }

  if (rows.length === 0) return null;

  const rmsSet = new Set<string>();
  const sheetsSet = new Set<SheetKind>();
  const dirSet = new Set<string>();

  const records: ShipmentRecord[] = (rows as DailySnapshotRow[]).map((row, idx) => {
    const sheet: SheetKind = row.sheet_kind === "Sem Mov" ? "Sem Mov" : "Retidos";
    sheetsSet.add(sheet);
    if (row.rm) rmsSet.add(row.rm);
    if (row.unit_type) dirSet.add(row.unit_type);
    return {
      sheet,
      remessa: `SNAP-${idx + 1}`,
      aging: "",
      base: row.base,
      origem: "",
      tratativa: row.tratativa,
      motorista: "",
      rm: row.rm || "",
      supervisor: "",
      uf: "RJ",
      direcionado: row.unit_type || "Franquia",
      valor: Number(row.valor) || 0,
      count: Number(row.qtd) || 1,
    };
  });

  return {
    snapshotDate: latestRow.snapshot_date,
    workbook: {
      fileName: latestRow.file_name || `Snapshot ${latestRow.snapshot_date}`,
      uploadedAt: latestRow.snapshot_date,
      records,
      availableSheets: Array.from(sheetsSet),
      rms: Array.from(rmsSet).sort(),
      ufs: ["RJ", "ES"],
      direcionados: Array.from(dirSet).sort(),
    },
  };
}

export async function listAvailableSnapshotDates(): Promise<string[]> {
  const supabase = createClient();
  if (!supabase || process.env.NEXT_PUBLIC_DEMO_MODE === "true") {
    return [];
  }

  const dates = new Set<string>();
  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from("daily_snapshots")
      .select("snapshot_date")
      .order("snapshot_date", { ascending: false })
      .range(from, from + pageSize - 1);

    if (error || !data || data.length === 0) break;
    for (const row of data) {
      if (row.snapshot_date) dates.add(row.snapshot_date);
    }
    if (data.length < pageSize) break;
  }

  return Array.from(dates).sort((a, b) => b.localeCompare(a));
}

export async function loadSnapshotByRange(
  startDate: string,
  endDate: string
): Promise<{
  workbook: ParsedWorkbookData;
  startDate: string;
  endDate: string;
} | null> {
  const supabase = createClient();
  if (!supabase || process.env.NEXT_PUBLIC_DEMO_MODE === "true") {
    return null;
  }

  const rows: DailySnapshotRow[] = [];
  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from("daily_snapshots")
      .select(
        "snapshot_date, file_name, sheet_kind, unit_type, rm, base, tratativa, qtd, valor"
      )
      .gte("snapshot_date", startDate)
      .lte("snapshot_date", endDate)
      .range(from, from + pageSize - 1);

    if (error || !data || data.length === 0) break;
    rows.push(...(data as DailySnapshotRow[]));
    if (data.length < pageSize) break;
  }

  if (rows.length === 0) return null;

  const rmsSet = new Set<string>();
  const sheetsSet = new Set<SheetKind>();
  const dirSet = new Set<string>();

  const records: ShipmentRecord[] = rows.map((row, idx) => {
    const sheet: SheetKind = row.sheet_kind === "Sem Mov" ? "Sem Mov" : "Retidos";
    sheetsSet.add(sheet);
    if (row.rm) rmsSet.add(row.rm);
    if (row.unit_type) dirSet.add(row.unit_type);
    return {
      sheet,
      remessa: `SNAP-${idx + 1}`,
      aging: row.snapshot_date,
      base: row.base,
      origem: "",
      tratativa: row.tratativa,
      motorista: "",
      rm: row.rm || "",
      supervisor: "",
      uf: "RJ",
      direcionado: row.unit_type || "Franquia",
      valor: Number(row.valor) || 0,
      count: Number(row.qtd) || 1,
    };
  });

  const label =
    startDate === endDate
      ? rows[0]?.file_name || `Snapshot ${formatSnapshotDateBR(endDate)}`
      : `Período ${formatSnapshotDateBR(startDate)} a ${formatSnapshotDateBR(endDate)}`;

  return {
    startDate,
    endDate,
    workbook: {
      fileName: label,
      uploadedAt: endDate,
      records,
      availableSheets: Array.from(sheetsSet),
      rms: Array.from(rmsSet).sort(),
      ufs: ["RJ", "ES"],
      direcionados: Array.from(dirSet).sort(),
    },
  };
}

export async function loadOffendersByPeriod(params: {
  period: "Dia" | "Semana" | "Mês" | "Ano";
  latestDate: string;
  unitFilter: string;
  selectedRms: string[];
}): Promise<Array<{ base: string; tratativa: string; qtd: number; valor: number }> | null> {
  const supabase = createClient();
  if (!supabase || process.env.NEXT_PUBLIC_DEMO_MODE === "true") {
    return null;
  }

  const anchor = new Date(`${params.latestDate}T12:00:00Z`);
  const daysBack =
    params.period === "Dia"
      ? 0
      : params.period === "Semana"
        ? 6
        : params.period === "Mês"
          ? 29
          : 364;
  anchor.setUTCDate(anchor.getUTCDate() - daysBack);
  const startDate = anchor.toISOString().slice(0, 10);

  const allRows: Array<{
    base: string;
    tratativa: string;
    qtd: number;
    valor: number;
  }> = [];

  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    let query = supabase
      .from("daily_snapshots")
      .select("base, tratativa, qtd, valor")
      .gte("snapshot_date", startDate)
      .lte("snapshot_date", params.latestDate)
      .range(from, from + pageSize - 1);

    if (params.unitFilter !== "Todos") {
      query = query.ilike("unit_type", params.unitFilter);
    }
    if (params.selectedRms.length > 0) {
      query = query.in("rm", params.selectedRms);
    }

    const { data, error } = await query;
    if (error || !data || data.length === 0) break;
    allRows.push(...data);
    if (data.length < pageSize) break;
  }

  if (allRows.length === 0) return null;

  const map = new Map<
    string,
    { base: string; tratativa: string; qtd: number; valor: number }
  >();

  for (const row of allRows) {
    const curr = map.get(row.base) || {
      base: row.base,
      tratativa: row.tratativa,
      qtd: 0,
      valor: 0,
    };
    curr.qtd += Number(row.qtd) || 0;
    curr.valor += Number(row.valor) || 0;
    map.set(row.base, curr);
  }

  return Array.from(map.values())
    .sort((a, b) => b.valor - a.valor)
    .slice(0, 5);
}
