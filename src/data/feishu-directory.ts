export interface BaseDirectoryEntry {
  base: string;
  supervisor: string;
  uf: string;
  rmGroup: string;
  rm: string;
  mention: string | null; // null = pendente de marcação
}

export const PENDING_MENTION_BASES = [
  "F NTG-ES",
  "F RIO-RJ",
  "F IPN-RJ",
  "A DEVOLUÇÃO - RJ",
  "PA NVF-RJ",
  "PA RIO-RJ",
  "MAG-RJ",
  "F VIL-RJ",
  "F SCZ-RJ",
  "F SPB-RJ",
  "F CDR-RJ",
  "F OLA-RJ",
];

// Core lookup from official Feishu sheet "Retornos e Marcações – Grupos"
export const FEISHU_BASE_DIRECTORY: Record<string, BaseDirectoryEntry> = {
  "F RCB-RJ": { base: "F RCB-RJ", supervisor: "Ana carolina", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@FERNANDA ANTUNES DE SOUZA" },
  "F BRM-RJ": { base: "F BRM-RJ", supervisor: "Débora", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@Rafael de Carvalho Alves" },
  "F GTB-RJ": { base: "F GTB-RJ", supervisor: "Ana carolina", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@José Augusto de Oliveira Junior" },
  "F STC-RJ": { base: "F STC-RJ", supervisor: "Ana carolina", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@José Augusto de Oliveira Junior" },
  "F MAR-RJ": { base: "F MAR-RJ", supervisor: "Sotelo", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@CAMILA BONFIM DA SILVA" },
  "F NOV-RJ": { base: "F NOV-RJ", supervisor: "Eduardo", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@JESSICA FERREIRA DOS SANTOS" },
  "F GUA-RJ": { base: "F GUA-RJ", supervisor: "Sotelo", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@JESSICA FERREIRA DOS SANTOS" },
  "F CSM-RJ": { base: "F CSM-RJ", supervisor: "Ana carolina", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@JAYRO DE CARVALHO ALEXANDRE" },
  "F JSA-RJ": { base: "F JSA-RJ", supervisor: "Sotelo", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@RAFAEL DA COSTA ALVES" },
  "F RZE-RJ": { base: "F RZE-RJ", supervisor: "Débora", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@JADSON ALMENIDA BRAGA" },
  "F BAG-RJ": { base: "F BAG-RJ", supervisor: "Ana carolina", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@Juliane Evelyn Silva Santos" },
  "F BFR-RJ": { base: "F BFR-RJ", supervisor: "Eduardo", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@Eduardo dos Santos Costa" },
  "F VRD-RJ": { base: "F VRD-RJ", supervisor: "Débora", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@André Berard" },
  "F VTR-RJ": { base: "F VTR-RJ", supervisor: "Débora", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@Mateus Guimel de Oliveira" },
  "F SNC-RJ": { base: "F SNC-RJ", supervisor: "Ana carolina", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@LEONARDO FERREIRA PAPERA" },
  "F TOS-RJ": { base: "F TOS-RJ", supervisor: "Ana carolina", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@REJANE SORAIA DE OLIVEIRA" },
  "F AGR-RJ": { base: "F AGR-RJ", supervisor: "Débora", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@FLAVIO DA SILVA DOS SANTOS" },
  "F CAM-RJ": { base: "F CAM-RJ", supervisor: "Ana carolina", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@Herman fellipe de Almeida Petzold" },
  "F PLH-RJ": { base: "F PLH-RJ", supervisor: "Vanesa", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@Eduardo dos Santos Costa" },
  "F ITGU-RJ": { base: "F ITGU-RJ", supervisor: "Sotelo", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@Gustavo de Castro Sagário" },
  "F NLP-RJ": { base: "F NLP-RJ", supervisor: "Sotelo", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@ANSELMO LUIZ DE OLIVEIRA HENRIQUES" },
  "F NVG-RJ": { base: "F NVG-RJ", supervisor: "Sotelo", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@Caique Cerqueira" },
  "F JPR-RJ": { base: "F JPR-RJ", supervisor: "Sotelo", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@ISABELLA GUARIENTO DE MOURA" },
  "F MSQ-RJ": { base: "F MSQ-RJ", supervisor: "Sotelo", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@Marcus Vinícius Marinho de Oliveira" },
  "F VLC-RJ": { base: "F VLC-RJ", supervisor: "Débora", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@DIEGO CARDOSO" },
  "F CRP-RJ": { base: "F CRP-RJ", supervisor: "Vanessa", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@Amanda da Silva Pinheiro" },
  "F DUQ-RJ": { base: "F DUQ-RJ", supervisor: "Vanessa", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@Vinicius Lúcio Ribeiro Cardoso" },
  "F PRT-RJ": { base: "F PRT-RJ", supervisor: "Débora", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@FELIPE FERRO" },
  "F DCA-RJ": { base: "F DCA-RJ", supervisor: "Eduardo", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@Debora Barbosa da Silva" },
  "F SCA-RJ": { base: "F SCA-RJ", supervisor: "Ana carolina", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@LUIZ WARLLAN MENDES DOS SANTOS" },
  "F CAX-RJ": { base: "F CAX-RJ", supervisor: "Vanesa", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@Leonardo Pinheiro" },
  "F ARB-RJ": { base: "F ARB-RJ", supervisor: "Vanesa", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@Everlane Maria Ribeiro Peixoto da Silva" },
  "F ITA-RJ": { base: "F ITA-RJ", supervisor: "Sotelo", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@Noêmia Aparecida Ferreira" },
  "F ANC-RJ": { base: "F ANC-RJ", supervisor: "Sotelo", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@Jackson Valdo Macedo dos Santos" },
  "F MQT-RJ": { base: "F MQT-RJ", supervisor: "Sotelo", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@Teresa Cristina Gonçalves da Silva" },
  "F JDA-RJ": { base: "F JDA-RJ", supervisor: "Vanessa", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@GLEYDSON HENRIQUE SOUZA BERTO" },
  "F QMS-RJ": { base: "F QMS-RJ", supervisor: "Sotelo", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: "@MARIA CLARA CORREA DUARTE" },
  "F SCZ-RJ": { base: "F SCZ-RJ", supervisor: "Ana carolina", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: null },
  "F SPB-RJ": { base: "F SPB-RJ", supervisor: "Ana carolina", uf: "RJ", rmGroup: "RJ-RJS", rm: "Willie", mention: null },
  "F PNC-RJ": { base: "F PNC-RJ", supervisor: "Fernando", uf: "RJ", rmGroup: "RJ-RJN", rm: "Aurélio", mention: "@Roberto Andrade de Araújo Barros" },
  "F ALC-ES": { base: "F ALC-ES", supervisor: "Raysan", uf: "ES", rmGroup: "RJ-ESN", rm: "Sunny", mention: "@RAI PEREIRA DA SILVA" },
};

export const SUPERVISOR_MENTIONS: Record<string, string> = {
  "ana carolina": "@ANA CAROLINA DE ALMEIDA GOMES",
  "débora": "@DEBORA DOS SANTOS PEREIRA",
  "debora": "@DEBORA DOS SANTOS PEREIRA",
  "sotelo": "@Bruno Sotelo de Souza Henrique",
  "bruno sotelo": "@Bruno Sotelo de Souza Henrique",
  "eduardo": "@Eduardo dos Santos Costa",
  "vanesa": "@VANESA MATIAS DE CARVALHO",
  "vanessa": "@VANESA MATIAS DE CARVALHO",
};

export function getSupervisorMention(supervisor?: string | null): string | null {
  if (!supervisor) return null;
  const key = supervisor.trim().toLowerCase();
  return SUPERVISOR_MENTIONS[key] || null;
}

export function getBaseDirectoryInfo(baseCode: string): BaseDirectoryEntry | null {
  const key = baseCode.trim().toUpperCase();
  return FEISHU_BASE_DIRECTORY[key] || null;
}
