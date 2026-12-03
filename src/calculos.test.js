/* ======================================================================= */
/* Testes das contas do Preço Justo (Vitest). Os valores esperados foram   */
/* conferidos à mão e batem com o que o app mostra com "Carregar exemplo". */
/* Se uma mudança alterar um destes números, o teste falha e o merge fica  */
/* bloqueado até alguém confirmar que a conta nova está certa.             */
/* ======================================================================= */
import { describe, expect, it } from "vitest";
import {
  ANEXO_I,
  ANEXO_III,
  ANEXO_V,
  aliquotaEfetiva,
  calcularComissaoEquipe,
  calcularHorasParadas,
  calcularIndicadoresGerenciais,
  calcularParaExibicao,
  calcularPrecoMinimoPacote,
  calcularProdutoRevenda,
  calcularReverso,
  calcularServico,
  calcularTaxaRecebimento,
  calcularUnificado,
  calcularValorItemVariavel,
  comissaoEfetiva,
  computeNegocioDerivado,
  converterParaDias,
  custoMensalInsumoCompartilhado,
  diasDesde,
  distanciaKm,
  equivalenteEmValorCobrado,
  FECHAMENTOS_MINIMOS_FOLGA,
  fmtHoras,
  fmtPct,
  linhasPlanilhaObservatorio,
  margemPorHora,
  mediana,
  montarDRE,
  montarDREMensal,
  N,
  nivelMargemSeguranca,
  normalizarValorBR,
  parceiroValido,
  parcelaParceiro,
  parteContasFixasCoberta,
  pisoDoServico,
  pontoEquilibrioSemanal,
  posicaoNaConcorrencia,
  precoComAgendaDeHoje,
  precoUnitarioItem,
  quedaDeReferencia,
  receitaDoSalao,
  situacaoTetoMei,
  TEMPO_NAO_PRODUTIVO_MAX_PCT,
  TETOS_MEI,
  taxaEfetiva,
  tetoMei,
  textoParteContasFixas,
  totaisRevenda,
  ultimoPrecoPorConcorrente,
  vendaProdutosNoMes,
  vinculoDe,
} from "./calculos.js";
import { gerarDadosExemplo, negocioTesteRapido, SEMANAS_POR_MES } from "./dados/negocio.js";

/* Mesmo cenário do "Carregar exemplo": salão de 2 profissionais no Simples. */
const negocioExemplo = () => ({
  custosFixos: [
    { id: "a", nome: "Aluguel do espaço", valor: "900", semCaixa: false },
    { id: "b", nome: "Água, luz e internet", valor: "280", semCaixa: false },
    { id: "c", nome: "Contador", valor: "180", semCaixa: false },
    { id: "d", nome: "Depreciação", valor: "", semCaixa: true },
  ],
  insumosCompartilhados: [],
  profissionais: [],
  recebimento: {},
  perfil: { segmento: "salao", modeloOperacao: "autonomo", cidade: "Feira de Santana" },
  diasMes: "26",
  horasDia: "8",
  numeroProfissionais: "2",
  proLabore: "2200",
  regime: "simples",
  meiDas: "",
  rbt12: "90000",
  folha12: "22000",
  atividadeSempreAnexoIII: true,
  capitalInvestido: "8000",
  taxaRetorno: "0.8",
});
const servicosExemplo = () => [
  {
    id: "corte",
    nome: "Corte Masculino",
    modo: "descobrir",
    custosVariaveis: [{ id: "1", modo: "direto", valor: "3" }],
    comissaoPct: 30,
    taxaCartaoPct: 3,
    margemPct: 25,
    horasPorAtendimento: 0.5,
    atendimentosMes: 120,
  },
  {
    id: "escova",
    nome: "Escova",
    modo: "descobrir",
    custosVariaveis: [{ id: "2", modo: "direto", valor: "5" }],
    comissaoPct: 30,
    taxaCartaoPct: 3,
    margemPct: 25,
    horasPorAtendimento: 1,
    atendimentosMes: 55,
  },
  {
    id: "coloracao",
    nome: "Coloração",
    modo: "descobrir",
    custosVariaveis: [
      { id: "3", modo: "direto", valor: "35" },
      { id: "4", modo: "direto", valor: "2" },
    ],
    comissaoPct: 30,
    taxaCartaoPct: 3,
    margemPct: 30,
    horasPorAtendimento: 1.5,
    atendimentosMes: 28,
  },
];
const comCalc = (servicos, nd) => servicos.map((s) => ({ ...s, calc: calcularParaExibicao(s, nd) }));

describe("leitura de valores no padrão brasileiro", () => {
  it.each([
    ["2.500", 2500],
    ["2.500,00", 2500],
    ["22.000", 22000],
    ["1.234.567", 1234567],
    ["2500,50", 2500.5],
    ["4.800.000,00", 4800000],
    ["2.5", 2.5],
    ["2.50", 2.5],
    ["R$ 1.234,56", 1234.56],
  ])("'%s' vira %d", (digitado, esperado) => {
    expect(N(normalizarValorBR(digitado))).toBe(esperado);
  });
  it("mostra percentual com vírgula", () => {
    expect(fmtPct(6, 2)).toBe("6,00%");
    expect(fmtPct(27.777)).toBe("27,8%");
  });
});

describe("Simples Nacional (LC 123/2006)", () => {
  it("1ª faixa: a alíquota efetiva é a nominal", () => {
    expect(aliquotaEfetiva(90000, ANEXO_III).aliqEfetiva).toBeCloseTo(0.06, 10);
    expect(aliquotaEfetiva(90000, ANEXO_V).aliqEfetiva).toBeCloseTo(0.155, 10);
  });
  it("2ª faixa do Anexo III: (RBT12 × 11,2% − 9.360) ÷ RBT12", () => {
    expect(aliquotaEfetiva(300000, ANEXO_III).aliqEfetiva).toBeCloseTo(24240 / 300000, 10);
  });
  it("acima de R$ 4,8 milhões sai do Simples", () => {
    expect(aliquotaEfetiva(5000000, ANEXO_III)).toBeNull();
  });
  it("Fator R abaixo de 28% e sem a regra da atividade vai para o Anexo V", () => {
    const nd = computeNegocioDerivado({ ...negocioExemplo(), atividadeSempreAnexoIII: false });
    expect(nd.fatorR).toBeCloseTo(22000 / 90000, 10);
    expect(nd.anexoUsado).toBe("V");
    expect(nd.impostoPct).toBeCloseTo(15.5, 10);
  });
  it("Fator R de 28% ou mais vai para o Anexo III", () => {
    const nd = computeNegocioDerivado({ ...negocioExemplo(), atividadeSempreAnexoIII: false, folha12: "30000" });
    expect(nd.anexoUsado).toBe("III");
  });
});

describe("negócio de exemplo", () => {
  const nd = computeNegocioDerivado(negocioExemplo());
  it("custo fixo, capacidade, custo por hora e imposto", () => {
    expect(nd.custoFixoTotal).toBe(3560);
    expect(nd.horasTotais).toBe(416);
    expect(nd.custoFixoPorHora).toBeCloseTo(3560 / 416, 10);
    expect(nd.impostoPct).toBeCloseTo(6, 10);
    expect(nd.configurado).toBe(true);
  });
  it("preços pelo markup divisor (iguais aos do exemplo)", () => {
    const [corte, escova, coloracao] = servicosExemplo().map((s) => calcularServico(s, nd));
    expect(corte.preco).toBeCloseTo(20.22, 2);
    expect(escova.preco).toBeCloseTo(37.66, 2);
    expect(coloracao.preco).toBeCloseTo(160.76, 2);
    // preço × (1 − 64%) = custo fixo rateado + variáveis
    expect(corte.preco * 0.36).toBeCloseTo(nd.custoFixoPorHora * 0.5 + 3, 10);
  });
  it("Modo A e Modo B batem: cobrando o preço do Modo A, a margem é a meta", () => {
    const corte = servicosExemplo()[0];
    const a = calcularServico(corte, nd);
    const b = calcularReverso({ ...corte, precoCobrado: a.preco, margemMetaPct: 25 }, nd);
    expect(b.margemLiquidaPct).toBeCloseTo(25, 8);
    expect(b.precoIdeal).toBeCloseTo(a.preco, 8);
  });
  it("trava quando os percentuais somam 100% ou mais", () => {
    const r = calcularServico({ ...servicosExemplo()[0], margemPct: 61 }, nd);
    expect(r.status).toBe("trava-percentual");
  });
  it("DRE gerencial do mês", () => {
    const dre = montarDRE(comCalc(servicosExemplo(), nd), nd);
    expect(dre.receitaBruta).toBeCloseTo(8998.96, 1);
    expect(dre.margemContribuicaoTotal).toBeCloseTo(3818.37, 1);
    expect(dre.resultadoOperacional).toBeCloseTo(258.37, 1);
  });
  it("pontos de equilíbrio, margem de segurança e GAO", () => {
    const sc = comCalc(servicosExemplo(), nd);
    const dre = montarDRE(sc, nd);
    const ind = calcularIndicadoresGerenciais(
      sc.filter((s) => s.calc.status === "ok"),
      dre,
      nd,
      negocioExemplo(),
    );
    expect(ind.peContabilRS).toBeCloseTo(8390.05, 1);
    expect(ind.peFinanceiroRS).toBeCloseTo(8390.05, 1); // sem depreciação cadastrada
    expect(ind.peEconomicoRS).toBeCloseTo(8540.89, 1); // + R$ 8.000 × 0,8%
    expect(ind.custoOportunidadeMes).toBeCloseTo(64, 10);
    expect(ind.margemSeguranca).toBeCloseTo(6.8, 1);
    expect(ind.gao).toBeCloseTo(dre.margemContribuicaoTotal / dre.resultadoOperacional, 10);
  });
  it("piso do serviço: preço com margem zero", () => {
    expect(pisoDoServico(servicosExemplo()[0], nd)).toBeCloseTo(11.93, 2);
  });
  it("preço mínimo de pacote usa a menor margem dos serviços escolhidos", () => {
    const sc = comCalc(servicosExemplo(), nd);
    const r = calcularPrecoMinimoPacote([sc[0], sc[2]], nd);
    expect(r.status).toBe("ok");
    expect(r.margemUsadaPct).toBe(25);
  });
  it("DRE de um fechamento antigo, sem aluguel, continua igual", () => {
    const d = montarDREMensal({
      faturamentoBruto: 1000,
      impostoPagoReal: 60,
      custosVariaveisReaisInformados: 300,
      custosFixosSnapshot: 500,
    });
    expect(d.resultadoOperacional).toBe(140);
  });
});

describe("custos variáveis", () => {
  const ctx = { atendimentosMes: 120, diasMesNegocio: 26, insumosCompartilhados: [] };
  it("por duração: R$ 80 que duram 45 dias", () => {
    expect(calcularValorItemVariavel({ modo: "duracao", valorCompra: "80", duracaoValor: "45", duracaoUnidade: "dias" }, ctx)).toBeCloseTo(
      80 / ((45 / 26) * 120),
      10,
    );
  });
  it("por unidade: caixa de 100 toucas a R$ 40, 1 por atendimento", () => {
    expect(
      calcularValorItemVariavel({ modo: "unidade", valorCompra: "40", quantidadeComprada: "100", usoPorAtendimento: "1" }, ctx),
    ).toBeCloseTo(0.4, 10);
  });
});

