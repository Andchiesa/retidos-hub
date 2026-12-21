import * as XLSX from "xlsx";
import { ShipmentRecord } from "./excel-parser";

export type ReturnEligibilityType =
  | "FINALIZADOR_D16A"
  | "FINALIZADOR_D65E"
  | "INTERCEPTADO"
  | "CRITERIO_3X"
  | "CBT_CUSTODIA"
  | null;

export interface JmsRecord {
  remessa: string;
  bipeMaisRecente: string; // Coluna D: Tipo de bipagem
  tempoDigitalizacao: string; // Coluna E: Tempo de digitalização
  baseMaisRecente: string; // Coluna F: Base de escaneamento (onde está agora)
  unidadeDestino: string; // Coluna AR: Unidade de destino
  tipoProblematico: string; // Coluna AJ: Tipo problemático mais recente
  motorista: string; // Coluna R: Correio de coleta ou entrega
  origemPedido: string; // Coluna AV: Nome da origem do pedido
  isMercadoCBT: boolean;
  custodyDays: number;
  validacao: "Válido" | "Inválido"; // Base mais recente === Unidade de destino
  saidasDiasDistintos: number;
  maxProblematicoMesmoTipoDias: number;
  returnEligibility: ReturnEligibilityType;
  returnReason: string | null;
}

export type CrossRefStatus = "COBRAR" | "ATENCAO" | "RESOLVIDO" | "DEVOLUCAO";

export interface CrossRefItem {
  shipment: ShipmentRecord;
  jms: JmsRecord | null;
  status: CrossRefStatus;
  reason: string;
  eligibleForReturn: boolean;
  returnBadge: string | null;
  recommendedTemplateId?: string;
  needsPodValidation?: boolean;
}

export interface CrossRefSummary {
  total: number;
  matchedInJms: number;
  validosQtd: number;
  invalidosQtd: number;
  cobrarQtd: number;
  cobrarValor: number;
  atencaoQtd: number;
  atencaoValor: number;
  resolvidoQtd: number;
  resolvidoValor: number;
  devolucaoQtd: number;
  devolucaoValor: number;
  finalizadoresQtd: number;
  criterio3xQtd: number;
  items: CrossRefItem[];
}

function normStr(val: unknown): string {
  if (val === null || val === undefined) return "";
  return String(val).trim();
}

function cleanRemessa(val: unknown): string {
  if (typeof val === "number" && Number.isFinite(val)) {
    return Math.trunc(val).toString();
  }
  const s = normStr(val).replace(/\s+/g, "").toUpperCase();
  if (/^\d+\.0+$/.test(s)) return s.split(".")[0];
  return s;
}

function extractDay(timestamp: string): string {
  if (!timestamp) return "";
  // Handles "2026-12-14 16:01:08" -> "2026-12-14"
  const match = timestamp.match(/\d{4}-\d{2}-\d{2}/);
  if (match) return match[0];
  return timestamp.slice(0, 10);
}

function pickCol(row: Record<string, unknown>, candidates: string[]): string {
  const keys = Object.keys(row);
  for (const cand of candidates) {
    const found = keys.find(
      (k) => k.trim().toLowerCase() === cand.toLowerCase()
    );
    if (found !== undefined) {
      const v = normStr(row[found]);
      if (v) return v;
    }
  }
  for (const cand of candidates) {
    const found = keys.find((k) =>
      k.trim().toLowerCase().includes(cand.toLowerCase())
    );
    if (found !== undefined) {
      const v = normStr(row[found]);
      if (v) return v;
    }
  }
  return "";
}

function isEligible3xProblemType(cleanProbKey: string): boolean {
  return (
    cleanProbKey.includes("endereço incorreto") ||
    cleanProbKey.includes("endereco incorreto") ||
    cleanProbKey.includes("endereço incompleto") ||
    cleanProbKey.includes("endereco incompleto") ||
    cleanProbKey.includes("impossibilidade de chegar") ||
    cleanProbKey.includes("ausência do destinatário") ||
    cleanProbKey.includes("ausencia do destinatario")
  );
}

