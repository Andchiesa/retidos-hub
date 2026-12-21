export interface CollectionTemplate {
  id: string;
  label: string;
  tratativaKeywords: string[];
  singular: string;
  plural: string;
}

export const COLLECTION_TEMPLATES: CollectionTemplate[] = [
  {
    id: "solicitar_devolucao",
    label: "Pedidos pendentes de solicitação de devolução",
    tratativaKeywords: ["solicitar devolu"],
    singular:
      "Solicito que o pedido que ainda está pendente de solicitação de devolução seja tratado e encaminhado ainda hoje, com urgência.",
    plural:
      "Solicito que os pedidos que ainda estão pendentes de solicitação de devolução sejam tratados e encaminhados ainda hoje, com urgência.",
  },
  {
    id: "devolucao_lote",
    label: "Devoluções aprovadas – inserção em lote",
    tratativaKeywords: ["devolução aprovada", "pedido em lote"],
    singular:
      "A devolução já aprovada e que ainda precisa ser inserida em lote deve ser tratada com prioridade e urgência.",
    plural:
      "As devoluções já aprovadas e que ainda precisam ser inseridas em lote devem ser tratadas com prioridade e urgência.",
  },
  {
    id: "em_base",
    label: "Pedidos parados em base",
    tratativaKeywords: ["em base"],
    singular:
      "Solicito prioridade na movimentação do pedido que está parado em base, garantindo que seja movimentado ainda hoje.",
    plural:
      "Solicito prioridade na movimentação dos pedidos que estão parados em base, garantindo que sejam movimentados ainda hoje.",
  },
  {
    id: "erro_triagem_dc",
    label: "Erros de triagem pendentes de envio ao DC",
    tratativaKeywords: ["erro de triagem"],
    singular:
      "O pedido identificado com erro de triagem e que ainda não foi encaminhado ao DC precisa ser priorizado para carregamento ainda hoje.",
    plural:
      "Os pedidos identificados com erro de triagem e que ainda não foram encaminhados ao DC precisam ser priorizados para carregamento ainda hoje.",
  },
  {
    id: "erro_triagem_base_propria",
    label: "Pedido pertencente à base – tratativa incorreta",
    tratativaKeywords: [],
    singular:
      "Pedido que pertence à própria base não deve ser classificado como erro de triagem. Nesse caso, deve ser realizada uma nova tentativa de entrega, seguindo o fluxo operacional correto.",
    plural:
      "Pedidos que pertencem à própria base não devem ser classificados como erro de triagem. Nesses casos, deve ser realizada uma nova tentativa de entrega, seguindo o fluxo operacional correto.",
  },
  {
    id: "sem_prestacao",
    label: "Pedidos sem prestação de contas",
    tratativaKeywords: ["sem prestação de conta"],
    singular:
      'Solicito a verificação e a devida tratativa do pedido classificado como "Sem Prestação de Contas" junto ao motorista.\n\nO pedido permanece em aberto no sistema/APP, sem registro de retorno à base. É necessário verificar a situação com os responsáveis e regularizar a pendência.',
    plural:
      'Solicito a verificação e a devida tratativa dos pedidos classificados como "Sem Prestação de Contas" junto aos motoristas.\n\nOs pedidos permanecem em aberto no sistema/APP, sem registro de retorno à base. É necessário verificar a situação com os responsáveis e regularizar as pendências.',
  },
  {
    id: "erro_triagem_vs_abrangencia",
    label: "Identificação de erro de triagem x fora de abrangência",
    tratativaKeywords: [],
    singular:
      "A franquia está com dúvidas sobre como diferenciar um erro de triagem de um pedido fora de abrangência?\nIdentificamos que um pedido pertencente à própria base foi devolvido ao SC como erro de triagem, mesmo após a sinalização de que a classificação estava incorreta.\nSolicito que a franquia seja orientada quanto à identificação correta dessas ocorrências, evitando novas classificações indevidas e retrabalho operacional.",
    plural:
      "A franquia está com dúvidas sobre como diferenciar um erro de triagem de um pedido fora de abrangência?\nIdentificamos que pedidos pertencentes à própria base foram devolvidos ao SC como erro de triagem, mesmo após a sinalização de que a classificação estava incorreta.\nSolicito que a franquia seja orientada quanto à identificação correta dessas ocorrências, evitando novas classificações indevidas e retrabalho operacional.",
  },
  {
    id: "expedido_nao_chegou",
    label: "Expedido mas não chegou",
    tratativaKeywords: ["expedido mas não chegou"],
    singular:
      "Expedido mas não chegou com aging informado acima. Peço que realizem o ativo com o cliente.",
    plural:
      "Expedidos mas não chegaram com aging informado acima. Peço que realizem o ativo com o cliente.",
  },
  {
    id: "em_transferencia",
    label: "Em transferência",
    tratativaKeywords: ["em transferência"],
    singular: "Em transferência. Peço que realizem o ativo com o cliente.",
    plural: "Em transferência. Peço que realizem o ativo com o cliente.",
  },
  {
    id: "ausencia_destinatario",
    label: "Ausência do destinatário (2º bipe)",
    tratativaKeywords: ["insucesso"],
    singular:
      "Preciso de prioridade na tratativa desse pedido, com urgência, pois o mesmo já contém o segundo bipe de ausência. Amanhã deverá ocorrer a terceira tentativa de entrega. Realizem o contato ativo com o cliente!",
    plural:
      "Preciso de prioridade na tratativa desses pedidos, com urgência, pois os mesmos já contêm o segundo bipe de ausência. Amanhã deverá ocorrer a terceira tentativa de entrega. Realizem o contato ativo com os clientes!",
  },
  {
    id: "nova_tentativa",
    label: "Realizar nova tentativa de entrega",
    tratativaKeywords: ["nova tentativa"],
    singular:
      "Pedido em base que precisa de uma nova tentativa de entrega. Caso o motorista não consiga efetuar a entrega, é necessário seguir o padrão das 3 saídas (exceto para pedido que já contém problemático de recusa ou mudou-se).",
    plural:
      "Pedidos em base que precisam de uma nova tentativa de entrega. Caso o motorista não consiga efetuar a entrega, é necessário seguir o padrão das 3 saídas (exceto para os pedidos que já contém os problemáticos de recusa e mudou-se).",
  },
  {
    id: "mercadoria_incompleta",
    label: "Mercadoria incompleta (não múltiplo)",
    tratativaKeywords: ["mercadorias incompletas", "mercadoria incompleta"],
    singular:
      "O pedido não se trata de uma mercadoria incompleta, pois em sistema não consta como múltiplo.",
    plural:
      "Os pedidos não se tratam de mercadoria incompleta, pois em sistema não constam como múltiplos.",
  },
  {
    id: "encomenda_lote",
    label: "Encomenda Inserida em Lote",
    tratativaKeywords: ["inserida em lote", "em lote"],
    singular:
      "O pedido está inserido em lote há vários dias. Qual o motivo de ainda estar parado em base?",
    plural:
      "Os pedidos estão inseridos em lote há vários dias. Qual o motivo de ainda estarem parados em base?",
  },
];