describe("comissão média da equipe e aluguel de cadeira (Bloco 4)", () => {
  const equipe = [
    { id: "ana", nome: "Ana", ativo: true, vinculo: "comissao", comissaoPct: "40", atendimentosMes: "80" },
    { id: "bia", nome: "Bia", ativo: true, vinculo: "comissao", comissaoPct: "30", atendimentosMes: "60" },
    { id: "maria", nome: "Maria", ativo: true, vinculo: "dono", atendimentosMes: "40" },
    { id: "carla", nome: "Carla", ativo: true, vinculo: "aluguel", aluguelMes: "600" },
  ];
  it("média ponderada pelos atendimentos: (3.200 + 1.800 + 0) ÷ 180", () => {
    const r = calcularComissaoEquipe(equipe);
    expect(r.ponderada).toBe(true);
    expect(r.pct).toBeCloseTo(5000 / 180, 10);
    expect(r.participantes.map((p) => p.nome)).toEqual(["Ana", "Bia", "Maria"]);
  });
  it("sem atendimentos de alguém, vira média simples", () => {
    const r = calcularComissaoEquipe([equipe[0], { ...equipe[1], atendimentosMes: "" }]);
    expect(r.ponderada).toBe(false);
    expect(r.pct).toBeCloseTo(35, 10);
  });
  it("com uma pessoa só, não há média", () => {
    expect(calcularComissaoEquipe([equipe[0]])).toBeNull();
  });
  it("serviço antigo, sem comissaoModo, mantém a comissão própria", () => {
    const nd = computeNegocioDerivado({ ...negocioExemplo(), profissionais: equipe });
    expect(comissaoEfetiva({ comissaoPct: 30 }, nd)).toBe(30);
    expect(comissaoEfetiva({ comissaoPct: 30, comissaoModo: "equipe" }, nd)).toBeCloseTo(27.78, 2);
  });
  it("aluguel recebido reduz o custo fixo a cobrir e entra no DRE como receita", () => {
    const nd = computeNegocioDerivado({ ...negocioExemplo(), profissionais: equipe });
    expect(nd.receitaAluguelCadeiras).toBe(600);
    expect(nd.custoFixoLiquido).toBe(2960);
    expect(nd.custoFixoPorHora).toBeCloseTo(2960 / 416, 10);
    const dre = montarDRE(comCalc(servicosExemplo(), nd), nd);
    expect(dre.aluguelRecebido).toBe(600);
    expect(dre.resultadoOperacional).toBeCloseTo(dre.margemContribuicaoTotal - 3560 + 600, 10);
    expect(dre.resultadoOperacional).toBeCloseTo(458.12, 1);
  });
});

describe("taxa média de recebimento (Bloco 5)", () => {
  const formas = {
    dinheiro: { participacaoPct: "20" },
    pix: { participacaoPct: "40", taxaPct: "0" },
    debito: { participacaoPct: "25", taxaPct: "1.6" },
    credito: { participacaoPct: "15", taxaPct: "3" },
  };
  it("(25 × 1,6 + 15 × 3) ÷ 100 = 0,85%", () => {
    const r = calcularTaxaRecebimento(formas);
    expect(r.completo).toBe(true);
    expect(r.pct).toBeCloseTo(0.85, 10);
  });
  it("só vale como média do negócio quando soma 100%", () => {
    const parcial = { dinheiro: formas.dinheiro, pix: formas.pix };
    expect(calcularTaxaRecebimento(parcial).completo).toBe(false);
    const nd = computeNegocioDerivado({ ...negocioExemplo(), recebimento: parcial });
    expect(nd.taxaRecebimento).toBeNull();
    expect(taxaEfetiva({ taxaCartaoPct: 3, taxaModo: "negocio" }, nd)).toBe(3);
  });
  it("dinheiro nunca tem taxa, mesmo se alguém digitar", () => {
    const r = calcularTaxaRecebimento({ dinheiro: { participacaoPct: "100", taxaPct: "5" } });
    expect(r.pct).toBe(0);
  });
  it("com a média, o preço é o mesmo de digitar a taxa à mão", () => {
    const nd = computeNegocioDerivado({ ...negocioExemplo(), recebimento: formas });
    const corte = servicosExemplo()[0];
    const comMedia = calcularServico({ ...corte, taxaModo: "negocio" }, nd);
    const aMao = calcularServico({ ...corte, taxaCartaoPct: 0.85 }, nd);
    expect(comMedia.preco).toBeCloseTo(aMao.preco, 10);
    expect(comMedia.taxaCartaoPct).toBeCloseTo(0.85, 10);
  });
});

describe("comparação com a concorrência (Bloco 6)", () => {
  it("mediana", () => {
    expect(mediana([30, 18, 25])).toBe(25);
    expect(mediana([1, 2, 3, 4])).toBe(2.5);
  });
  it("conta só o preço mais recente de cada concorrente", () => {
    const c = [
      {
        id: "x",
        precos: [
          { servicoId: "corte", valor: 20, data: "2026-01-10" },
          { servicoId: "corte", valor: 28, data: "2026-09-01" },
          { servicoId: "escova", valor: 40, data: "2026-09-02" },
        ],
      },
    ];
    const r = ultimoPrecoPorConcorrente(c, "corte");
    expect(r).toHaveLength(1);
    expect(r[0].valor).toBe(28);
  });
  it("distância: 1 grau de latitude ≈ 111,2 km", () => {
    expect(distanciaKm({ lat: -12, lng: -38.9 }, { lat: -13, lng: -38.9 })).toBeCloseTo(111.19, 1);
    expect(distanciaKm({ lat: -12.27, lng: -38.97 }, { lat: -12.27, lng: -38.97 })).toBe(0);
  });
});

describe("planilha do Observatório (Bloco 10)", () => {
  const nd = computeNegocioDerivado(negocioExemplo());
  const hoje = new Date("2026-10-11T12:00:00");
  const concorrentes = [
    {
      id: "a",
      cidade: "Feira de Santana",
      nome: "Barbearia A",
      tipo: "Barbearia",
      bairro: "Centro",
      lat: -12.26,
      lng: -38.96,
      precos: [
        { id: "p1", servicoId: "corte", servicoNome: "Corte Masculino", valor: 20, data: "2026-01-10", fonte: "local" },
        { id: "p2", servicoId: "corte", servicoNome: "Corte Masculino", valor: 25, data: "2026-10-01", fonte: "internet" },
      ],
    },
    {
      id: "b",
      cidade: "Feira de Santana",
      nome: "Salão B",
      tipo: "Salão",
      bairro: "",
      lat: null,
      lng: null,
      precos: [
        { id: "p3", servicoId: "corte", servicoNome: "Corte Masculino", valor: 30, data: "2026-03-01", fonte: "contato" },
        { id: "p4", servicoId: null, servicoNome: "Sobrancelha", valor: 35, data: "2026-10-01", fonte: "cliente" },
      ],
    },
    {
      id: "c",
      cidade: "Irará",
      nome: "Barbearia C",
      tipo: "Barbearia",
      bairro: "Centro",
      lat: -12.046,
      lng: -38.766,
      precos: [{ id: "p5", servicoId: "corte", servicoNome: "Corte Masculino", valor: 18, data: "2026-10-05", fonte: "local" }],
    },
  ];
  const meusLocais = { "Feira de Santana": { lat: -12.2667, lng: -38.9667 } };
  const linhas = linhasPlanilhaObservatorio(concorrentes, meusLocais, servicosExemplo(), nd, hoje);

  it("posição na concorrência, com o mesmo texto da tela", () => {
    expect(posicaoNaConcorrencia(20.22, [25, 30]).texto).toBe("abaixo de todos");
    expect(posicaoNaConcorrencia(20.22, [25]).texto).toBe("abaixo do concorrente");
    expect(posicaoNaConcorrencia(25.3, [18, 25, 30]).texto).toBe("na mediana");
    expect(posicaoNaConcorrencia(28, [18, 25, 30]).texto).toBe("acima da mediana");
  });
  it("dias desde a anotação", () => {
    expect(diasDesde("2026-10-01", hoje)).toBe(10);
  });
  it("aba de concorrentes: distância só para quem tem posição e está na cidade do negócio marcado", () => {
    expect(linhas.concorrentes).toHaveLength(4);
    const [, a, b, c] = linhas.concorrentes;
    expect(a[0]).toBe("Feira de Santana");
    expect(a[4]).toBeGreaterThan(0.5);
    expect(a[4]).toBeLessThan(1.5);
    expect(b[4]).toBeNull(); // sem posição no mapa
    expect(c[4]).toBeNull(); // Irará: negócio não marcado lá
  });
  it("aba de preços: todas as anotações, com data no padrão brasileiro e fora da comparação marcado", () => {
    expect(linhas.precos).toHaveLength(6);
    const sobrancelha = linhas.precos.find((l) => l[2] === "Sobrancelha");
    expect(sobrancelha[3]).toBe("Não");
    expect(sobrancelha[5]).toBe("01/10/2026");
    expect(sobrancelha[6]).toBe("Cliente contou");
  });
  it("aba de comparação: por cidade, com o preço mais recente de cada concorrente", () => {
    expect(linhas.comparacao).toHaveLength(3); // cabeçalho + Feira + Irará (só o Corte tem preços)
    const feira = linhas.comparacao.find((l) => l[0] === "Feira de Santana");
    expect(feira[1]).toBe("Corte Masculino");
    expect(feira[2]).toBeCloseTo(20.22, 2);
    expect(feira[3]).toBeCloseTo(11.93, 2);
    expect(feira[4]).toBe(2); // Barbearia A conta uma vez só (R$ 25, a mais recente)
    expect(feira[5]).toBe(25); // menor
    expect(feira[6]).toBe(27.5); // mediana de 25 e 30
    expect(feira[7]).toBe(30); // maior
    // diferença para a mediana, em %, com uma casa: (20,22 − 27,50) ÷ 27,50 ≈ −26,5%
    expect(feira[8]).toBe(-26.5);
    expect(feira[9]).toBe("abaixo de todos");
    expect(feira[10]).toBe(1); // o de R$ 30 é de março: mais de 6 meses
    const irara = linhas.comparacao.find((l) => l[0] === "Irará");
    expect(irara[9]).toBe("acima do concorrente");
  });
});