interface ScanAccumulator {
  latest: {
    bipe: string;
    tempo: string;
    base: string;
    destino: string;
    problematico: string;
    motorista: string;
  };
  origemPedido: string;
  earliestDay: string;
  saidaDays: Set<string>;
  eligibleProblemDays: Set<string>;
  problemDaysByType: Map<string, Set<string>>;
  hasD16a: boolean;
  hasD65e: boolean;
  hasInterceptado: boolean;
  hasDigitalizacaoInterceptor: boolean;
}

export async function parseJmsFile(file: File): Promise<Map<string, JmsRecord>> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: "array" });
  const accumulators = new Map<string, ScanAccumulator>();

  const sheetNames = wb.SheetNames.includes("Sheet0")
    ? ["Sheet0"]
    : wb.SheetNames;

  for (const sheetName of sheetNames) {
    const sheet = wb.Sheets[sheetName];
    if (!sheet) continue;
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
      defval: "",
    });

    for (const row of rows) {
      const remessa = cleanRemessa(
        pickCol(row, [
          "Número de pedido JMS",
          "Numero de pedido JMS",
          "Remessa",
          "Número de pedido",
          "Waybill",
          "运单号",
        ])
      );
      if (!remessa || remessa.length < 5) continue;

      const bipe = pickCol(row, [
        "Tipo de bipagem",
        "Bipe mais recente",
        "Último movimento",
        "Status JMS",
      ]);
      const tempo = pickCol(row, [
        "Tempo de digitalização",
        "Tempo de digitalizacao",
        "Último bipe em",
        "Scan time",
      ]);
      const base = pickCol(row, [
        "Base de escaneamento",
        "Base mais recente",
        "Base do último bipe",
      ]);
      const destino = pickCol(row, [
        "Unidade de destino",
        "Nome da base de entrega",
      ]);
      const problematico = pickCol(row, [
        "Tipo problemático",
        "Tipo problematico",
        "Problemático",
      ]);
      const motorista = pickCol(row, [
        "Correio de coleta ou entrega",
        "Digitalizador",
        "Motorista",
      ]);
      const origemPedido = pickCol(row, [
        "Nome da origem do pedido",
        "Origem do pedido",
        "Origin",
      ]);

      const day = extractDay(tempo);

      let acc = accumulators.get(remessa);
      if (!acc) {
        acc = {
          latest: { bipe, tempo, base, destino, problematico, motorista },
          origemPedido,
          earliestDay: day,
          saidaDays: new Set<string>(),
          eligibleProblemDays: new Set<string>(),
          problemDaysByType: new Map<string, Set<string>>(),
          hasD16a: false,
          hasD65e: false,
          hasInterceptado: false,
          hasDigitalizacaoInterceptor: false,
        };
        accumulators.set(remessa, acc);
      } else {
        if (tempo && (!acc.latest.tempo || tempo > acc.latest.tempo)) {
          acc.latest = { bipe, tempo, base, destino, problematico, motorista };
        }
        if (origemPedido && !acc.origemPedido) {
          acc.origemPedido = origemPedido;
        }
        if (day && (!acc.earliestDay || day < acc.earliestDay)) {
          acc.earliestDay = day;
        }
      }

      const bipeLower = bipe.toLowerCase();
      const probLower = problematico.toLowerCase();

      // Track delivery attempts (bipe de saída para entrega) by distinct day
      if (
        bipeLower.includes("saída para entrega") ||
        bipeLower.includes("saida para entrega")
      ) {
        if (day) acc.saidaDays.add(day);
      }

      // Track interceptado (Registro de pacote interceptador / Digitalização de pacote interceptor)
      if (
        bipeLower.includes("digitalização de pacote interceptor") ||
        bipeLower.includes("digitalizacao de pacote interceptor")
      ) {
        acc.hasInterceptado = true;
        acc.hasDigitalizacaoInterceptor = true;
      } else if (
        bipeLower.includes("registro de pacote interceptador") ||
        bipeLower.includes("interceptad") ||
        bipeLower.includes("interceptor") ||
        probLower.includes("interceptad") ||
        probLower.includes("interceptor")
      ) {
        acc.hasInterceptado = true;
      }

      // Track problem scans & finalizadores (D16a / D65e)
      if (problematico) {
        const cleanProbKey = probLower.replace(/[.\s_-]+/g, " ").trim();
        if (
          cleanProbKey.includes("d16a") ||
          cleanProbKey.includes("recusa de recebimento")
        ) {
          acc.hasD16a = true;
        }
        if (
          cleanProbKey.includes("d65e") ||
          cleanProbKey.includes("mudou de endere") ||
          cleanProbKey.includes("mudou o endere")
        ) {
          acc.hasD65e = true;
        }

        if (day && isEligible3xProblemType(cleanProbKey)) {
          acc.eligibleProblemDays.add(day);
          const set = acc.problemDaysByType.get(cleanProbKey) || new Set<string>();
          set.add(day);
          acc.problemDaysByType.set(cleanProbKey, set);
        }
      }
    }
  }

  const map = new Map<string, JmsRecord>();

  for (const [remessa, acc] of accumulators.entries()) {
    const validacao: "Válido" | "Inválido" =
      acc.latest.base &&
      acc.latest.destino &&
      acc.latest.base.trim().toUpperCase() ===
        acc.latest.destino.trim().toUpperCase()
        ? "Válido"
        : "Inválido";

    const saidasDiasDistintos = acc.saidaDays.size;
    const maxProblematicoMesmoTipoDias = acc.eligibleProblemDays.size;
    const isMercadoCBT = acc.origemPedido.toUpperCase().includes("CBT");

    let custodyDays = 0;
    if (acc.earliestDay) {
      const parsed = Date.parse(`${acc.earliestDay}T00:00:00Z`);
      if (!Number.isNaN(parsed)) {
        custodyDays = Math.max(0, Math.floor((Date.now() - parsed) / 86400000));
      }
    }

    let returnEligibility: ReturnEligibilityType = null;
    let returnReason: string | null = null;

    if (acc.hasInterceptado) {
      returnEligibility = "INTERCEPTADO";
      returnReason = acc.hasDigitalizacaoInterceptor
        ? "Digitalização de pacote interceptor — tentativa de movimentação em pacote interceptado; solicitar devolução imediata"
        : "Registro de pacote interceptador (matriz >10d) — solicitar processo de devolução";
    } else if (acc.hasD16a && saidasDiasDistintos >= 1) {
      returnEligibility = "FINALIZADOR_D16A";
      returnReason =
        "Finalizador D16a: Recusa pelo cliente — confirmar ativo + print de evidência antes de solicitar devolução";
    } else if (acc.hasD65e && saidasDiasDistintos >= 1) {
      returnEligibility = "FINALIZADOR_D65E";
      returnReason =
        "Finalizador D65e: Destinatário mudou de endereço — confirmar ativo + print de evidência antes de solicitar devolução";
    } else if (saidasDiasDistintos >= 3 && maxProblematicoMesmoTipoDias >= 3) {
      if (isMercadoCBT && custodyDays < 10) {
        returnEligibility = "CBT_CUSTODIA";
        returnReason = `Mercado CBT — manter em custódia por 10 dias corridos (${custodyDays}/10d após 3 tentativas)`;
      } else {
        returnEligibility = "CRITERIO_3X";
        returnReason = isMercadoCBT
          ? `Mercado CBT — custódia de 10 dias concluída (${custodyDays}d), solicitar devolução`
          : `Critério 3× atingido (${saidasDiasDistintos} saídas + ${maxProblematicoMesmoTipoDias} problemáticos elegíveis em dias distintos)`;
      }
    }

    map.set(remessa, {
      remessa,
      bipeMaisRecente: acc.latest.bipe,
      tempoDigitalizacao: acc.latest.tempo,
      baseMaisRecente: acc.latest.base,
      unidadeDestino: acc.latest.destino,
      tipoProblematico: acc.latest.problematico,
      motorista: acc.latest.motorista,
      origemPedido: acc.origemPedido,
      isMercadoCBT,
      custodyDays,
      validacao,
      saidasDiasDistintos,
      maxProblematicoMesmoTipoDias,
      returnEligibility,
      returnReason,
    });
  }

  return map;
}

