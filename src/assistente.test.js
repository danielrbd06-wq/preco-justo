import { describe, expect, it } from "vitest";
import {
  decodificarLancamento,
  lancamentoVazio,
  limparDadosIA,
  montarCompras,
  montarLinkLancamento,
  PREFIXO_LANCAR,
  previaLancamento,
  resumirLancamento,
} from "./assistente.js";
import { calcularServico, computeNegocioDerivado } from "./calculos.js";
import { gerarDadosExemplo, NEGOCIO_PADRAO } from "./dados/negocio.js";

let contador = 0;
const id = () => `id${++contador}`;
const APP = "https://precojustofinal.vercel.app";
const codigoDe = (link) => link.slice(link.indexOf(PREFIXO_LANCAR) + PREFIXO_LANCAR.length);

describe("limparDadosIA (Bloco 24)", () => {
  it("lê valores no padrão brasileiro e descarta o que não tem nome ou valor razoável", () => {
    const d = limparDadosIA({
      contasFixas: [
        { nome: "Aluguel", valor: "1.200,50" },
        { nome: "", valor: 100 },
        { nome: "Luz", valor: -5 },
        { nome: "Água", valor: "R$ 80" },
      ],
      diasPorMes: 26.4,
      horasPorDia: 8.3,
      proLabore: "2 mil",
      servicos: [
        {
          nome: "Escova",
          horas: "1",
          atendimentosMes: 70.6,
          precoCobrado: null,
          materiais: [{ nome: "Produto", valor: 9.5 }, { nome: "x" }],
        },
      ],
      compras: [
        { nome: "Tinta", quantidade: 2, valorUnitario: "28,00" },
        { nome: "Sem preço", quantidade: 1 },
      ],
      observacao: "ok",
    });
    expect(d.contasFixas).toEqual([
      { nome: "Aluguel", valor: 1200.5 },
      { nome: "Água", valor: 80 },
    ]);
    expect(d.diasPorMes).toBe(26);
    expect(d.horasPorDia).toBe(8.5); // meia em meia hora
    expect(d.proLabore).toBe(2); // "2 mil" vira 2: a IA é instruída a mandar número; o que vier em texto é lido ao pé da letra
    expect(d.servicos).toEqual([
      { nome: "Escova", horas: 1, atendimentosMes: 71, precoCobrado: null, materiais: [{ nome: "Produto", valor: 9.5 }] },
    ]);
    expect(d.compras).toEqual([{ nome: "Tinta", quantidade: 2, valorUnitario: 28 }]);
  });

  it("tira quebras de linha, < e > e corta textos longos; jornada fora do possível vira null", () => {
    const d = limparDadosIA({
      contasFixas: [{ nome: "Conta\n<script>x</script>", valor: 10 }],
      diasPorMes: 40,
      horasPorDia: 30,
      observacao: "a\nb",
    });
    expect(d.contasFixas[0].nome).toBe("Conta script x /script");
    expect(d.diasPorMes).toBeNull();
    expect(d.horasPorDia).toBeNull();
    expect(d.observacao).toBe("a b");
    expect(limparDadosIA({ contasFixas: [{ nome: "x".repeat(200), valor: 1 }] }).contasFixas[0].nome).toHaveLength(60);
  });

  it("regime: só MEI ou Simples; DAS do MEI entre R$ 1 e R$ 1.000", () => {
    expect(limparDadosIA({ regime: "mei", dasMei: "76,90" })).toMatchObject({ regime: "mei", dasMei: 76.9 });
    expect(limparDadosIA({ regime: "lucro presumido", dasMei: 5000 })).toMatchObject({ regime: null, dasMei: null });
  });

  it("entrada inválida vira lançamento vazio", () => {
    for (const bruto of [null, undefined, "texto", 3, { contasFixas: "não é lista" }])
      expect(lancamentoVazio(limparDadosIA(bruto))).toBe(true);
    expect(lancamentoVazio(limparDadosIA({ proLabore: 1500 }))).toBe(false);
  });
});