describe("Lei do Salão-Parceiro (Bloco 11)", () => {
  const parceira = {
    id: "ana",
    nome: "Ana",
    ativo: true,
    vinculo: "parceiro",
    comissaoPct: "40",
    atendimentosMes: "80",
    temCnpj: true,
    contratoHomologado: true,
  };
  const comissionada = { id: "bia", nome: "Bia", ativo: true, vinculo: "comissao", comissaoPct: "30", atendimentosMes: "60" };
  const dona = { id: "maria", nome: "Maria", ativo: true, vinculo: "dono", atendimentosMes: "40" };
  const ndCom = (extra = {}) => computeNegocioDerivado({ ...negocioExemplo(), profissionais: [parceira, comissionada, dona], ...extra });
  const corteParceiro = { ...servicosExemplo()[0], comissaoPct: 40, comissaoEhCotaParte: true };

  it("parceiro só vale com CNPJ e contrato homologado", () => {
    expect(parceiroValido(parceira)).toBe(true);
    expect(parceiroValido({ ...parceira, temCnpj: false })).toBe(false);
    expect(parceiroValido({ ...parceira, contratoHomologado: false })).toBe(false);
    expect(parceiroValido(comissionada)).toBe(false);
  });
  it("imposto e taxa só sobre a parte do salão: 6% × 60% = 3,6%; 3% × 60% = 1,8%", () => {
    const nd = ndCom();
    const r = calcularServico(corteParceiro, nd);
    expect(r.parcelaParceiroPct).toBe(40);
    expect(r.impostoSobrePrecoPct).toBeCloseTo(3.6, 10);
    expect(r.taxaCartaoPct).toBeCloseTo(1.8, 10);
    // (R$ 3,00 + 0,5 h × custo/h) ÷ (1 − 40% − 1,8% − 3,6% − 25%)
    expect(r.preco).toBeCloseTo((3 + 0.5 * nd.custoFixoPorHora) / (1 - 0.704), 8);
    expect(r.preco).toBeCloseTo(24.59, 2);
    expect(r.valorCotaParte).toBeCloseTo(r.preco * 0.4, 10);
  });
  it("sem parceria, a mesma comissão de 40% dá preço maior", () => {
    const nd = ndCom();
    const r = calcularServico({ ...corteParceiro, comissaoEhCotaParte: false }, nd);
    expect(r.parcelaParceiroPct).toBe(0);
    expect(r.preco).toBeCloseTo((3 + 0.5 * nd.custoFixoPorHora) / (1 - 0.74), 8);
  });
  it("salão MEI não pode ser salão-parceiro: a cota vira comissão comum", () => {
    const nd = ndCom({ regime: "mei", meiDas: "80" });
    expect(nd.temParceriaValida).toBe(false);
    expect(parcelaParceiro(corteParceiro, nd)).toBe(0);
  });
  it("média da equipe: só a parte dos parceiros válidos sai da receita (40% × 80 ÷ 180)", () => {
    const nd = ndCom();
    expect(nd.comissaoEquipe.pct).toBeCloseTo(5000 / 180, 10);
    expect(nd.comissaoEquipe.parcelaParceiroPct).toBeCloseTo(3200 / 180, 10);
    expect(parcelaParceiro({ comissaoModo: "equipe" }, nd)).toBeCloseTo(17.78, 2);
    const semCnpj = computeNegocioDerivado({ ...negocioExemplo(), profissionais: [{ ...parceira, temCnpj: false }, comissionada, dona] });
    expect(semCnpj.comissaoEquipe.parcelaParceiroPct).toBe(0);
  });
  it("Modo A e Modo B batem também com parceiro", () => {
    const nd = ndCom();
    const a = calcularServico(corteParceiro, nd);
    const b = calcularReverso({ ...corteParceiro, precoCobrado: a.preco, margemMetaPct: 25 }, nd);
    expect(b.margemLiquidaPct).toBeCloseTo(25, 8);
  });
  it("DRE: valor cobrado − cota-parte = receita do salão, e a cota sai dos custos variáveis", () => {
    const nd = ndCom();
    const sc = [{ ...corteParceiro, calc: calcularServico(corteParceiro, nd) }];
    const dre = montarDRE(sc, nd);
    const P = sc[0].calc.preco;
    expect(dre.valorCobrado).toBeCloseTo(P * 120, 8);
    expect(dre.cotaParteParceiros).toBeCloseTo(P * 0.4 * 120, 8);
    expect(dre.receitaBruta).toBeCloseTo(P * 0.6 * 120, 8);
    expect(dre.impostos).toBeCloseTo(P * 0.6 * 0.06 * 120, 8); // 6% sobre a parte do salão
    // margem de contribuição = mesma conta por unidade do motor
    expect(dre.margemContribuicaoTotal).toBeCloseTo(sc[0].calc.margemContribuicaoUnitaria * 120, 8);
  });
  // Bloco 16 (opção C): a régua é a receita do salão; o valor cobrado é a tradução.
  it("equivalente em valor cobrado: R$ 12.000 × 20.000 ÷ (20.000 − 4.000) = R$ 15.000", () => {
    expect(equivalenteEmValorCobrado(12000, { valorCobrado: 20000, cotaParteParceiros: 4000 })).toBe(15000);
    expect(equivalenteEmValorCobrado(12000, { valorCobrado: 20000, cotaParteParceiros: 0 })).toBeNull();
    expect(equivalenteEmValorCobrado(12000, { valorCobrado: 4000, cotaParteParceiros: 4000 })).toBeNull();
    expect(equivalenteEmValorCobrado(Number.POSITIVE_INFINITY, { valorCobrado: 20000, cotaParteParceiros: 4000 })).toBeNull();
    expect(equivalenteEmValorCobrado(12000)).toBeNull();
  });
  it("margem de segurança é a mesma nas duas réguas", () => {
    const nd = ndCom();
    const sc = [{ ...corteParceiro, calc: calcularServico(corteParceiro, nd) }];
    const dre = montarDRE(sc, nd);
    const ind = calcularIndicadoresGerenciais(sc, dre, nd, negocioExemplo());
    const peCobrado = equivalenteEmValorCobrado(ind.peContabilRS, dre);
    expect(peCobrado).toBeGreaterThan(ind.peContabilRS);
    expect(((dre.valorCobrado - peCobrado) / dre.valorCobrado) * 100).toBeCloseTo(ind.margemSeguranca, 8);
  });
  it("receita do salão no fechamento: faturamento − cota-parte; fechamento antigo fica igual", () => {
    expect(receitaDoSalao({ faturamentoBruto: 20000, cotaParteSnapshot: 4000 })).toBe(16000);
    expect(receitaDoSalao({ faturamentoBruto: 9000 })).toBe(9000);
    expect(receitaDoSalao(null)).toBe(0);
  });
  it("sem parceiros, o DRE não muda (valor cobrado = receita bruta)", () => {
    const nd = computeNegocioDerivado(negocioExemplo());
    const dre = montarDRE(comCalc(servicosExemplo(), nd), nd);
    expect(dre.cotaParteParceiros).toBe(0);
    expect(dre.valorCobrado).toBeCloseTo(dre.receitaBruta, 10);
  });
  it("fechamento antigo, sem cota-parte, continua igual", () => {
    const d = montarDREMensal({
      faturamentoBruto: 1000,
      impostoPagoReal: 60,
      custosVariaveisReaisInformados: 300,
      custosFixosSnapshot: 500,
    });
    expect(d.cotaParteParceiros).toBe(0);
    expect(d.receitaBruta).toBe(1000);
  });
  it("fechamento com cota-parte: receita do salão = faturamento − cota", () => {
    const d = montarDREMensal({
      faturamentoBruto: 1000,
      cotaParteSnapshot: 400,
      impostoPagoReal: 36,
      custosVariaveisReaisInformados: 50,
      custosFixosSnapshot: 300,
    });
    expect(d.receitaBruta).toBe(600);
    expect(d.resultadoOperacional).toBe(600 - 36 - 50 - 300);
  });
});