export function crossReferenceWithJms(
  shipments: ShipmentRecord[],
  jmsMap: Map<string, JmsRecord>
): CrossRefSummary {
  const items: CrossRefItem[] = [];
  let matchedInJms = 0;
  let validosQtd = 0;
  let invalidosQtd = 0;
  let cobrarQtd = 0;
  let cobrarValor = 0;
  let atencaoQtd = 0;
  let atencaoValor = 0;
  let resolvidoQtd = 0;
  let resolvidoValor = 0;
  let devolucaoQtd = 0;
  let devolucaoValor = 0;
  let finalizadoresQtd = 0;
  let criterio3xQtd = 0;

  const todayStr = new Date().toISOString().slice(0, 10);

  for (const shipment of shipments) {
    const key = cleanRemessa(shipment.remessa);
    const jms = jmsMap.get(key) || null;

    let status: CrossRefStatus = "COBRAR";
    let reason = "Não localizado no export JMS";
    let eligibleForReturn = false;
    let returnBadge: string | null = null;
    let recommendedTemplateId: string | undefined;
    const needsPodValidation = shipment.tratativa
      .toLowerCase()
      .includes("solicitar devolu");

    if (jms) {
      matchedInJms += 1;
      if (jms.validacao === "Válido") validosQtd += 1;
      else invalidosQtd += 1;

      const bipe = jms.bipeMaisRecente.toLowerCase();
      const shortDate = extractDay(jms.tempoDigitalizacao);
      const isToday = Boolean(shortDate && shortDate === todayStr);
      const isProblematico =
        bipe.includes("problemático") || bipe.includes("problematico");
      const isSaida =
        bipe.includes("saída para entrega") ||
        bipe.includes("saida para entrega");
      const isEmBaseScan =
        bipe.includes("encomendas recebida") ||
        bipe.includes("encomenda recebida") ||
        bipe.includes("entrada no galpão de pacote não expedido") ||
        bipe.includes("entrada no galpao de pacote nao expedido");
      const isExpedicao =
        bipe.includes("bipe de expedição") ||
        bipe.includes("bipe de expedicao");

      const isSuspeitaExtravio =
        bipe.includes("suspeita de extravio") ||
        bipe.includes("疑似运输途中遗失") ||
        bipe.includes("疑似仓库内遗失");

      if (
        bipe.includes("assinatura de encomenda") ||
        bipe.includes("entregue") ||
        bipe.includes("signed")
      ) {
        status = "RESOLVIDO";
        reason = `Assinatura de encomenda (${shortDate}) — não cobrar`;
      } else if (isSuspeitaExtravio) {
        status = "ATENCAO";
        returnBadge = "Suspeita de Extravio";
        reason = `${
          bipe.includes("trânsito") ||
          bipe.includes("transito") ||
          bipe.includes("疑似运输途中遗失")
            ? "Suspeita de extravio em trânsito"
            : "Suspeita de extravio dentro das bases"
        } — ação interna de finalização (não cobrar)`;
      } else if (jms.returnEligibility === "CBT_CUSTODIA") {
        const agingNum = Number(shipment.aging?.match(/\d+/)?.[0] ?? 0);
        const effectiveDays = Math.max(jms.custodyDays, agingNum);
        if (effectiveDays >= 10) {
          status = "DEVOLUCAO";
          eligibleForReturn = true;
          recommendedTemplateId = "solicitar_devolucao";
          returnBadge = "CBT: Fim Custódia 10d";
          reason = `Mercado CBT — custódia de 10 dias concluída (${effectiveDays}d), solicitar devolução`;
          criterio3xQtd += 1;
        } else {
          status = "ATENCAO";
          eligibleForReturn = false;
          returnBadge = `CBT: Custódia (${effectiveDays}/10d)`;
          reason = `Mercado CBT — manter em custódia por 10 dias corridos (${effectiveDays}/10d)`;
        }
      } else if (jms.returnEligibility) {
        status = "DEVOLUCAO";
        eligibleForReturn = true;
        recommendedTemplateId = "solicitar_devolucao";
        reason = jms.returnReason || "Elegível para devolução";
        if (jms.returnEligibility === "FINALIZADOR_D16A") {
          returnBadge = jms.isMercadoCBT ? "CBT • Finalizador D16a" : "Finalizador D16a";
          finalizadoresQtd += 1;
        } else if (jms.returnEligibility === "FINALIZADOR_D65E") {
          returnBadge = jms.isMercadoCBT ? "CBT • Finalizador D65e" : "Finalizador D65e";
          finalizadoresQtd += 1;
        } else if (jms.returnEligibility === "INTERCEPTADO") {
          returnBadge = "Interceptado";
          finalizadoresQtd += 1;
        } else {
          returnBadge = jms.isMercadoCBT
            ? "CBT: Fim Custódia 10d"
            : "3× Tentativas + 3× Prob.";
          criterio3xQtd += 1;
        }
      } else if (isProblematico) {
        if (isToday) {
          status = "ATENCAO";
          reason = `Insucesso hoje (${shortDate}) — aguardar retorno à base (cobrar a partir de D+1)`;
        } else {
          status = "COBRAR";
          recommendedTemplateId = "sem_prestacao";
          reason = `Sem prestação de contas — Problemático em ${shortDate || "data anterior"}`;
        }
      } else if (isSaida) {
        if (isToday) {
          status = "ATENCAO";
          reason = `Em trânsito hoje (${shortDate}) — não cobrar ainda`;
        } else {
          status = "COBRAR";
          recommendedTemplateId = "sem_prestacao";
          reason = `Sem prestação de contas — Saída para entrega em ${shortDate || "data anterior"}`;
        }
      } else if (isExpedicao) {
        status = "COBRAR";
        recommendedTemplateId = "em_transferencia";
        reason = `Em transferência (Bipe de expedição${shortDate ? ` em ${shortDate}` : ""}) — realizar ativo com o cliente`;
      } else if (jms.validacao === "Inválido") {
        status = "ATENCAO";
        reason = `Inválido: base atual (${jms.baseMaisRecente || "?"}) ≠ destino (${
          jms.unidadeDestino || shipment.base
        })`;
      } else if (isEmBaseScan) {
        status = "COBRAR";
        if (jms.saidasDiasDistintos === 0) {
          recommendedTemplateId = "em_base";
          reason = `Em Base (${jms.bipeMaisRecente}) — 0 saídas para entrega`;
        } else {
          recommendedTemplateId = "nova_tentativa";
          reason = `Realizar nova tentativa — ${jms.saidasDiasDistintos} saída(s) anterior(es)`;
        }
      } else {
        status = "COBRAR";
        const prob = jms.tipoProblematico
          ? jms.tipoProblematico.split(/[\u4e00-\u9fff]/)[0].replace(/\.+$/, "")
          : "";
        reason = prob
          ? `${jms.bipeMaisRecente}: ${prob}`
          : jms.bipeMaisRecente || "Pendente na base";
      }

      if (needsPodValidation && !returnBadge) {
        returnBadge = "Validar POD no JMS";
      }
    }

    if (status === "DEVOLUCAO") {
      devolucaoQtd += 1;
      devolucaoValor += shipment.valor;
    } else if (status === "COBRAR") {
      cobrarQtd += 1;
      cobrarValor += shipment.valor;
    } else if (status === "ATENCAO") {
      atencaoQtd += 1;
      atencaoValor += shipment.valor;
    } else {
      resolvidoQtd += 1;
      resolvidoValor += shipment.valor;
    }

    items.push({
      shipment,
      jms,
      status,
      reason,
      eligibleForReturn,
      returnBadge,
      recommendedTemplateId,
      needsPodValidation,
    });
  }

  const priority: Record<CrossRefStatus, number> = {
    DEVOLUCAO: 0,
    COBRAR: 1,
    ATENCAO: 2,
    RESOLVIDO: 3,
  };
  items.sort((a, b) => {
    if (priority[a.status] !== priority[b.status]) {
      return priority[a.status] - priority[b.status];
    }
    return b.shipment.valor - a.shipment.valor;
  });

  return {
    total: shipments.length,
    matchedInJms,
    validosQtd,
    invalidosQtd,
    cobrarQtd,
    cobrarValor,
    atencaoQtd,
    atencaoValor,
    resolvidoQtd,
    resolvidoValor,
    devolucaoQtd,
    devolucaoValor,
    finalizadoresQtd,
    criterio3xQtd,
    items,
  };
}