describe("link #lancar= (Bloco 24)", () => {
  const dados = limparDadosIA({
    contasFixas: [{ nome: "Água e luz", valor: 230 }],
    diasPorMes: 26,
    horasPorDia: 8,
    proLabore: 2000,
    regime: "mei",
    dasMei: 76.9,
    servicos: [
      { nome: "Coloração", horas: 1.5, atendimentosMes: 30, precoCobrado: 120, materiais: [{ nome: "Tinta e oxidante", valor: 28 }] },
    ],
    compras: [{ nome: "Máscara de hidratação", quantidade: 3, valorUnitario: 42.9 }],
  });

  it("ida e volta preserva tudo, inclusive acentos", () => {
    const { link, cortadas, cabe } = montarLinkLancamento(dados, `${APP}/`);
    expect(link.startsWith(`${APP}/${PREFIXO_LANCAR}`)).toBe(true);
    expect(cortadas).toBe(0);
    expect(cabe).toBe(true);
    expect(decodificarLancamento(codigoDe(link))).toEqual({ ...dados, observacao: "" });
  });

  it("link quebrado, grande demais, de outra versão ou vazio é recusado", () => {
    expect(decodificarLancamento("!!!")).toBeNull();
    expect(decodificarLancamento("")).toBeNull();
    expect(decodificarLancamento("a".repeat(7000))).toBeNull();
    const outraVersao = btoa(JSON.stringify({ v: 2, f: [["x", 1]] }));
    expect(decodificarLancamento(outraVersao)).toBeNull();
    const vazio = btoa(JSON.stringify({ v: 1, f: [], s: [], c: [] }));
    expect(decodificarLancamento(vazio)).toBeNull();
  });

  it("nota com itens demais: corta compras do fim até caber e diz quantas", () => {
    const muitas = limparDadosIA({
      compras: Array.from({ length: 20 }, (_, i) => ({
        nome: `Produto de nome comprido número ${i}`,
        quantidade: 1,
        valorUnitario: 10 + i,
      })),
    });
    const r = montarLinkLancamento(muitas, APP, 600);
    expect(r.link.length).toBeLessThanOrEqual(600);
    expect(r.cortadas).toBeGreaterThan(0);
    expect(r.dados.compras.length + r.cortadas).toBe(20);
    expect(decodificarLancamento(codigoDe(r.link)).compras).toHaveLength(r.dados.compras.length);
  });

  it("resumo em texto para a resposta do robô", () => {
    const linhas = resumirLancamento(dados);
    expect(linhas[0]).toMatch(/^Contas fixas: Água e luz R\$\s230,00$/);
    expect(linhas[1]).toBe("Jornada: 26 dias por mês, 8 h por dia");
    expect(linhas[2]).toMatch(/^Pró-labore: R\$\s2\.000,00 por mês$/);
    expect(linhas[3]).toMatch(/^Imposto: MEI \(DAS de R\$\s76,90 por mês\)$/);
    linhas.splice(3, 1);
    expect(linhas[3]).toMatch(/^Serviço: Coloração \(1,5 h, materiais R\$\s28,00, 30 por mês, cobra R\$\s120,00\)$/);
    expect(linhas[4]).toMatch(/^Compras: Máscara de hidratação 3 x R\$\s42,90$/);
  });
});