/* Bloco 15: casos-limite. Garantem que dado faltando ou zerado nunca vira    */
/* divisão por zero, número inventado ou tela quebrada, e cobrem os caminhos   */
/* que o exemplo não usa (insumo compartilhado, "já tenho preço", pacote).     */
describe("casos-limite (Bloco 15)", () => {
  const nd = computeNegocioDerivado(negocioExemplo());
  const [corte] = servicosExemplo();
  const jaTenho = { ...corte, modo: "ja-tenho", precoCobrado: 30, margemPct: 25 };

  it("valores inválidos viram zero", () => {
    expect(fmtPct(Number.NaN)).toBe("0,0%");
    expect(fmtPct(Number.POSITIVE_INFINITY, 2)).toBe("0,00%");
    expect(N(normalizarValorBR(null))).toBe(0);
    expect(N(normalizarValorBR(undefined))).toBe(0);
    expect(N(normalizarValorBR("abc"))).toBe(0);
  });

  it("Simples sem faturamento: primeira faixa, sem parcela a deduzir", () => {
    expect(aliquotaEfetiva(0, ANEXO_III)).toEqual({ faixaIdx: 0, aliqNominal: ANEXO_III[0].aliq, pd: 0, aliqEfetiva: ANEXO_III[0].aliq });
  });

  it("profissional sem tipo conta como comissionado", () => {
    expect(vinculoDe(undefined)).toBe("comissao");
    expect(vinculoDe({})).toBe("comissao");
  });

  it("comissão média só existe com 2 pessoas ativas e ao menos um comissionado", () => {
    expect(calcularComissaoEquipe(null)).toBeNull();
    expect(
      calcularComissaoEquipe([
        { nome: "", comissaoPct: 30 },
        { nome: "Ana", comissaoPct: 30 },
      ]),
    ).toBeNull();
    expect(
      calcularComissaoEquipe([
        { nome: "A", vinculo: "dono" },
        { nome: "B", vinculo: "dono" },
      ]),
    ).toBeNull();
    // Inativo fica de fora; sem atendimentos, média simples: (30 + 20) ÷ 2 = 25
    const r = calcularComissaoEquipe([
      { nome: "A", comissaoPct: 40, ativo: false },
      { nome: "B", comissaoPct: 30 },
      { nome: "C", comissaoPct: 20 },
    ]);
    expect(r.pct).toBe(25);
    expect(r.ponderada).toBe(false);
  });

  it("duração em semanas e meses vira dias", () => {
    expect(converterParaDias(2, "semanas")).toBe(14);
    expect(converterParaDias(1, "meses")).toBe(30);
    expect(converterParaDias(5, "dias")).toBe(5);
    expect(converterParaDias("", "dias")).toBe(0);
    expect(precoUnitarioItem({ valorCompra: 40, quantidadeComprada: 0 })).toBe(0);
  });

  it("insumo compartilhado por unidade: R$ 40 ÷ 100 × 2 por atendimento = R$ 0,80", () => {
    const insumos = [{ id: "t", modo: "unidade", valorCompra: 40, quantidadeComprada: 100 }];
    const item = { modo: "compartilhado", insumoId: "t", usoPorAtendimento: 2 };
    expect(calcularValorItemVariavel(item, { atendimentosMes: 40, diasMesNegocio: 26, insumosCompartilhados: insumos })).toBeCloseTo(
      0.8,
      10,
    );
  });

  it("insumo compartilhado por duração: R$ 80 em 45 dias, 26 dias/mês, 50% para 40 atendimentos", () => {
    const insumo = { id: "g", modo: "duracao", valorCompra: 80, duracaoValor: 45, duracaoUnidade: "dias" };
    // 80 × 26 ÷ 45 = 46,22 por mês; metade = 23,11; ÷ 40 atendimentos = 0,5778
    expect(custoMensalInsumoCompartilhado(insumo, 26)).toBeCloseTo(46.2222, 4);
    const item = { modo: "compartilhado", insumoId: "g", percentualAlocado: 50 };
    const ctx = { atendimentosMes: 40, diasMesNegocio: 26, insumosCompartilhados: [insumo] };
    expect(calcularValorItemVariavel(item, ctx)).toBeCloseTo(0.5778, 4);
    expect(calcularValorItemVariavel(item, { ...ctx, atendimentosMes: 0 })).toBe(0);
    expect(custoMensalInsumoCompartilhado(insumo, 0)).toBe(0);
    expect(calcularValorItemVariavel({ ...item, insumoId: "nao-existe" }, ctx)).toBe(0);
  });

  it("custo por duração sem atendimentos não divide por zero; custo direto é o valor digitado", () => {
    const ctx = { atendimentosMes: 0, diasMesNegocio: 26, insumosCompartilhados: [] };
    expect(calcularValorItemVariavel({ modo: "duracao", valorCompra: 80, duracaoValor: 45, duracaoUnidade: "dias" }, ctx)).toBe(0);
    expect(calcularValorItemVariavel({ modo: "direto", valor: "3" }, ctx)).toBe(3);
  });

  it("os motores dizem o que falta em vez de inventar um preço", () => {
    expect(calcularServico(corte, null).status).toBe("sem-negocio");
    expect(calcularServico({ ...corte, atendimentosMes: 0 }, nd).status).toBe("sem-volume");
    expect(calcularServico({ ...corte, custosVariaveis: [], horasPorAtendimento: 0 }, nd).status).toBe("sem-custo");
    expect(calcularReverso({ ...corte, precoCobrado: 30 }, null).status).toBe("sem-negocio");
    expect(calcularReverso({ ...corte, precoCobrado: 0, margemMetaPct: 25 }, nd).status).toBe("sem-preco");
    expect(calcularReverso({ ...corte, horasPorAtendimento: 0, precoCobrado: 30, margemMetaPct: 25 }, nd).lucroPorHora).toBeNull();
  });

  it("diagnóstico do preço cobrado: saudável, apertado ou prejuízo", () => {
    const precoA = calcularServico(corte, nd).preco; // margem de 25%
    expect(calcularReverso({ ...corte, precoCobrado: precoA, margemMetaPct: 20 }, nd).diagnostico).toBe("saudavel");
    expect(calcularReverso({ ...corte, precoCobrado: precoA, margemMetaPct: 40 }, nd).diagnostico).toBe("apertado");
    expect(calcularReverso({ ...corte, precoCobrado: 5, margemMetaPct: 25 }, nd).diagnostico).toBe("prejuizo");
    // Percentuais somando 100% ou mais: não existe preço mínimo nem ideal.
    const r = calcularReverso({ ...corte, comissaoPct: 99, precoCobrado: 30, margemMetaPct: 25 }, nd);
    expect(r.precoMinimo).toBeNull();
    expect(r.precoIdeal).toBeNull();
  });

  it("serviço com preço já definido usa o Modo B em todas as telas", () => {
    const r = calcularReverso({ ...jaTenho, margemMetaPct: 25 }, nd);
    expect(calcularParaExibicao(jaTenho, nd)).toEqual(r);
    expect(calcularUnificado(jaTenho, nd)).toEqual({
      status: "ok",
      preco: 30,
      margemPct: r.margemLiquidaPct,
      diagnostico: r.diagnostico,
      lucroUnitario: r.lucroLiquido,
    });
    expect(calcularUnificado({ ...jaTenho, precoCobrado: 0 }, nd)).toEqual({ status: "sem-preco" });
    expect(calcularUnificado({ ...corte, atendimentosMes: 0 }, nd)).toEqual({ status: "sem-volume" });
    const a = calcularUnificado(corte, nd);
    expect(a.margemPct).toBe(25);
    expect(a.diagnostico).toBe("saudavel");
    expect(pisoDoServico(jaTenho, nd)).toBe(calcularReverso({ ...jaTenho, margemMetaPct: 0 }, nd).precoMinimo);
    expect(pisoDoServico({ ...jaTenho, precoCobrado: 0 }, nd)).toBeNull();
    expect(pisoDoServico({ ...corte, atendimentosMes: 0 }, nd)).toBeNull();
  });

  it("negócio sem movimento: indicadores sem divisão por zero", () => {
    const dre = montarDRE([], nd);
    const ind = calcularIndicadoresGerenciais([], dre, nd, negocioExemplo());
    expect(ind.pontoEquilibrioMix).toBe(Number.POSITIVE_INFINITY);
    expect(ind.peContabilRS).toBe(Number.POSITIVE_INFINITY);
    expect(ind.peFinanceiroRS).toBe(Number.POSITIVE_INFINITY);
    expect(ind.peEconomicoRS).toBe(Number.POSITIVE_INFINITY);
    expect(ind.margemSeguranca).toBeNull();
    expect(ind.gao).toBeNull();
  });

  it("pacote: sem dados, percentuais demais e serviço com preço já definido", () => {
    const itemCorte = { ...corte, calc: calcularServico(corte, nd) };
    expect(calcularPrecoMinimoPacote([], nd).status).toBe("sem-dado");
    expect(calcularPrecoMinimoPacote([itemCorte], null).status).toBe("sem-dado");
    expect(calcularPrecoMinimoPacote([{ ...itemCorte, calc: { ...itemCorte.calc, preco: 0 } }], nd).status).toBe("sem-dado");
    expect(calcularPrecoMinimoPacote([{ ...itemCorte, margemPct: 95 }], nd).status).toBe("trava-percentual");
    const itemJaTenho = { ...jaTenho, calc: calcularReverso({ ...jaTenho, margemMetaPct: 25 }, nd) };
    const r = calcularPrecoMinimoPacote([itemCorte, itemJaTenho], nd);
    expect(r.status).toBe("ok");
    expect(r.margemUsadaPct).toBeCloseTo(Math.min(25, itemJaTenho.calc.margemLiquidaPct), 10);
  });

  it("posição na concorrência: todos os casos", () => {
    expect(posicaoNaConcorrencia(30, [25]).texto).toBe("acima do concorrente");
    expect(posicaoNaConcorrencia(20, [25]).texto).toBe("abaixo do concorrente");
    expect(posicaoNaConcorrencia(30, [20, 25]).texto).toBe("acima de todos");
    expect(posicaoNaConcorrencia(22, [20, 25, 30]).texto).toBe("abaixo da mediana");
    expect(posicaoNaConcorrencia(28, [20, 25, 30]).texto).toBe("acima da mediana");
    expect(posicaoNaConcorrencia(10, [0]).texto).toBe("na mediana");
  });

  it("preço mais recente ignora valor zerado e concorrente sem preço", () => {
    const lista = [
      {
        id: "a",
        precos: [
          { servicoId: "s", valor: 0, data: "2026-10-10" },
          { servicoId: "s", valor: 25, data: "2026-09-01" },
        ],
      },
      { id: "b" },
    ];
    const r = ultimoPrecoPorConcorrente(lista, "s");
    expect(r.map((o) => [o.concorrente.id, o.valor, o.data])).toEqual([["a", 25, "2026-09-01"]]);
  });

  it("planilha do Observatório com dados faltando", () => {
    const vazia = linhasPlanilhaObservatorio(null, null, null, null);
    expect([vazia.concorrentes.length, vazia.precos.length, vazia.comparacao.length]).toEqual([1, 1, 1]);
    const c = {
      cidade: "Irará",
      nome: "X",
      tipo: "Salão",
      precos: [{ servicoNome: "Corte", valor: 20, data: "2026-10-01", fonte: "??", servicoId: null }],
    };
    const r = linhasPlanilhaObservatorio([c], null, [corte], null, new Date("2026-10-16T12:00:00"));
    expect(r.concorrentes[1]).toEqual(["Irará", "X", "Salão", "", null, 1, null, null]);
    expect(r.precos[1]).toEqual(["Irará", "X", "Corte", "Não", 20, "01/10/2026", "Outro", 15]);
    expect(r.comparacao.length).toBe(1); // sem negócio configurado, não há comparação
  });
});

