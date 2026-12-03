/* Negócio vazio de partida e os dados de exemplo para demonstração. */
import { uid } from "../armazenamento.js";

/* Issue #95: teste rápido na Calculadora, antes de preencher o Negócio. Três respostas */
/* viram um negócio provisório: aluguel como única conta fixa, a retirada como          */
/* pró-labore e as horas por semana × 52 ÷ 12 semanas por mês, para 1 profissional.    */
/* Sem regime (sem imposto). As outras contas fixas faltam, e o app avisa.             */
export const SEMANAS_POR_MES = 52 / 12;
export function negocioTesteRapido({ aluguel, horasSemana, retirada }) {
  return {
    ...NEGOCIO_PADRAO,
    custosFixos: [{ id: "teste-rapido-aluguel", nome: "Aluguel (teste rápido)", valor: String(aluguel ?? ""), semCaixa: false }],
    profissionais: [],
    numeroProfissionais: "1",
    horasDia: String(horasSemana ?? ""),
    diasMes: String(SEMANAS_POR_MES),
    proLabore: String(retirada ?? ""),
    regime: "indefinido",
  };
}

export const NEGOCIO_PADRAO = {
  custosFixos: [
    { id: uid(), nome: "Aluguel do espaço", valor: "", semCaixa: false },
    { id: uid(), nome: "Água, luz e internet", valor: "", semCaixa: false },
    { id: uid(), nome: "Contador", valor: "", semCaixa: false },
    { id: uid(), nome: "Manutenção de equipamentos", valor: "", semCaixa: false },
    { id: uid(), nome: "Marketing e redes sociais", valor: "", semCaixa: false },
    { id: uid(), nome: "Depreciação de equipamentos e móveis", valor: "", semCaixa: true },
  ],
  insumosCompartilhados: [],
  profissionais: [],
  // Formas de pagamento (Bloco 5): { [id]: { participacaoPct, taxaPct } }.
  recebimento: {},
  perfil: {
    nomeResponsavel: "",
    nomeFantasia: "",
    cnpj: "",
    segmento: null,
    modeloOperacao: null,
    cidade: "",
    estado: "",
  },
  diasMes: "26",
  horasDia: "8",
  numeroProfissionais: "1",
  // Issue #81: % das horas em que não dá para atender. Vazio = 0%, sem número de mercado.
  tempoNaoProdutivoPct: "",
  proLabore: "",
  regime: "indefinido",
  meiDas: "",
  rbt12: "",
  folha12: "",
  atividadeSempreAnexoIII: true,
  capitalInvestido: "",
  taxaRetorno: "0.8",
};

/* ======================================================================= */
/* Dados de exemplo — pra demonstração, NUNCA carregados sozinhos. Números  */
/* calibrados no motor de cálculo real (custo fixo/hora, Simples Nacional,  */
/* markup-divisor) pra fechar num resultado positivo e plausível pra um     */
/* salão pequeno de 2 profissionais — não são dado de mercado nem promessa  */
/* de valor real, só um cenário ilustrativo totalmente editável depois.     */
/* Com a configuração abaixo: receita R$ 10.067,31, resultado R$ 326,06 e   */
/* ponto de equilíbrio contábil R$ 9.222,62 (conferidos em tests/e2e).      */
/* ======================================================================= */
// Perfil usado quando a pessoa pula o cadastro e vai direto ao exemplo (Issue #78).
// Sem ele, o exemplo ficava sem segmento e o cadastro reaparecia.
export const PERFIL_EXEMPLO = {
  nomeResponsavel: "Maria (exemplo)",
  nomeFantasia: "Salão da Maria",
  cnpj: "",
  segmento: "salao",
  modeloOperacao: "equipe",
  cidade: "Feira de Santana",
  estado: "BA",
};