describe("aplicação no app (Bloco 24)", () => {
  it("contas casam com as existentes pelo nome; várias na mesma conta somam; sem par vira conta nova", () => {
    const negocio = { ...NEGOCIO_PADRAO, custosFixos: NEGOCIO_PADRAO.custosFixos.map((c) => ({ ...c })) };
    const d = limparDadosIA({
      contasFixas: [
        { nome: "aluguel", valor: 900 },
        { nome: "Luz", valor: 150 },
        { nome: "água", valor: 80 },
        { nome: "Internet", valor: 120 },
        { nome: "Telefone", valor: 60 },
      ],
      diasPorMes: 26,
      horasPorDia: 8,
      proLabore: 2000,
    });
    const p = previaLancamento(negocio, [], d, id);
    const valor = (nome) => p.negocio.custosFixos.find((c) => c.nome === nome)?.valor;
    expect(valor("Aluguel do espaço")).toBe("900");
    expect(valor("Água, luz e internet")).toBe("350"); // 150 + 80 + 120
    expect(valor("Telefone")).toBe("60");
    expect(p.mudancas.map((m) => m.destino)).toEqual([
      "Aluguel do espaço",
      "Água, luz e internet",
      "Água, luz e internet",
      "Água, luz e internet",
      null,
    ]);
    expect(p.negocio.diasMes).toBe("26");
    expect(p.negocio.horasDia).toBe("8");
    expect(p.negocio.proLabore).toBe("2000");
    // custo fixo por hora = (900 + 350 + 60 + 2.000) ÷ (26 dias × 8 h × 1 profissional)
    expect(p.nd.custoFixoPorHora).toBeCloseTo(3310 / 208, 10);
    expect(negocio.custosFixos.find((c) => c.nome === "Aluguel do espaço").valor).toBe(""); // o original não muda
  });

  it("MEI com DAS: o regime muda e o DAS entra no custo fixo uma vez só", () => {
    const negocio = {
      ...NEGOCIO_PADRAO,
      custosFixos: [{ id: "a", nome: "Aluguel do espaço", valor: "900", semCaixa: false }],
      proLabore: "2000",
    };
    const p = previaLancamento(negocio, [], limparDadosIA({ dasMei: 76.9 }), id);
    expect(p.negocio.regime).toBe("mei"); // DAS sem regime dito: só existe no MEI
    expect(p.negocio.meiDas).toBe("76.9");
    expect(p.nd.custoFixoTotal).toBeCloseTo(900 + 2000 + 76.9, 10);
    expect(previaLancamento(negocio, [], limparDadosIA({ regime: "simples" }), id).negocio.regime).toBe("simples");
  });

  it("conta já preenchida fica com o valor novo e a prévia mostra o anterior", () => {
    const { negocio } = gerarDadosExemplo();
    const p = previaLancamento(negocio, [], limparDadosIA({ contasFixas: [{ nome: "Aluguel", valor: 1000 }] }), id);
    expect(p.negocio.custosFixos.find((c) => c.nome === "Aluguel do espaço").valor).toBe("1000");
    expect(p.mudancas[0].antes).toBe(900);
  });

  it("serviço com o mesmo nome é atualizado e o preço sai do mesmo motor da Calculadora", () => {
    const { negocio, servicos } = gerarDadosExemplo();
    const d = limparDadosIA({
      servicos: [{ nome: "escova", horas: 1, atendimentosMes: 70, materiais: [{ nome: "Produtos", valor: 9.5 }] }],
    });
    const [s] = previaLancamento(negocio, servicos, d, id).servicos;
    expect(s.existente).toBe(true);
    expect(s.registro.id).toBe(servicos.find((x) => x.nome === "Escova").id);
    expect(s.registro.comissaoPct).toBe(30); // o resto do serviço continua como estava
    // (R$ 9,50 + 1 h × R$ 8,5577) ÷ (1 − 30% − 3% − 6% − 25%) = R$ 50,16, o mesmo do exemplo
    expect(s.calc.preco).toBeCloseTo(50.16, 2);
    expect(s.registro.precoConfirmado).toBeCloseTo(s.calc.preco, 10);
  });

  it("serviço novo usa os padrões da Calculadora (margem 20%, sem comissão nem taxa própria)", () => {
    // Sem equipe cadastrada: não há comissão média para adotar.
    const negocio = { ...gerarDadosExemplo().negocio, profissionais: [] };
    const nd = computeNegocioDerivado(negocio);
    const d = limparDadosIA({
      servicos: [{ nome: "Hidratação", horas: 0.75, atendimentosMes: 40, materiais: [{ nome: "Máscara", valor: 9 }] }],
    });
    const [s] = previaLancamento(negocio, [], d, id).servicos;
    expect(s.existente).toBe(false);
    expect(s.registro).toMatchObject({
      margemPct: 20,
      comissaoPct: 0,
      taxaCartaoPct: 0,
      modo: "descobrir",
      horasPorAtendimento: 0.75,
      atendimentosMes: 40,
    });
    // pela definição do markup divisor: (materiais + horas × custo fixo por hora) ÷ (1 − imposto − margem)
    expect(s.calc.preco).toBeCloseTo((9 + 0.75 * nd.custoFixoPorHora) / (1 - (nd.impostoPct + 20) / 100), 8);
    expect(s.calc.preco).toBeCloseTo(calcularServico(s.registro, nd).preco, 10);
  });

  it("com a equipe do exemplo (Issue #86), serviço novo adota a comissão média da equipe, de 30%", () => {
    const { negocio } = gerarDadosExemplo();
    const nd = computeNegocioDerivado(negocio);
    expect(nd.comissaoEquipe.pct).toBeCloseTo(30, 10);
    const d = limparDadosIA({
      servicos: [{ nome: "Hidratação", horas: 0.75, atendimentosMes: 40, materiais: [{ nome: "Máscara", valor: 9 }] }],
    });
    const [s] = previaLancamento(negocio, [], d, id).servicos;
    expect(s.registro).toMatchObject({ comissaoModo: "equipe", margemPct: 20, taxaCartaoPct: 0 });
    // (materiais + horas × custo fixo por hora) ÷ (1 − imposto − comissão da equipe − margem)
    expect(s.calc.preco).toBeCloseTo((9 + 0.75 * nd.custoFixoPorHora) / (1 - (nd.impostoPct + 30 + 20) / 100), 8);
  });

  it("preço que ela já cobra vira serviço no modo 'Já tenho um preço'; sem volume, a prévia avisa", () => {
    const { negocio } = gerarDadosExemplo();
    const d = limparDadosIA({
      servicos: [
        { nome: "Manicure", horas: 1, precoCobrado: 35 },
        { nome: "Pedicure", horas: 1 },
      ],
    });
    const [mani, pedi] = previaLancamento(negocio, [], d, id).servicos;
    expect(mani.registro.modo).toBe("ja-tenho");
    expect(mani.registro.precoCobrado).toBe(35);
    expect(pedi.calc.status).toBe("sem-volume");
    expect(pedi.registro.precoConfirmado).toBeNull();
  });

  it("compras da nota entram no Estoque: soma ao produto de mesmo nome ou cria um novo", () => {
    const existentes = [{ id: "p1", nome: "Shampoo Hidratante", saldoAtual: 2, custoAquisicao: 20 }];
    const d = limparDadosIA({
      compras: [
        { nome: "shampoo hidratante", quantidade: 3, valorUnitario: 22.5 },
        { nome: "Tinta 60g", quantidade: 2, valorUnitario: 28 },
      ],
    });
    const { produtos, movimentos } = montarCompras(d, existentes, id, Date.UTC(2026, 10, 29, 12));
    const shampoo = produtos.find((p) => p.id === "p1");
    expect(shampoo.saldoAtual).toBe(5);
    expect(shampoo.custoAquisicao).toBe(22.5);
    const tinta = produtos.find((p) => p.nome === "Tinta 60g");
    expect(tinta).toMatchObject({ saldoAtual: 2, custoAquisicao: 28, precoVenda: 0 });
    expect(movimentos).toHaveLength(2);
    expect(movimentos[0]).toMatchObject({ produtoId: "p1", tipo: "entrada", quantidade: 3, custoUnitario: 22.5, data: "2026-11-29" });
    expect(existentes[0].saldoAtual).toBe(2); // o original não muda
  });
});