/* Bloco 19: cada fórmula conferida pela própria definição. Estes testes fecham  */
/* os buracos que o teste de mutação (Stryker) achou: trocar um "+" por "−", um   */
/* ">" por ">=" ou apagar uma condição nas contas agora derruba algum teste.      */
describe("fórmulas conferidas uma a uma (Bloco 19)", () => {
  const nd = computeNegocioDerivado(negocioExemplo());
  const [corte, escova] = servicosExemplo();

  it("Simples: limites das faixas e do regime (LC 123/2006)", () => {
    // R$ 180.000 ainda é a 1ª faixa; logo acima, a 2ª faixa dá praticamente os mesmos 6%.
    expect(aliquotaEfetiva(180000, ANEXO_III).faixaIdx).toBe(0);
    expect(aliquotaEfetiva(180000.01, ANEXO_III).faixaIdx).toBe(1);
    expect(aliquotaEfetiva(180000.01, ANEXO_III).aliqEfetiva).toBeCloseTo(0.06, 6);
    // R$ 4,8 milhões ainda é Simples: (4.800.000 × 33% − 648.000) ÷ 4.800.000 = 19,5%
    expect(aliquotaEfetiva(4800000, ANEXO_III).aliqEfetiva).toBeCloseTo(0.195, 10);
    expect(aliquotaEfetiva(4800000.01, ANEXO_III)).toBeNull();
  });

  it("Fator R de exatamente 28% já vai para o Anexo III", () => {
    const base = { ...negocioExemplo(), atividadeSempreAnexoIII: false, rbt12: "100000" };
    expect(computeNegocioDerivado({ ...base, folha12: "28000" }).anexoUsado).toBe("III");
    expect(computeNegocioDerivado({ ...base, folha12: "27999" }).anexoUsado).toBe("V");
  });

  it("MEI: o DAS entra no custo fixo, não há imposto sobre o preço e não há salão-parceiro", () => {
    const n = computeNegocioDerivado({ ...negocioExemplo(), regime: "mei", meiDas: "75.90" });
    expect(n.meiDas).toBeCloseTo(75.9, 10);
    expect(n.custoFixoTotal).toBeCloseTo(n.custosFixosSoma + 2200 + 75.9, 10);
    expect(n.impostoPct).toBe(0);
    expect(n.parceriaPermitida).toBe(false);
    // No Simples, o DAS-MEI digitado é ignorado.
    expect(computeNegocioDerivado({ ...negocioExemplo(), meiDas: "75.90" }).meiDas).toBe(0);
  });

  it("depreciação: entra no custo fixo e é o que separa o ponto de equilíbrio financeiro do contábil", () => {
    const comDepreciacao = negocioExemplo();
    comDepreciacao.custosFixos = comDepreciacao.custosFixos.map((c) => (c.id === "d" ? { ...c, valor: "150" } : c));
    const n = computeNegocioDerivado(comDepreciacao);
    expect(n.custoFixoNaoCaixa).toBe(150);
    expect(n.custoFixoTotal).toBe(900 + 280 + 180 + 150 + 2200);
    const sc = comCalc(servicosExemplo(), n);
    const dre = montarDRE(sc, n);
    const ind = calcularIndicadoresGerenciais(
      sc.filter((x) => x.calc.status === "ok"),
      dre,
      n,
      negocioExemplo(),
    );
    expect(ind.peContabilRS).toBeCloseTo(dre.custosFixosLiquidos / dre.rcm, 8);
    expect(ind.peFinanceiroRS).toBeCloseTo((dre.custosFixosLiquidos - 150) / dre.rcm, 8);
    expect(ind.peContabilRS - ind.peFinanceiroRS).toBeCloseTo(150 / dre.rcm, 8);
  });

  it("aluguel de cadeira: só de quem está ativo e aluga, e abate o custo fixo a cobrir", () => {
    const n = computeNegocioDerivado({
      ...negocioExemplo(),
      profissionais: [
        { id: "a", nome: "A", vinculo: "aluguel", aluguelMes: "600" },
        { id: "b", nome: "B", vinculo: "aluguel", aluguelMes: "500", ativo: false },
        { id: "c", nome: "C", vinculo: "comissao", comissaoPct: "30", aluguelMes: "999" },
      ],
    });
    expect(n.receitaAluguelCadeiras).toBe(600);
    expect(n.custoFixoLiquido).toBe(n.custoFixoTotal - 600);
    expect(n.custoFixoPorHora).toBeCloseTo(n.custoFixoLiquido / n.horasTotais, 10);
    const dre = montarDRE(comCalc(servicosExemplo(), n), n);
    expect(dre.custosFixosLiquidos).toBe(n.custoFixoTotal - 600);
  });

  it("capacidade: sem número de profissionais conta 1; sem custo fixo ou sem horas, o negócio não está configurado", () => {
    expect(computeNegocioDerivado({ ...negocioExemplo(), numeroProfissionais: "0" }).numeroProfissionais).toBe(1);
    expect(computeNegocioDerivado({ ...negocioExemplo(), numeroProfissionais: "" }).horasTotais).toBe(26 * 8);
    expect(computeNegocioDerivado({ ...negocioExemplo(), diasMes: "0" }).configurado).toBe(false);
    expect(computeNegocioDerivado({ ...negocioExemplo(), custosFixos: [], proLabore: "0" }).configurado).toBe(false);
    expect(computeNegocioDerivado({ ...negocioExemplo(), custosFixos: [] }).configurado).toBe(false);
    expect(computeNegocioDerivado({ ...negocioExemplo(), horasDia: "0" }).custoFixoPorHora).toBe(0);
    const semNada = computeNegocioDerivado({ ...negocioExemplo(), perfil: undefined, insumosCompartilhados: undefined });
    expect(semNada.perfil).toBeNull();
    expect(semNada.insumosCompartilhados).toEqual([]);
  });

  it("ponto de equilíbrio semanal: mensal ÷ (365,25 ÷ 12 ÷ 7) semanas", () => {
    expect(pontoEquilibrioSemanal(100)).toBeCloseTo(100 / (365.25 / 12 / 7), 10);
    expect(pontoEquilibrioSemanal(Number.POSITIVE_INFINITY)).toBe(Number.POSITIVE_INFINITY);
  });

  it("Modo A: margem em R$, lucro do mês e ponto de equilíbrio do serviço", () => {
    const r = calcularServico(corte, nd);
    expect(r.valorMargem).toBeCloseTo(r.preco * 0.25, 10);
    expect(r.lucroProjetadoMes).toBeCloseTo(r.valorMargem * 120, 8);
    expect(r.pontoEquilibrioServico).toBeCloseTo(nd.custoFixoLiquido / r.margemContribuicaoUnitaria, 8);
    // Só custo fixo (sem material) ainda gera preço; só sem material E sem tempo é "sem-custo".
    expect(calcularServico({ ...corte, custosVariaveis: [] }, nd).status).toBe("ok");
    expect(calcularServico({ ...corte, horasPorAtendimento: 0 }, nd).status).toBe("ok");
  });

  it("Modo B: cada número do preço já cobrado, pela definição", () => {
    const preco = 30;
    const r = calcularReverso({ ...corte, precoCobrado: preco, margemMetaPct: 25 }, nd);
    const horas = 0.5;
    const custoFixo = nd.custoFixoPorHora * horas;
    const comissao = preco * 0.3;
    const taxa = preco * 0.03;
    const imposto = preco * (nd.impostoPct / 100);
    const custoTotal = custoFixo + 3 + comissao + taxa + imposto;
    const lucro = preco - custoTotal;
    expect(r.lucroLiquido).toBeCloseTo(lucro, 10);
    expect(r.lucroBruto).toBeCloseTo(preco - 3, 10);
    expect(r.markup).toBeCloseTo(preco / custoTotal, 10);
    expect(r.lucroPorHora).toBeCloseTo(lucro / horas, 10);
    const mcu = preco - 3 - comissao - taxa - imposto;
    expect(r.margemContribuicaoUnitaria).toBeCloseTo(mcu, 10);
    expect(r.pontoEquilibrioServico).toBeCloseTo(nd.custoFixoLiquido / mcu, 8);
    const somaSemMargem = 30 + 3 + nd.impostoPct;
    expect(r.precoMinimo).toBeCloseTo((custoFixo + 3) / (1 - somaSemMargem / 100), 10);
    expect(r.precoIdeal).toBeCloseTo((custoFixo + 3) / (1 - (somaSemMargem + 25) / 100), 10);
    expect(r.lucroProjetadoMes).toBeCloseTo(lucro * 120, 8);
    // Margem de contribuição negativa: ponto de equilíbrio impossível.
    expect(calcularReverso({ ...corte, precoCobrado: 2, margemMetaPct: 25 }, nd).pontoEquilibrioServico).toBe(Number.POSITIVE_INFINITY);
  });

  it("Modo B com parceira: a cota-parte é parte do preço", () => {
    const n = computeNegocioDerivado({
      ...negocioExemplo(),
      profissionais: [
        {
          id: "ana",
          nome: "Ana",
          vinculo: "parceiro",
          comissaoPct: "40",
          atendimentosMes: "80",
          temCnpj: true,
          contratoHomologado: true,
        },
        { id: "bia", nome: "Bia", vinculo: "comissao", comissaoPct: "30", atendimentosMes: "60" },
      ],
    });
    const r = calcularReverso({ ...corte, comissaoPct: 40, comissaoEhCotaParte: true, precoCobrado: 30, margemMetaPct: 25 }, n);
    expect(r.valorCotaParte).toBeCloseTo(30 * 0.4, 10);
  });

  it("DRE: serviço inválido fica de fora e é contado", () => {
    const sc = comCalc([...servicosExemplo(), { ...corte, id: "x", atendimentosMes: 0 }], nd);
    const dre = montarDRE(sc, nd);
    const soValidos = montarDRE(comCalc(servicosExemplo(), nd), nd);
    expect(dre.qtdInvalidos).toBe(1);
    expect(dre.receitaBruta).toBeCloseTo(soValidos.receitaBruta, 8);
  });

  it("indicadores: margem ponderada pelo mix e ponto de equilíbrio em atendimentos", () => {
    const sc = comCalc(servicosExemplo(), nd).filter((x) => x.calc.status === "ok");
    const dre = montarDRE(sc, nd);
    const ind = calcularIndicadoresGerenciais(sc, dre, nd, negocioExemplo());
    const total = 120 + 55 + 28;
    const mcp = sc.reduce((s, x) => s + (N(x.atendimentosMes) / total) * x.calc.margemContribuicaoUnitaria, 0);
    expect(ind.somaAtendimentosMix).toBe(total);
    expect(ind.margemContribuicaoPonderada).toBeCloseTo(mcp, 10);
    expect(ind.pontoEquilibrioMix).toBeCloseTo(nd.custoFixoLiquido / mcp, 8);
    expect(ind.peEconomicoRS).toBeCloseTo((dre.custosFixosLiquidos + 8000 * 0.008) / dre.rcm, 8);
    expect(ind.gao).toBeCloseTo(dre.margemContribuicaoTotal / dre.resultadoOperacional, 10);
    // Resultado exatamente zero: alavancagem indefinida.
    expect(calcularIndicadoresGerenciais(sc, { ...dre, resultadoOperacional: 0 }, nd, negocioExemplo()).gao).toBeNull();
  });

  it("pacote: preço mínimo = custos somados ÷ (1 − comissão − taxa − imposto − menor margem)", () => {
    const itens = [
      { ...corte, calc: calcularServico(corte, nd) },
      { ...escova, calc: calcularServico(escova, nd) },
    ];
    const r = calcularPrecoMinimoPacote(itens, nd);
    const custoBase = itens.reduce((s, it) => s + it.calc.totalVariaveis + it.calc.custoFixoRateado, 0);
    const soma = 30 + 3 + nd.impostoPct + 25; // mesmas comissão e taxa; menor margem 25%
    expect(r.precoMinimoRecomendado).toBeCloseTo(custoBase / (1 - soma / 100), 10);
    expect(r.margemUsadaPct).toBe(25);
    // Com margens diferentes, vale a menor, de quem a tem.
    const r2 = calcularPrecoMinimoPacote([itens[0], { ...itens[1], margemPct: 10 }], nd);
    expect(r2.margemUsadaPct).toBe(10);
    expect(r2.servicoMargemMenor).toBe("Escova");
    // Comissões diferentes: média ponderada pelo preço de cada serviço.
    const r3 = calcularPrecoMinimoPacote([itens[0], { ...itens[1], comissaoPct: 50 }], nd);
    const pesoA = itens[0].calc.preco;
    const pesoB = itens[1].calc.preco;
    const comissaoMedia = (30 * pesoA + 50 * pesoB) / (pesoA + pesoB);
    expect(r3.precoMinimoRecomendado).toBeCloseTo(custoBase / (1 - (comissaoMedia + 3 + nd.impostoPct + 25) / 100), 10);
    // Soma de exatamente 100% já trava.
    expect(calcularPrecoMinimoPacote([{ ...itens[0], margemPct: 100 - 30 - 3 - nd.impostoPct }], nd).status).toBe("trava-percentual");
  });

  it("pacote com parceira: taxa e imposto só sobre a parte do salão", () => {
    const n = computeNegocioDerivado({
      ...negocioExemplo(),
      profissionais: [
        { id: "ana", nome: "Ana", vinculo: "parceiro", comissaoPct: "40", temCnpj: true, contratoHomologado: true },
        { id: "bia", nome: "Bia", vinculo: "comissao", comissaoPct: "30" },
      ],
    });
    const s = { ...corte, comissaoPct: 40, comissaoEhCotaParte: true };
    const it = { ...s, calc: calcularServico(s, n) };
    const r = calcularPrecoMinimoPacote([it], n);
    const custoBase = it.calc.totalVariaveis + it.calc.custoFixoRateado;
    const soma = 40 + 3 * 0.6 + n.impostoPct * 0.6 + 25;
    expect(r.precoMinimoRecomendado).toBeCloseTo(custoBase / (1 - soma / 100), 10);
  });

  it("comissão média: nome com espaços conta, comissão vazia não, dono entra com 0%", () => {
    const r = calcularComissaoEquipe([
      { nome: " Ana ", comissaoPct: "40", atendimentosMes: "10" },
      { nome: "Bia", comissaoPct: "  ", atendimentosMes: "10" },
      { nome: "Cris", vinculo: "dono", atendimentosMes: "10" },
    ]);
    expect(r.participantes.map((p) => p.nome)).toEqual(["Ana", "Cris"]);
    expect(r.pct).toBe(20); // (40 × 10 + 0 × 10) ÷ 20
    // Parceiro conta como comissionado na média.
    const p = calcularComissaoEquipe([
      { nome: "Ana", vinculo: "parceiro", comissaoPct: "40", temCnpj: true, contratoHomologado: true },
      { nome: "Cris", vinculo: "dono" },
    ]);
    expect(p.pct).toBe(20);
    expect(p.parcelaParceiroPct).toBe(20);
  });

  it("taxa média: forma com 0% de participação fica de fora; 99,5% já conta como completo", () => {
    const r = calcularTaxaRecebimento({
      pix: { participacaoPct: "60", taxaPct: "1" },
      credito: { participacaoPct: "39.5", taxaPct: "3" },
      debito: { participacaoPct: "0", taxaPct: "2" },
    });
    expect(r.itens.map((i) => i.id)).toEqual(["pix", "credito"]);
    expect(r.completo).toBe(true);
    expect(r.pct).toBeCloseTo((60 * 1 + 39.5 * 3) / 99.5, 10);
    expect(calcularTaxaRecebimento({ pix: { participacaoPct: "99.4", taxaPct: "1" } }).completo).toBe(false);
    expect(calcularTaxaRecebimento({})).toBeNull();
  });

  it("leitura de valores: só 3 dígitos depois do ponto é milhar", () => {
    expect(N(normalizarValorBR("2.5000"))).toBe(2.5);
    expect(N(normalizarValorBR("12.345"))).toBe(12345);
    expect(normalizarValorBR("2500,")).toBe("2500.");
    expect(normalizarValorBR(" 7 ")).toBe("7");
  });

  it("posição na concorrência: chaves e limites de cada faixa", () => {
    const chave = (seu, valores) => posicaoNaConcorrencia(seu, valores).chave;
    expect(chave(25.5, [20, 25, 30])).toBe("mediana"); // 2% acima: ainda conta como na mediana
    expect(chave(25.625, [20, 25, 30])).toBe("acima"); // exatamente 2,5% acima já não conta
    expect(chave(24.375, [20, 25, 30])).toBe("abaixo"); // exatamente 2,5% abaixo
    expect(chave(20, [20, 25, 30])).toBe("abaixo"); // igual ao menor não é "abaixo de todos"
    expect(chave(30, [20, 25, 30])).toBe("acima"); // igual ao maior não é "acima de todos"
    expect(chave(19, [20, 25, 30])).toBe("abaixo-todos");
    expect(chave(31, [20, 25, 30])).toBe("acima-todos");
    const p = posicaoNaConcorrencia(22, [20, 25, 30]);
    expect([p.min, p.med, p.max]).toEqual([20, 25, 30]);
    expect(p.difPct).toBeCloseTo(-12, 10);
  });

  it("planilha do Observatório: cabeçalhos, ordem e preços fora da comparação", () => {
    const hoje = new Date("2026-10-16T12:00:00");
    const concorrentes = [
      {
        id: "z",
        cidade: "Irará",
        nome: "Z",
        tipo: "Salão",
        lat: -12.05,
        lng: -38.77,
        precos: [{ servicoId: "corte", servicoNome: "Corte", valor: 25.555, data: "2026-04-01", fonte: "internet" }],
      },
      {
        id: "a",
        cidade: "Feira de Santana",
        nome: "A",
        tipo: "Barbearia",
        lat: null,
        lng: null,
        precos: [{ servicoId: "corte", servicoNome: "Corte", valor: 30, data: "2026-10-01", fonte: "contato" }],
      },
    ];
    const meus = { "Feira de Santana": { lat: -12.26, lng: -38.96 } };
    const r = linhasPlanilhaObservatorio(concorrentes, meus, [escova, corte], nd, hoje);
    expect(r.concorrentes[0]).toEqual([
      "Cidade",
      "Concorrente",
      "Tipo",
      "Bairro",
      "Distância do meu negócio (km)",
      "Preços anotados",
      "Latitude",
      "Longitude",
    ]);
    expect(r.precos[0]).toEqual([
      "Cidade",
      "Concorrente",
      "Serviço",
      "Entra na comparação",
      "Preço (R$)",
      "Data",
      "Onde viu",
      "Dias desde a anotação",
    ]);
    expect(r.comparacao[0]).toEqual([
      "Cidade",
      "Serviço",
      "Meu preço (R$)",
      "Meu piso, sem lucro (R$)",
      "Concorrentes",
      "Menor (R$)",
      "Mediana (R$)",
      "Maior (R$)",
      "Diferença para a mediana (%)",
      "Situação",
      "Preços com mais de 6 meses",
    ]);
    // Sem posição no mapa, não há distância, mesmo com o negócio marcado na cidade.
    expect(r.concorrentes[2][4]).toBeNull();
    // Irará não tem o negócio marcado: sem distância.
    expect(r.concorrentes[1][4]).toBeNull();
    expect(r.precos[1]).toEqual(["Irará", "Z", "Corte", "Sim", 25.56, "01/04/2026", "Instagram ou site", 198]);
    expect(r.precos[2][6]).toBe("WhatsApp ou ligação");
    // Cidades em ordem alfabética; dentro da cidade, serviços em ordem alfabética.
    expect(r.comparacao.slice(1).map((l) => l[0])).toEqual(["Feira de Santana", "Irará"]);
    const irara = r.comparacao.find((l) => l[0] === "Irará");
    expect(irara[1]).toBe("Corte Masculino");
    expect(irara[10]).toBe(1); // anotado há 198 dias: mais de 6 meses
    const feira = r.comparacao.find((l) => l[0] === "Feira de Santana");
    expect(feira[10]).toBe(0);
    // Exatamente 180 dias ainda não conta como antigo.
    const r180 = linhasPlanilhaObservatorio(
      [{ ...concorrentes[1], precos: [{ ...concorrentes[1].precos[0], data: "2026-04-19" }] }],
      meus,
      [corte],
      nd,
      hoje,
    );
    expect(r180.precos[1][7]).toBe(180);
    expect(r180.comparacao[1][10]).toBe(0);
  });

  it("custo por duração e por unidade: as divisões e os limites", () => {
    const ctx = { atendimentosMes: 40, diasMesNegocio: 26, insumosCompartilhados: [] };
    // R$ 80 que duram 45 dias, 40 atendimentos em 26 dias: 80 ÷ (45 ÷ 26 × 40)
    expect(calcularValorItemVariavel({ modo: "duracao", valorCompra: 80, duracaoValor: 45, duracaoUnidade: "dias" }, ctx)).toBeCloseTo(
      80 / ((45 / 26) * 40),
      10,
    );
    expect(calcularValorItemVariavel({ modo: "duracao", valorCompra: 80, duracaoValor: 45 }, { ...ctx, diasMesNegocio: 0 })).toBe(0);
    expect(calcularValorItemVariavel({ modo: "duracao", valorCompra: 80, duracaoValor: 0 }, ctx)).toBe(0);
    // R$ 40 por 100 unidades, 2 por atendimento: 0,40 × 2
    expect(calcularValorItemVariavel({ modo: "unidade", valorCompra: 40, quantidadeComprada: 100, usoPorAtendimento: 2 }, ctx)).toBeCloseTo(
      0.8,
      10,
    );
    const insumo = { id: "g", valorCompra: 80, duracaoValor: 0, duracaoUnidade: "dias" };
    expect(custoMensalInsumoCompartilhado(insumo, 26)).toBe(0);
  });
});

