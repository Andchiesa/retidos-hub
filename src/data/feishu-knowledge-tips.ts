import { DashboardTip } from "@/components/tips-carousel";

export const OFFICIAL_JT_TIPS: DashboardTip[] = [
  {
    tag: "FAQ RJ-ES • Prazo 4h",
    tagZh: "质控FAQ • 4小时时效",
    title: "Expedido mas não chegou & Avarias: registrar em até 4h do deslacre",
    titleZh: "有发未到及破损件：解封后4小时内登记",
    description:
      "Entre 2h e 4h a responsabilidade é dividida; após 4h vai 100% para a Franquia. Avarias exigem 6 fotos obrigatórias (etiqueta + 4 ângulos internos + embalagem).",
    descriptionZh:
      "2至4小时内责任均摊；超过4小时由加盟商承担100%责任。破损件必须上传6张照片（面单+内部4个角度+外包装）。",
  },
  {
    tag: "Arbitragem • Sem Mov",
    tagZh: "仲裁 • 无动静件",
    title: "Captura Inteligente: > 10 dias sem movimentação entra automático",
    titleZh: "智能抓取：超10天无物流更新自动进入仲裁",
    description:
      "Pedidos com mais de 10 dias sem atualização (D-1) são capturados automaticamente para arbitragem como Extravio e não permitem contestação.",
    descriptionZh:
      "超过10天无更新的运单（D-1）将自动判定为遗失并进入仲裁，不可申诉。",
  },
  {
    tag: "Devolução • Regras",
    tagZh: "退件 • 规则",
    title: "Recusa (D16a) e Interceptado: devolução imediata sem custódia",
    titleZh: "拒收 (D16a) 与拦截件：无需滞留立即退回",
    description:
      "Não aguardar prazo de custódia. Para D13a, D13b, D65a, D65b e D65e, realizar 3 tentativas em dias distintos + contato ativo com o destinatário.",
    descriptionZh:
      "无需等待保管期。针对D13a、D13b、D65a、D65b、D65e，需在不同日期进行3次派送并主动联系收件人。",
  },
  {
    tag: "Devolução • Etiqueta",
    tagZh: "退件 • 面单",
    title: "Cobertura de etiqueta original: exceção Shopee e Mercado Livre",
    titleZh: "覆盖原面单规则：Shopee与美客多除外",
    description:
      "Ao colar a nova etiqueta de devolução, cubra a etiqueta original — EXCETO em pacotes Shopee e Mercado Livre. Aprovação manual no JMS tem prazo D-1 útil.",
    descriptionZh:
      "粘贴新退件面单时需覆盖原面单，Shopee和Mercado Livre包裹除外。JMS人工审批时效为D-1个工作日。",
  },
  {
    tag: "FAQ RJ-ES • Prestação",
    tagZh: "质控FAQ • 未核销",
    title: "Pedido sem prestação de conta: prazo máximo de 3 dias",
    titleZh: "派件未核销订单：最长处理期限3天",
    description:
      "O retorno ao galpão para tratativa deve ocorrer no próximo carregamento ou em até 3 dias. Conferência física e sistêmica obrigatória em toda carga.",
    descriptionZh:
      "退回仓库处理需在下次装车或3天内完成，每批货物均须进行实物与系统核对。",
  },
  {
    tag: "Arbitragem • Contestação",
    tagZh: "仲裁 • 申诉时效",
    title: "Prazos de contestação no JMS: 72h úteis ou 48h úteis",
    titleZh: "JMS申诉时效：72个工作小时或48个工作小时",
    description:
      "Avaria e SLA Cadeia: 72h úteis. Reivindicações rápidas elegíveis: 48h úteis. Extravio (S41f/S41g), Roubo/Sinistro e PNR não permitem contestação.",
    descriptionZh:
      "破损及链路SLA为72个工作小时；快速理赔为48个工作小时。遗失(S41f/S41g)、盗抢及PNR不可申诉。",
  },
  {
    tag: "FAQ RJ-ES • Metas",
    tagZh: "质控FAQ • 指标",
    title: "Metas de Qualidade RJ-ES e Alerta de Capotamento",
    titleZh: "RJ-ES质控目标与爆仓预警线",
    description:
      "Taxa Real: 95% | Retidos: 0,02% | Sem Mov: 0,30% | Avaria: 1.500 PPM | Extravio: 3.000 PPM. Alerta de capotamento: ≥ 500 retidos em 1 dia (índice > 0,5).",
    descriptionZh:
      "妥投率95% | 滞留0.02% | 无动静0.30% | 破损1500 PPM | 遗失3000 PPM。单日滞留≥500票（指数>0.5）触发预警。",
  },
  {
    tag: "Arbitragem • Deslacre",
    tagZh: "仲裁 • 解封节点",
    title: "Corte sistêmico de Arbitragem: 06:00:00 após o deslacre",
    titleZh: "系统仲裁截点：解封后06:00:00",
    description:
      "Na norma geral de Arbitragem, registros até 06:00:00 responsabilizam 100% a unidade anterior; após 06:00:01 passam 100% para a unidade registradora.",
    descriptionZh:
      "按仲裁总则，解封后06:00:00前登记由上一站承担100%责任；06:00:01起由登记网点承担100%责任。",
  },
  {
    tag: "FAQ RJ-ES • Qualidade",
    tagZh: "质控FAQ • 异常",
    title: "Extravios (S41f/S41a) e Dupla Etiqueta",
    titleZh: "遗失扫描 (S41f/S41a) 与双面单处理",
    description:
      "Extravios só podem ser bipados pela Qualidade. Em casos de dupla etiqueta (dois IDs diferentes), não realizar o recebimento e reportar no grupo.",
    descriptionZh:
      "遗失仅限质控部门扫描。遇双面单（两个不同运单号）切勿做收件扫描，请立即在群内上报。",
  },
  {
    tag: "Devolução • Proibição",
    tagZh: "退件 • 严禁项",
    title: "POD obrigatório e proibição de assinatura falsa",
    titleZh: "强制上传POD，严禁虚假签收",
    description:
      "Toda entrega ou tratativa exige registro no sistema com foto POD padronizada. Em falta de sinal, utilizar confirmação offline.",
    descriptionZh:
      "所有派送及处理均须上传规范POD照片。无网络信号时请使用离线确认功能。",
  },
];