export function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Bom dia!";
  if (hour < 18) return "Boa tarde!";
  return "Boa noite!";
}

export function matchTemplateForTratativa(
  tratativa: string
): CollectionTemplate {
  const lower = tratativa.toLowerCase();
  const found = COLLECTION_TEMPLATES.find((t) =>
    t.tratativaKeywords.some((kw) => lower.includes(kw))
  );
  return found || COLLECTION_TEMPLATES[2]; // fallback: Em base
}

export function buildCollectionMessage(params: {
  base: string;
  mention?: string | null;
  supervisorMention?: string | null;
  template: CollectionTemplate;
  remessas: Array<{
    remessa: string;
    aging?: string;
    tratativa?: string;
    valor?: number;
    valorFormatted?: string;
  }>;
}): string {
  const { base, mention, supervisorMention, template, remessas } = params;
  const count = remessas.length;
  const body = count === 1 ? template.singular : template.plural;
  const greeting = getTimeGreeting();

  const mentionParts = Array.from(
    new Set([mention, supervisorMention].filter(Boolean))
  );
  const mentionLine = mentionParts.length > 0 ? `${mentionParts.join(" ")}\n` : "";

  const sortedByValue = [...remessas].sort(
    (a, b) => (b.valor ?? 0) - (a.valor ?? 0)
  );

  const itemsText = sortedByValue
    .map((r) => {
      const parts = [r.remessa];
      if (r.aging) parts.push(r.aging);
      parts.push(base);
      if (r.valorFormatted) parts.push(r.valorFormatted);
      return `• ${parts.join(" | ")}`;
    })
    .join("\n");

  const highValueTop = sortedByValue.filter((r) => (r.valor ?? 0) >= 200).slice(0, 5);
  const highValueBlock =
    highValueTop.length > 0
      ? `\n\n⚠️ Maiores valores agregados (${base}):\n${highValueTop
          .map(
            (r) =>
              `• ${r.remessa}${r.aging ? ` | ${r.aging}` : ""} | ${base} | ${r.valorFormatted || ""}`
          )
          .join("\n")}`
      : "";

  return `${greeting}\n${mentionLine}\n${base} (${count} ${
    count === 1 ? "pacote" : "pacotes"
  })\n\n${body}\n\n${itemsText}${highValueBlock}`;
}