describe("cartões de serviço: parte das contas fixas e margem por hora (Issues #84 e #89)", () => {
  const nd = computeNegocioDerivado(negocioExemplo());
  const sc = comCalc(servicosExemplo(), nd).filter((s) => s.calc.status === "ok");

  it("parte das contas fixas = margem de contribuição × atendimentos ÷ custo fixo do mês", () => {
    // Escova do exemplo atual do app: R$ 21,10 × 70 ÷ R$ 3.560 = 41,49%.
    expect(parteContasFixasCoberta(21.1, 70, 3560)).toBeCloseTo((21.1 * 70 * 100) / 3560, 10);
    expect(parteContasFixasCoberta(21.1, 70, 3560)).toBeCloseTo(41.49, 2);
    for (const s of sc) {
      const parte = parteContasFixasCoberta(s.calc.margemContribuicaoUnitaria, s.atendimentosMes, nd.custoFixoLiquido);
      expect(parte).toBeCloseTo(((s.calc.margemContribuicaoUnitaria * N(s.atendimentosMes)) / nd.custoFixoLiquido) * 100, 10);
      // É o volume planejado dividido pelo ponto de equilíbrio do serviço (que supõe que só ele pagaria tudo).
      expect(parte).toBeCloseTo((N(s.atendimentosMes) / s.calc.pontoEquilibrioServico) * 100, 8);
    }
  });

  it("somando os serviços, a parte coberta é a margem de contribuição total do DRE ÷ custo fixo", () => {
    const dre = montarDRE(sc, nd);
    const soma = sc.reduce(
      (t, s) => t + parteContasFixasCoberta(s.calc.margemContribuicaoUnitaria, s.atendimentosMes, nd.custoFixoLiquido),
      0,
    );
    expect(soma).toBeCloseTo((dre.margemContribuicaoTotal / dre.custosFixosLiquidos) * 100, 8);
    // Mês positivo (resultado de R$ 258,37) ⇔ soma acima de 100%.
    expect(dre.resultadoOperacional > 0).toBe(soma > 100);
  });

  it("sem custo fixo ou sem volume não há parte a mostrar; margem negativa dá parte negativa", () => {
    expect(parteContasFixasCoberta(20, 10, 0)).toBeNull();
    expect(parteContasFixasCoberta(20, 10, -100)).toBeNull();
    expect(parteContasFixasCoberta(20, 0, 1000)).toBeNull();
    expect(parteContasFixasCoberta(20, -5, 1000)).toBeNull();
    expect(parteContasFixasCoberta(20, "", 1000)).toBeNull();
    expect(parteContasFixasCoberta(-5, 10, 1000)).toBeCloseTo(-5, 10);
    expect(parteContasFixasCoberta(0, 10, 1000)).toBe(0);
  });

  it("frase do cartão para cada caso", () => {
    expect(textoParteContasFixas(41.49, 70)).toBe("Paga 41,5% das contas fixas do mês");
    expect(textoParteContasFixas(0, 70)).toBe("Não ajuda a pagar as contas fixas: a margem está zerada ou negativa");
    expect(textoParteContasFixas(-5, 70)).toBe("Não ajuda a pagar as contas fixas: a margem está zerada ou negativa");
    expect(textoParteContasFixas(null, 70)).toBe("Sem contas fixas cadastradas no Negócio");
    expect(textoParteContasFixas(null, 0)).toBe("Informe quantos faz por mês para ver quanto das contas fixas ele paga");
    expect(textoParteContasFixas(null, "")).toBe("Informe quantos faz por mês para ver quanto das contas fixas ele paga");
  });

  it("margem por hora = margem de contribuição ÷ horas do atendimento", () => {
    // Exemplo atual do app: coloração R$ 42,58 em 1,5 h; progressiva R$ 75,45 em 3 h; escova R$ 21,10 em 1 h.
    expect(margemPorHora(42.58, 1.5)).toBeCloseTo(28.39, 2);
    expect(margemPorHora(75.45, 3)).toBeCloseTo(25.15, 2);
    expect(margemPorHora(21.1, 1)).toBeCloseTo(21.1, 10);
    for (const s of sc) {
      expect(margemPorHora(s.calc.margemContribuicaoUnitaria, s.horasPorAtendimento)).toBeCloseTo(
        s.calc.margemContribuicaoUnitaria / N(s.horasPorAtendimento),
        10,
      );
    }
    expect(margemPorHora(30, 0)).toBeNull();
    expect(margemPorHora(30, -1)).toBeNull();
    expect(margemPorHora(30, "")).toBeNull();
    expect(margemPorHora(-6, 2)).toBeCloseTo(-3, 10);
  });
});