export function gerarDadosExemplo() {
  const negocio = {
    ...NEGOCIO_PADRAO,
    custosFixos: [
      { id: uid(), nome: "Aluguel do espaço", valor: "900", semCaixa: false },
      { id: uid(), nome: "Água, luz e internet", valor: "280", semCaixa: false },
      { id: uid(), nome: "Contador", valor: "180", semCaixa: false },
      { id: uid(), nome: "Manutenção de equipamentos", valor: "", semCaixa: false },
      { id: uid(), nome: "Marketing e redes sociais", valor: "", semCaixa: false },
      { id: uid(), nome: "Depreciação de equipamentos (cadeiras, secadores etc.)", valor: "", semCaixa: true },
    ],
    // Issue #86: as duas profissionais que a capacidade (2 × 8 h × 26 dias) e a
    // comissão de 30% dos serviços já supõem. A Maria é a dona e cuida da gestão
    // (pró-labore); os atendimentos do mês (115) ficam divididos entre as duas.
    // Com as duas a 30%, a comissão média da equipe também é 30%, e os serviços,
    // que usam a comissão própria, não mudam de preço.
    profissionais: [
      { id: uid(), nome: "Ana (exemplo)", ativo: true, vinculo: "comissao", comissaoPct: "30", atendimentosMes: "58" },
      { id: uid(), nome: "Bia (exemplo)", ativo: true, vinculo: "comissao", comissaoPct: "30", atendimentosMes: "57" },
    ],
    diasMes: "26",
    horasDia: "8",
    numeroProfissionais: "2",
    // Issue #81: sem número de mercado para o tempo em que não dá para atender, o
    // exemplo fica em 0% (capacidade prática = total) e os preços não mudam. A
    // pessoa ajusta no Negócio para ver o efeito.
    tempoNaoProdutivoPct: "",
    proLabore: "2200",
    regime: "simples",
    rbt12: "90000",
    folha12: "22000",
    atividadeSempreAnexoIII: true,
    capitalInvestido: "8000",
    taxaRetorno: "0.8",
  };

  const agora = Date.now();
  // Bloco 23: os três serviços mais citados nas conversas com cabeleireiras, com
  // preço calculado perto do que elas contaram cobrar (progressiva ~R$ 200,
  // coloração ~R$ 120, escova ~R$ 50). O preço sai do motor de cálculo a partir
  // dos custos abaixo; "precoConfirmado" é esse mesmo resultado, conferido.
  const servicos = [
    {
      id: uid(),
      nome: "Progressiva",
      categoria: "Cabelo",
      criadoEm: agora,
      editadoEm: agora,
      modo: "descobrir",
      custosVariaveis: [
        { id: uid(), nome: "Produto de progressiva (por aplicação)", modo: "direto", valor: "40" },
        { id: uid(), nome: "Shampoo antirresíduo e máscara", modo: "direto", valor: "6" },
      ],
      comissaoPct: 30,
      taxaCartaoPct: 3,
      margemPct: 25,
      horasPorAtendimento: 3,
      atendimentosMes: 15,
      precoCobrado: null,
      precoConfirmado: 199.09,
      precoSeparadoReferencia: null,
    },
    {
      id: uid(),
      nome: "Coloração",
      categoria: "Cabelo",
      criadoEm: agora,
      editadoEm: agora,
      modo: "descobrir",
      custosVariaveis: [
        { id: uid(), nome: "Tinta e oxidante", modo: "direto", valor: "28" },
        { id: uid(), nome: "Luvas e touca", modo: "direto", valor: "2" },
      ],
      comissaoPct: 30,
      taxaCartaoPct: 3,
      margemPct: 25,
      horasPorAtendimento: 1.5,
      atendimentosMes: 30,
      precoCobrado: null,
      precoConfirmado: 118.99,
      precoSeparadoReferencia: null,
    },
    {
      id: uid(),
      nome: "Escova",
      categoria: "Cabelo",
      criadoEm: agora,
      editadoEm: agora,
      modo: "descobrir",
      custosVariaveis: [
        { id: uid(), nome: "Shampoo e condicionador", modo: "direto", valor: "4.5" },
        { id: uid(), nome: "Finalizador e protetor térmico", modo: "direto", valor: "5" },
      ],
      comissaoPct: 30,
      taxaCartaoPct: 3,
      margemPct: 25,
      horasPorAtendimento: 1,
      atendimentosMes: 70,
      precoCobrado: null,
      precoConfirmado: 50.16,
      precoSeparadoReferencia: null,
    },
  ];

  return { negocio, servicos };
}