/* Issue #81: três bases de capacidade. Total = tamanho do negócio; prática = base do  */
/* custo fixo por hora (preço); agenda = horas planejadas. Os valores esperados saem   */
/* do exemplo do app: R$ 3.560 de contas fixas, 2 × 8 h × 26 dias = 416 h e agenda de  */
/* 160 h (progressiva 15 × 3 h, coloração 30 × 1,5 h, escova 70 × 1 h).                */
describe("Issue #81: capacidade prática e custo das horas paradas", () => {
  const exemplo = (tempoNaoProdutivoPct) => {
    const d = gerarDadosExemplo();
    const nd = computeNegocioDerivado({ ...d.negocio, tempoNaoProdutivoPct });
    const sc = comCalc(d.servicos, nd);
    const validos = sc.filter((x) => x.calc.status === "ok");
    return { nd, sc, validos, dre: montarDRE(sc, nd), hp: calcularHorasParadas(validos, nd) };
  };
  const preco = (sc, nome) => sc.find((x) => x.nome === nome).calc.preco;

  it("em branco vale 0%: a prática é a total e os preços não mudam", () => {
    const { nd, sc } = exemplo("");
    expect(nd.tempoNaoProdutivoPct).toBe(0);
    expect(nd.horasPraticas).toBe(416);
    expect(nd.custoFixoPorHora).toBeCloseTo(3560 / 416, 10);
    expect(preco(sc, "Escova")).toBeCloseTo(50.16, 2);
    expect(preco(sc, "Coloração")).toBeCloseTo(118.99, 2);
    expect(preco(sc, "Progressiva")).toBeCloseTo(199.09, 2);
    // Dados salvos antes da Issue #81 não têm o campo: mesmo resultado.
    const d = gerarDadosExemplo();
    delete d.negocio.tempoNaoProdutivoPct;
    expect(computeNegocioDerivado(d.negocio).custoFixoPorHora).toBeCloseTo(3560 / 416, 10);
  });

  it("com 15%, a prática é 85% da total e é a base do custo fixo por hora", () => {
    const { nd, sc } = exemplo("15");
    expect(nd.tempoNaoProdutivoPct).toBe(15);
    expect(nd.horasTotais).toBe(416);
    expect(nd.horasPraticas).toBeCloseTo(353.6, 10);
    expect(nd.custoFixoPorHora).toBeCloseTo(3560 / 353.6, 10); // R$ 10,07
    expect(preco(sc, "Escova")).toBeCloseTo(54.36, 2);
  });

  it("o percentual fica entre 0% e o teto de 90%", () => {
    const d = gerarDadosExemplo();
    expect(TEMPO_NAO_PRODUTIVO_MAX_PCT).toBe(90);
    expect(computeNegocioDerivado({ ...d.negocio, tempoNaoProdutivoPct: "-5" }).horasPraticas).toBe(416);
    const noTeto = computeNegocioDerivado({ ...d.negocio, tempoNaoProdutivoPct: "95" });
    expect(noTeto.tempoNaoProdutivoPct).toBe(90);
    expect(noTeto.horasPraticas).toBeCloseTo(41.6, 10);
    expect(computeNegocioDerivado({ ...d.negocio, tempoNaoProdutivoPct: "90" }).horasPraticas).toBeCloseTo(41.6, 10);
    expect(computeNegocioDerivado({ ...d.negocio, horasDia: "0", tempoNaoProdutivoPct: "15" }).custoFixoPorHora).toBe(0);
  });

  it("exemplo: 160 h de 416 h (38%) e R$ 2.190,77 de horas paradas", () => {
    const { hp } = exemplo("");
    expect(hp.horasTotais).toBe(416);
    expect(hp.horasPraticas).toBe(416);
    expect(hp.horasNaoProdutivas).toBe(0);
    expect(hp.horasAgenda).toBe(160);
    expect(hp.horasParadas).toBe(256);
    expect(hp.ocupacaoTotalPct).toBeCloseTo((160 / 416) * 100, 10);
    expect(hp.ocupacaoPraticaPct).toBeCloseTo((160 / 416) * 100, 10);
    expect(hp.custoHorasParadas).toBeCloseTo(2190.77, 2); // 256 × 3.560 ÷ 416
    expect(hp.acimaDaCapacidadePratica).toBe(false);
    expect(hp.custoFixoPorHoraAgenda).toBeCloseTo(22.25, 10); // 3.560 ÷ 160
  });

  it("lucro dos serviços − horas paradas = resultado da DRE (R$ 326,06, 3,2% da receita)", () => {
    const { hp, dre, validos } = exemplo("");
    const somaLucroProjetado = validos.reduce((s, x) => s + x.calc.lucroProjetadoMes, 0);
    expect(hp.lucroServicosAntesHorasParadas).toBeCloseTo(somaLucroProjetado, 8);
    expect(hp.lucroServicosAntesHorasParadas).toBeCloseTo(2516.83, 2);
    expect(dre.resultadoOperacional).toBeCloseTo(326.06, 2);
    expect(hp.lucroServicosAntesHorasParadas - hp.custoHorasParadas).toBeCloseTo(dre.resultadoOperacional, 8);
    expect((dre.resultadoOperacional / dre.receitaBruta) * 100).toBeCloseTo(3.2, 1);
  });

  it("com 15%, a conta com a DRE continua fechando, sobre as horas práticas", () => {
    const { hp, dre, nd } = exemplo("15");
    expect(hp.horasNaoProdutivas).toBeCloseTo(62.4, 10);
    expect(hp.horasParadas).toBeCloseTo(193.6, 10);
    expect(hp.ocupacaoTotalPct).toBeCloseTo((160 / 416) * 100, 10);
    expect(hp.ocupacaoPraticaPct).toBeCloseTo((160 / 353.6) * 100, 10);
    expect(hp.custoHorasParadas).toBeCloseTo(193.6 * nd.custoFixoPorHora, 8);
    expect(hp.lucroServicosAntesHorasParadas - hp.custoHorasParadas).toBeCloseTo(dre.resultadoOperacional, 8);
  });

  it("capacidade toda usada: custo zero; agenda acima da prática: avisa", () => {
    const nd = { horasTotais: 100, horasPraticas: 80, custoFixoPorHora: 10, custoFixoLiquido: 800 };
    const servico = (horas, atend) => ({
      horasPorAtendimento: horas,
      atendimentosMes: atend,
      calc: { margemContribuicaoUnitaria: 50, custoFixoRateado: 10 * horas },
    });
    const cheia = calcularHorasParadas([servico(2, 40)], nd);
    expect(cheia.horasAgenda).toBe(80);
    expect(cheia.horasParadas).toBe(0);
    expect(cheia.custoHorasParadas).toBe(0);
    expect(cheia.acimaDaCapacidadePratica).toBe(false);
    expect(cheia.lucroServicosAntesHorasParadas).toBe((50 - 20) * 40);
    const acima = calcularHorasParadas([servico(2, 45)], nd);
    expect(acima.horasParadas).toBe(0);
    expect(acima.custoHorasParadas).toBe(0);
    expect(acima.acimaDaCapacidadePratica).toBe(true);
    const vazia = calcularHorasParadas([], nd);
    expect(vazia.horasAgenda).toBe(0);
    expect(vazia.horasParadas).toBe(80);
    expect(vazia.custoHorasParadas).toBe(800);
    expect(vazia.custoFixoPorHoraAgenda).toBeNull();
    expect(calcularHorasParadas([], { ...nd, horasPraticas: 0 }).ocupacaoPraticaPct).toBeNull();
    expect(calcularHorasParadas([], { horasTotais: 0 })).toBeNull();
    expect(calcularHorasParadas([], null)).toBeNull();
  });

  it("preço que cobriria tudo com a agenda de hoje: escova R$ 88,19 (alerta, não preço)", () => {
    const { nd, sc, hp } = exemplo("");
    const escova = sc.find((x) => x.nome === "Escova");
    expect(precoComAgendaDeHoje(escova, nd, hp.horasAgenda)).toBeCloseTo(88.19, 2);
    // Mesma conta com o custo fixo por hora da agenda (3.560 ÷ 160 = R$ 22,25).
    expect(precoComAgendaDeHoje(escova, nd, 160)).toBeCloseTo(calcularServico(escova, { ...nd, custoFixoPorHora: 22.25 }).preco, 8);
    expect(precoComAgendaDeHoje(escova, nd, 416)).toBeNull(); // sem horas paradas
    expect(precoComAgendaDeHoje(escova, nd, 500)).toBeNull();
    expect(precoComAgendaDeHoje(escova, nd, 0)).toBeNull();
    expect(precoComAgendaDeHoje(escova, null, 160)).toBeNull();
    expect(precoComAgendaDeHoje({ ...escova, margemPct: 90 }, nd, 160)).toBeNull(); // trava percentual
  });

  it("horas no padrão brasileiro", () => {
    expect(fmtHoras(353.6)).toBe("353,6 h");
    expect(fmtHoras(416)).toBe("416 h");
    expect(fmtHoras(193.64)).toBe("193,6 h");
    expect(fmtHoras(Number.NaN)).toBe("0 h");
  });
});

/* Issue #103: teto do MEI por ano, com a LC 238/2026 (21/10/2026). */
describe("Issue #103: teto do MEI por ano", () => {
  it("R$ 81 mil até 2026, R$ 110 mil em 2027 e R$ 140 mil a partir de 2028", () => {
    expect(tetoMei(2018)).toBe(81000);
    expect(tetoMei(2026)).toBe(81000);
    expect(tetoMei(2027)).toBe(110000);
    expect(tetoMei(2028)).toBe(140000);
    expect(tetoMei(2040)).toBe(140000);
    expect(TETOS_MEI.at(-1).ateAno).toBe(Number.POSITIVE_INFINITY);
  });

  it("média mensal do teto (base do teto proporcional de quem abre no meio do ano)", () => {
    expect(situacaoTetoMei(0, 2026).mediaMensal).toBe(6750);
    expect(situacaoTetoMei(0, 2027).mediaMensal).toBeCloseTo(9166.67, 2);
    expect(situacaoTetoMei(0, 2028).mediaMensal).toBeCloseTo(11666.67, 2);
  });

  it("fronteiras em 2026: amarelo em exatamente 80%, ainda cabe em exatamente o teto, vermelho acima", () => {
    expect(situacaoTetoMei(5399.99, 2026).nivel).toBe("ok"); // R$ 64.799,88
    const oitenta = situacaoTetoMei(5400, 2026); // R$ 64.800 = 80%
    expect(oitenta.nivel).toBe("atencao");
    expect(oitenta.faturamentoAnual).toBe(64800);
    expect(oitenta.pct).toBeCloseTo(80, 10);
    expect(situacaoTetoMei(6750, 2026).nivel).toBe("atencao"); // R$ 81.000, no teto
    expect(situacaoTetoMei(6750.01, 2026).nivel).toBe("acima");
  });

  it("fronteiras em 2027 e 2028", () => {
    expect(situacaoTetoMei(110000 / 12, 2027).nivel).toBe("atencao");
    expect(situacaoTetoMei(7333.33, 2027).nivel).toBe("ok"); // R$ 87.999,96, abaixo de 80%
    expect(situacaoTetoMei(7333.34, 2027).nivel).toBe("atencao"); // R$ 88.000,08
    expect(situacaoTetoMei(11666.67, 2028).nivel).toBe("acima"); // R$ 140.000,04
  });

  it("aponta o teto do ano seguinte quando muda, e se o faturamento caberia nele", () => {
    const dez2026 = situacaoTetoMei(8500, 2026); // R$ 102.000
    expect(dez2026.nivel).toBe("acima");
    expect(dez2026.tetoProximoAno).toBe(110000);
    expect(dez2026.acimaProximoAno).toBe(false);
    const alto = situacaoTetoMei(10000, 2026); // R$ 120.000
    expect(alto.acimaProximoAno).toBe(true);
    expect(situacaoTetoMei(10000, 2027).tetoProximoAno).toBe(140000);
    expect(situacaoTetoMei(10000, 2028).tetoProximoAno).toBeNull();
  });

  it("faturamento vazio ou negativo conta como zero", () => {
    expect(situacaoTetoMei("", 2026)).toMatchObject({ faturamentoAnual: 0, nivel: "ok", pct: 0 });
    expect(situacaoTetoMei(-100, 2026).faturamentoAnual).toBe(0);
  });
});

/* Issue #109: revenda de produtos pelo Anexo I e venda prevista na DRE. */
describe("Issue #109: revenda pelo Anexo I e na DRE", () => {
  const ndBase = { impostoRevendaPct: 4, taxaRecebimento: { pct: 3 } };

  it("Anexo I conforme a LC 123/2006 (redação da LC 155/2016)", () => {
    expect(ANEXO_I.map((f) => [f.limite, f.aliq, f.pd])).toEqual([
      [180000, 0.04, 0],
      [360000, 0.073, 5940],
      [720000, 0.095, 13860],
      [1800000, 0.107, 22500],
      [3600000, 0.143, 87300],
      [4800000, 0.19, 378000],
    ]);
    expect(aliquotaEfetiva(180000, ANEXO_I).aliqEfetiva).toBeCloseTo(0.04, 10);
    expect(aliquotaEfetiva(360000, ANEXO_I).aliqEfetiva).toBeCloseTo(20340 / 360000, 10); // 5,65%
    expect(aliquotaEfetiva(4800000, ANEXO_I).aliqEfetiva).toBeCloseTo(534000 / 4800000, 10); // 11,125%
  });

  it("o Negócio calcula o imposto da revenda só no Simples, com o mesmo RBT12 dos serviços", () => {
    const d = gerarDadosExemplo();
    const simples = computeNegocioDerivado({ ...d.negocio, regime: "simples", rbt12: "200000" });
    expect(simples.impostoRevendaPct).toBeCloseTo((8660 / 200000) * 100, 10); // 4,33%
    expect(simples.aliqInfoRevenda.faixaIdx).toBe(1);
    expect(computeNegocioDerivado({ ...d.negocio, regime: "mei" }).impostoRevendaPct).toBe(0);
    expect(computeNegocioDerivado({ ...d.negocio, regime: "" }).impostoRevendaPct).toBe(0);
    expect(computeNegocioDerivado({ ...d.negocio, regime: "simples", rbt12: "5000000" }).impostoRevendaPct).toBe(0);
  });

  it("margem do produto desconta imposto e taxa média", () => {
    const c = calcularProdutoRevenda({ precoVenda: 50, custoAquisicao: 20, vendasMes: 10 }, ndBase);
    expect(c).toMatchObject({ preco: 50, custo: 20, margemBruta: 30, imposto: 2, taxa: 1.5, margemContribuicao: 26.5, vendasMes: 10 });
    expect(c.margemBrutaPct).toBeCloseTo(60, 10);
    expect(c.margemContribuicaoPct).toBeCloseTo(53, 10);
    const semTaxa = calcularProdutoRevenda({ precoVenda: 50, custoAquisicao: 20 }, { impostoRevendaPct: 4, taxaRecebimento: null });
    expect(semTaxa.taxa).toBe(0);
    expect(semTaxa.margemContribuicao).toBe(28);
    expect(calcularProdutoRevenda({ precoVenda: 0, custoAquisicao: 5, vendasMes: -3 }, null)).toMatchObject({
      margemBrutaPct: 0,
      margemContribuicaoPct: 0,
      vendasMes: 0,
    });
  });

  it("totais do mês somam só produtos com previsão de venda e preço", () => {
    const t = totaisRevenda(
      [
        { precoVenda: 50, custoAquisicao: 20, vendasMes: 10 },
        { precoVenda: 30, custoAquisicao: 10, vendasMes: 0 },
        { precoVenda: 0, custoAquisicao: 10, vendasMes: 5 },
      ],
      ndBase,
    );
    expect(t).toEqual({ receita: 500, imposto: 20, cmv: 200, taxa: 15, margemContribuicao: 265, produtosComVenda: 1 });
    expect(totaisRevenda(null, ndBase).produtosComVenda).toBe(0);
  });

  it("DRE: a venda prevista entra na receita, nos impostos e nos custos variáveis (CMV e taxa)", () => {
    const d = gerarDadosExemplo();
    const nd = computeNegocioDerivado(d.negocio);
    const sc = comCalc(d.servicos, nd);
    const sem = montarDRE(sc, nd);
    const revenda = { receita: 500, imposto: 20, cmv: 200, taxa: 15 };
    const com = montarDRE(sc, nd, revenda);
    expect(sem.receitaProdutos).toBe(0);
    expect(com.receitaServicos).toBeCloseTo(sem.receitaBruta, 8);
    expect(com.receitaProdutos).toBe(500);
    expect(com.receitaBruta).toBeCloseTo(sem.receitaBruta + 500, 8);
    expect(com.impostos).toBeCloseTo(sem.impostos + 20, 8);
    expect(com.custosVariaveisTotais).toBeCloseTo(sem.custosVariaveisTotais + 215, 8);
    expect(com.cmvProdutos).toBe(200);
    expect(com.margemContribuicaoProdutos).toBe(265);
    expect(com.margemContribuicaoTotal).toBeCloseTo(sem.margemContribuicaoTotal + 265, 8);
    expect(com.resultadoOperacional).toBeCloseTo(sem.resultadoOperacional + 265, 8);
  });

  it("indicadores e horas paradas continuam fechando com a margem dos produtos", () => {
    const d = gerarDadosExemplo();
    const nd = computeNegocioDerivado(d.negocio);
    const sc = comCalc(d.servicos, nd);
    const validos = sc.filter((x) => x.calc.status === "ok");
    const sem = calcularIndicadoresGerenciais(validos, montarDRE(sc, nd), nd, d.negocio);
    const dre = montarDRE(sc, nd, { receita: 500, imposto: 20, cmv: 200, taxa: 15 });
    const com = calcularIndicadoresGerenciais(validos, dre, nd, d.negocio);
    expect(com.margemContribuicaoPonderada).toBeCloseTo(sem.margemContribuicaoPonderada + 265 / sem.somaAtendimentosMix, 8);
    expect(com.pontoEquilibrioMix).toBeLessThan(sem.pontoEquilibrioMix);
    const hp = calcularHorasParadas(validos, nd);
    expect(hp.lucroServicosAntesHorasParadas + dre.margemContribuicaoProdutos - hp.custoHorasParadas).toBeCloseTo(
      dre.resultadoOperacional,
      8,
    );
  });
});

/* Issue #114: venda de produtos no fechamento do mês. */
describe("Issue #114: produtos no fechamento do mês", () => {
  const nd = { impostoRevendaPct: 4, taxaRecebimento: { pct: 3 } };
  const produtos = [
    { id: "p1", nome: "Pomada", precoVenda: 50, custoAquisicao: 20 },
    { id: "p2", nome: "Xampu", precoVenda: 30, custoAquisicao: 12 },
  ];

  it("soma a venda do mês por produto, com custo, imposto e taxa", () => {
    const v = vendaProdutosNoMes(produtos, { p1: "4", p2: "0", p3: "9" }, nd);
    expect(v.itens).toEqual([{ produtoId: "p1", nome: "Pomada", quantidade: 4, receita: 200, cmv: 80, imposto: 8, taxa: 6 }]);
    expect(v).toMatchObject({ receita: 200, cmv: 80, imposto: 8, taxa: 6, margemContribuicao: 106 });
    expect(vendaProdutosNoMes(null, {}, nd).itens).toEqual([]);
  });

  it("DRE do mês e receita do salão incluem os produtos; fechamentos antigos não mudam", () => {
    const antigo = {
      faturamentoBruto: 9000,
      cotaParteSnapshot: 0,
      impostoPagoReal: 540,
      custosVariaveisReaisInformados: 3000,
      custosFixosSnapshot: 3560,
    };
    const semProdutos = montarDREMensal(antigo);
    expect(semProdutos.receitaProdutos).toBe(0);
    expect(receitaDoSalao(antigo)).toBe(9000);
    const comProdutos = {
      ...antigo,
      receitaProdutosSnapshot: 200,
      impostoProdutosSnapshot: 8,
      cmvProdutosSnapshot: 80,
      taxaProdutosSnapshot: 6,
    };
    const dre = montarDREMensal(comProdutos);
    expect(dre.receitaServicos).toBe(9000);
    expect(dre.receitaBruta).toBe(9200);
    expect(dre.impostos).toBe(548);
    expect(dre.custosVariaveisTotais).toBe(3086);
    expect(dre.margemContribuicaoProdutos).toBe(106);
    expect(dre.resultadoOperacional).toBe(semProdutos.resultadoOperacional + 106);
    expect(receitaDoSalao(comProdutos)).toBe(9200);
  });
});

/* Issue #85: margem de segurança amarela pela queda de receita do próprio salão. */
describe("Issue #85: queda de referência e nível da margem de segurança", () => {
  const f = (mes, faturamentoBruto, extra = {}) => ({ mes, faturamentoBruto, ...extra });

  it("com 3 ou mais fechamentos: (média − mês mais fraco) ÷ média", () => {
    expect(FECHAMENTOS_MINIMOS_FOLGA).toBe(3);
    const q = quedaDeReferencia([f("2026-01", 10000), f("2026-02", 8000), f("2026-03", 12000)], Array(12).fill(100));
    expect(q).toMatchObject({ fonte: "fechamentos", mes: "2026-02", meses: 3 });
    expect(q.quedaPct).toBeCloseTo(20, 10);
    // A receita do salão desconta a cota-parte e soma os produtos.
    const comCota = quedaDeReferencia([f("2026-01", 12000, { cotaParteSnapshot: 2000 }), f("2026-02", 8000), f("2026-03", 12000)], []);
    expect(comCota.quedaPct).toBeCloseTo(20, 10); // 10.000 (12.000 − 2.000), 8.000 e 12.000
    expect(quedaDeReferencia([f("2026-01", 9000), f("2026-02", 9000), f("2026-03", 9000)], [])).toBeNull();
  });

  it("sem fechamentos suficientes, usa a sazonalidade ajustada; sem ela, não inventa número", () => {
    const saz = Array(12).fill(100);
    saz[5] = 85;
    const q = quedaDeReferencia([f("2026-01", 10000), f("2026-02", 8000)], saz);
    expect(q).toEqual({ quedaPct: 15, fonte: "sazonalidade", mesIndex: 5 });
    expect(quedaDeReferencia([], Array(12).fill(100))).toBeNull();
    expect(quedaDeReferencia(null, null)).toBeNull();
    expect(quedaDeReferencia([f("2026-01", 0), f("2026-02", 0), f("2026-03", 0)], [110, 0, 120])).toBeNull();
  });

  it("vermelho abaixo de zero, amarelo abaixo da queda, verde no resto", () => {
    const queda = { quedaPct: 20 };
    expect(nivelMargemSeguranca(null, queda)).toBeNull();
    expect(nivelMargemSeguranca(-3, queda)).toBe("negativa");
    expect(nivelMargemSeguranca(0, queda)).toBe("negativa");
    expect(nivelMargemSeguranca(8.4, queda)).toBe("atencao");
    expect(nivelMargemSeguranca(20, queda)).toBe("ok");
    expect(nivelMargemSeguranca(8.4, null)).toBe("ok");
  });
});

/* Issue #95: teste rápido com três respostas (aluguel, horas por semana e retirada). */
describe("Issue #95: negócio provisório do teste rápido", () => {
  it("aluguel e retirada viram o custo fixo; horas por semana × 52 ÷ 12 viram a capacidade", () => {
    expect(SEMANAS_POR_MES).toBeCloseTo(4.3333, 4);
    const nd = computeNegocioDerivado(negocioTesteRapido({ aluguel: 800, horasSemana: 44, retirada: 2000 }));
    expect(nd.configurado).toBe(true);
    expect(nd.horasTotais).toBeCloseTo(44 * (52 / 12), 10); // 190,7 h
    expect(nd.custoFixoTotal).toBe(2800);
    expect(nd.custoFixoPorHora).toBeCloseTo(2800 / (44 * (52 / 12)), 10); // R$ 14,69
    expect(nd.impostoPct).toBe(0);
    expect(nd.comissaoEquipe).toBeNull();
  });

  it("sem aluguel ainda funciona com a retirada; sem horas, não", () => {
    expect(computeNegocioDerivado(negocioTesteRapido({ aluguel: 0, horasSemana: 40, retirada: 1500 })).configurado).toBe(true);
    expect(computeNegocioDerivado(negocioTesteRapido({ aluguel: 800, horasSemana: 0, retirada: 1500 })).configurado).toBe(false);
  });
});
