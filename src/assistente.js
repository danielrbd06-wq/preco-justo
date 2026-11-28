/* ======================================================================= */
/* Assistente do Telegram (Bloco 24) — funções puras, usadas pelo robô     */
/* (api/telegram.js) e pelo app. O robô recebe áudio, foto ou texto, a IA  */
/* devolve um JSON, e aqui ele é limpo, resumido e virado num link         */
/* (#lancar=...). O app abre o link, mostra o que vai mudar e só grava     */
/* depois da confirmação. Nada fica guardado em servidor.                  */
/* Testes: src/assistente.test.js.                                         */
/* ======================================================================= */
import { calcularParaExibicao, computeNegocioDerivado, fmtBRL, N } from "./calculos.js";

const MAX_ITENS = 20;
const MAX_MATERIAIS = 10;
const MAX_TEXTO = 60;
const MAX_LINK = 6000;
const VALOR_MAXIMO = 1_000_000;
export const PREFIXO_LANCAR = "#lancar=";

/* ---------- limpeza do que vem da IA (ou do link) ---------- */

// Aceita número ou texto no padrão brasileiro ("1.234,56", "R$ 50"); devolve null se não der.
function numero(v) {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v !== "string") return null;
  let s = v.replace(/[^\d,.-]/g, "");
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  const n = Number.parseFloat(s);
  return Number.isFinite(n) ? n : null;
}

function noIntervalo(v, min, max) {
  const n = numero(v);
  return n !== null && n >= min && n <= max ? n : null;
}

// Tira caracteres de controle (quebra de linha, tabulação...) e os sinais < e >.
function semControle(v) {
  return Array.from(v, (ch) => {
    const c = ch.charCodeAt(0);
    return c < 32 || c === 127 || ch === "<" || ch === ">" ? " " : ch;
  }).join("");
}

function texto(v) {
  if (typeof v !== "string") return "";
  return semControle(v).replace(/\s+/g, " ").trim().slice(0, MAX_TEXTO);
}

const centavos = (v) => Math.round(v * 100) / 100;
const lista = (v) => (Array.isArray(v) ? v.slice(0, MAX_ITENS) : []);

/* Formato limpo: { contasFixas, diasPorMes, horasPorDia, proLabore, servicos, compras, observacao }. */
/* Item sem nome ou com valor fora do razoável é descartado: nada é inventado.                         */
export function limparDadosIA(bruto) {
  const d = bruto && typeof bruto === "object" ? bruto : {};
  const contasFixas = lista(d.contasFixas)
    .map((c) => ({ nome: texto(c?.nome), valor: noIntervalo(c?.valor, 0.01, VALOR_MAXIMO) }))
    .filter((c) => c.nome && c.valor !== null)
    .map((c) => ({ ...c, valor: centavos(c.valor) }));
  const servicos = lista(d.servicos)
    .map((s) => ({
      nome: texto(s?.nome),
      horas: noIntervalo(s?.horas, 0.05, 24),
      atendimentosMes: noIntervalo(s?.atendimentosMes, 1, 5000),
      precoCobrado: noIntervalo(s?.precoCobrado, 0.01, VALOR_MAXIMO),
      materiais: (Array.isArray(s?.materiais) ? s.materiais.slice(0, MAX_MATERIAIS) : [])
        .map((m) => ({ nome: texto(m?.nome), valor: noIntervalo(m?.valor, 0.01, VALOR_MAXIMO) }))
        .filter((m) => m.nome && m.valor !== null)
        .map((m) => ({ ...m, valor: centavos(m.valor) })),
    }))
    .filter((s) => s.nome)
    .map((s) => ({
      ...s,
      atendimentosMes: s.atendimentosMes === null ? null : Math.round(s.atendimentosMes),
      precoCobrado: s.precoCobrado === null ? null : centavos(s.precoCobrado),
    }));
  const compras = lista(d.compras)
    .map((c) => ({
      nome: texto(c?.nome),
      quantidade: noIntervalo(c?.quantidade ?? 1, 0.001, 10000),
      valorUnitario: noIntervalo(c?.valorUnitario, 0.01, VALOR_MAXIMO),
    }))
    .filter((c) => c.nome && c.quantidade !== null && c.valorUnitario !== null)
    .map((c) => ({ ...c, valorUnitario: centavos(c.valorUnitario) }));
  const dias = noIntervalo(d.diasPorMes, 1, 31);
  const horas = noIntervalo(d.horasPorDia, 1, 24);
  const proLabore = noIntervalo(d.proLabore, 1, VALOR_MAXIMO);
  const dasMei = noIntervalo(d.dasMei, 1, 1000);
  return {
    contasFixas,
    diasPorMes: dias === null ? null : Math.round(dias),
    horasPorDia: horas === null ? null : Math.round(horas * 2) / 2,
    proLabore: proLabore === null ? null : centavos(proLabore),
    regime: d.regime === "mei" || d.regime === "simples" ? d.regime : null,
    dasMei: dasMei === null ? null : centavos(dasMei),
    servicos,
    compras,
    observacao: typeof d.observacao === "string" ? semControle(d.observacao).replace(/\s+/g, " ").trim().slice(0, 300) : "",
  };
}

export function lancamentoVazio(d) {
  return (
    d.contasFixas.length === 0 &&
    d.servicos.length === 0 &&
    d.compras.length === 0 &&
    d.diasPorMes === null &&
    d.horasPorDia === null &&
    d.proLabore === null &&
    d.regime === null &&
    d.dasMei === null
  );
}

/* ---------- link: JSON compacto em base64url ---------- */

function paraBase64Url(textoJson) {
  const bytes = new TextEncoder().encode(textoJson);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function deBase64Url(s) {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "===".slice((b64.length + 3) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

function codificarLancamento(d) {
  const compacto = {
    v: 1,
    f: d.contasFixas.map((c) => [c.nome, c.valor]),
    d: d.diasPorMes,
    h: d.horasPorDia,
    p: d.proLabore,
    r: d.regime,
    m: d.dasMei,
    s: d.servicos.map((s) => [s.nome, s.horas, s.atendimentosMes, s.precoCobrado, s.materiais.map((m) => [m.nome, m.valor])]),
    c: d.compras.map((c) => [c.nome, c.quantidade, c.valorUnitario]),
  };
  return paraBase64Url(JSON.stringify(compacto));
}

/* Devolve o lançamento limpo, ou null se o link estiver quebrado, grande demais ou vazio. */
export function decodificarLancamento(codigo) {
  if (typeof codigo !== "string" || codigo.length === 0 || codigo.length > MAX_LINK) return null;
  try {
    const o = JSON.parse(deBase64Url(codigo));
    if (o?.v !== 1) return null;
    const arr = (v) => (Array.isArray(v) ? v : []);
    const d = limparDadosIA({
      contasFixas: arr(o.f).map((c) => ({ nome: c?.[0], valor: c?.[1] })),
      diasPorMes: o.d,
      horasPorDia: o.h,
      proLabore: o.p,
      regime: o.r,
      dasMei: o.m,
      servicos: arr(o.s).map((s) => ({
        nome: s?.[0],
        horas: s?.[1],
        atendimentosMes: s?.[2],
        precoCobrado: s?.[3],
        materiais: arr(s?.[4]).map((m) => ({ nome: m?.[0], valor: m?.[1] })),
      })),
      compras: arr(o.c).map((c) => ({ nome: c?.[0], quantidade: c?.[1], valorUnitario: c?.[2] })),
    });
    return lancamentoVazio(d) ? null : d;
  } catch {
    return null;
  }
}

/* Link do botão. Se ficar longo demais para o Telegram, corta compras do fim e avisa quantas foram. */
export function montarLinkLancamento(d, appUrl, limite = 2000) {
  const base = `${String(appUrl || "").replace(/\/+$/, "")}/${PREFIXO_LANCAR}`;
  let atual = d;
  let link = base + codificarLancamento(atual);
  while (link.length > limite && atual.compras.length > 0) {
    atual = { ...atual, compras: atual.compras.slice(0, -1) };
    link = base + codificarLancamento(atual);
  }
  return { link, dados: atual, cortadas: d.compras.length - atual.compras.length, cabe: link.length <= limite };
}

/* ---------- resumo em texto (resposta do robô) ---------- */

const horasTexto = (h) => (h === null ? null : `${String(h).replace(".", ",")} h`);

export function resumirLancamento(d) {
  const linhas = [];
  if (d.contasFixas.length) linhas.push(`Contas fixas: ${d.contasFixas.map((c) => `${c.nome} ${fmtBRL(c.valor)}`).join("; ")}`);
  if (d.diasPorMes !== null || d.horasPorDia !== null) {
    const partes = [
      d.diasPorMes !== null ? `${d.diasPorMes} dias por mês` : null,
      d.horasPorDia !== null ? `${horasTexto(d.horasPorDia)} por dia` : null,
    ];
    linhas.push(`Jornada: ${partes.filter(Boolean).join(", ")}`);
  }
  if (d.proLabore !== null) linhas.push(`Pró-labore: ${fmtBRL(d.proLabore)} por mês`);
  if (d.regime !== null || d.dasMei !== null) {
    const regime = d.regime === "simples" ? "Simples Nacional" : "MEI";
    linhas.push(`Imposto: ${regime}${d.dasMei !== null ? ` (DAS de ${fmtBRL(d.dasMei)} por mês)` : ""}`);
  }
  for (const s of d.servicos) {
    const partes = [
      horasTexto(s.horas),
      s.materiais.length ? `materiais ${fmtBRL(s.materiais.reduce((t, m) => t + m.valor, 0))}` : null,
      s.atendimentosMes !== null ? `${s.atendimentosMes} por mês` : null,
      s.precoCobrado !== null ? `cobra ${fmtBRL(s.precoCobrado)}` : null,
    ].filter(Boolean);
    linhas.push(`Serviço: ${s.nome}${partes.length ? ` (${partes.join(", ")})` : ""}`);
  }
  if (d.compras.length) {
    linhas.push(
      `Compras: ${d.compras.map((c) => `${c.nome} ${String(c.quantidade).replace(".", ",")} x ${fmtBRL(c.valorUnitario)}`).join("; ")}`,
    );
  }
  return linhas;
}

/* ---------- aplicação no app ---------- */

const normalizar = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/* Conta recebida casa com uma existente quando o nome dela aparece no nome da existente     */
/* ("luz" → "Água, luz e internet"). Várias que caem na mesma conta somam; a conta casada    */
/* fica com o valor desta mensagem. Sem par, entra como conta nova.                          */
function casarConta(nome, contas) {
  const alvo = normalizar(nome);
  if (!alvo) return null;
  const palavras = (s) => normalizar(s).split(" ");
  return (
    contas.find((c) => normalizar(c.nome) === alvo) ||
    contas.find((c) => {
      const p = palavras(c.nome);
      return alvo.split(" ").every((w) => w.length > 2 && p.includes(w));
    }) ||
    null
  );
}

function aplicarNoNegocio(negocio, d, novoId) {
  const contas = (negocio.custosFixos || []).map((c) => ({ ...c }));
  const mudancas = [];
  const somadas = new Map();
  for (const c of d.contasFixas) {
    const par = casarConta(c.nome, contas);
    if (par) {
      const soma = (somadas.get(par.id) || 0) + c.valor;
      somadas.set(par.id, soma);
      const antes = par.valor;
      par.valor = String(centavos(soma));
      mudancas.push({ tipo: "conta", nome: c.nome, valor: c.valor, destino: par.nome, antes: N(antes) > 0 ? N(antes) : null });
    } else {
      const nova = { id: novoId(), nome: c.nome, valor: String(c.valor), semCaixa: false };
      contas.push(nova);
      somadas.set(nova.id, c.valor);
      mudancas.push({ tipo: "conta", nome: c.nome, valor: c.valor, destino: null, antes: null });
    }
  }
  const novo = { ...negocio, custosFixos: contas };
  if (d.diasPorMes !== null) novo.diasMes = String(d.diasPorMes);
  if (d.horasPorDia !== null) novo.horasDia = String(d.horasPorDia);
  if (d.proLabore !== null) novo.proLabore = String(d.proLabore);
  // DAS dito sem o regime: só faz sentido no MEI.
  if (d.regime !== null) novo.regime = d.regime;
  else if (d.dasMei !== null) novo.regime = "mei";
  if (d.dasMei !== null) novo.meiDas = String(d.dasMei);
  return { negocio: novo, mudancas };
}

/* Serviço com o mesmo nome é atualizado (tempo, materiais, volume e preço ditos); senão, é criado */
/* com os mesmos padrões de um serviço novo da Calculadora (margem de 20%, comissão e taxa médias). */
function montarServicos(d, servicosExistentes, nd, novoId, agora = Date.now()) {
  return d.servicos.map((s) => {
    const existente = (servicosExistentes || []).find((x) => normalizar(x.nome) === normalizar(s.nome));
    const materiais = s.materiais.map((m) => ({ id: novoId(), nome: m.nome, modo: "direto", valor: String(m.valor) }));
    const base = existente
      ? { ...existente }
      : {
          id: novoId(),
          nome: s.nome,
          categoria: "",
          tipo: "servico",
          criadoEm: agora,
          custosVariaveis: [],
          comissaoPct: 0,
          comissaoModo: nd?.comissaoEquipe ? "equipe" : "propria",
          comissaoEhCotaParte: false,
          taxaCartaoPct: 0,
          taxaModo: nd?.taxaRecebimento ? "negocio" : "propria",
          margemPct: 20,
          horasPorAtendimento: 1,
          atendimentosMes: 0,
          precoCobrado: null,
          precoSeparadoReferencia: null,
        };
    const registro = {
      ...base,
      editadoEm: agora,
      ...(materiais.length ? { custosVariaveis: materiais } : {}),
      ...(s.horas !== null ? { horasPorAtendimento: s.horas } : {}),
      ...(s.atendimentosMes !== null ? { atendimentosMes: s.atendimentosMes } : {}),
      ...(s.precoCobrado !== null ? { modo: "ja-tenho", precoCobrado: s.precoCobrado } : { modo: base.modo || "descobrir" }),
    };
    const calc = nd ? calcularParaExibicao(registro, nd) : { status: "sem-negocio" };
    return { registro: { ...registro, precoConfirmado: calc.status === "ok" ? calc.preco : null }, existente: !!existente, calc };
  });
}

/* Cada item da nota vira entrada no Estoque: soma ao produto de mesmo nome ou cria um produto novo. */
export function montarCompras(d, produtosExistentes, novoId, agora = Date.now()) {
  const produtos = (produtosExistentes || []).map((p) => ({ ...p }));
  const movimentos = [];
  const dataHoje = new Date(agora).toISOString().slice(0, 10);
  const tocados = new Set();
  for (const c of d.compras) {
    let p = produtos.find((x) => normalizar(x.nome) === normalizar(c.nome));
    if (!p) {
      p = {
        id: novoId(),
        nome: c.nome,
        sku: "",
        custoAquisicao: c.valorUnitario,
        precoVenda: 0,
        estoqueMinimo: 0,
        saldoAtual: 0,
        criadoEm: agora,
      };
      produtos.push(p);
    }
    p.saldoAtual = N(p.saldoAtual) + c.quantidade;
    p.custoAquisicao = c.valorUnitario;
    p.editadoEm = agora;
    tocados.add(p.id);
    movimentos.push({
      id: novoId(),
      produtoId: p.id,
      tipo: "entrada",
      quantidade: c.quantidade,
      custoUnitario: c.valorUnitario,
      data: dataHoje,
      observacao: "Lançado pelo assistente do Telegram",
      criadoEm: agora,
    });
  }
  return { produtos: produtos.filter((p) => tocados.has(p.id)), movimentos };
}

/* Prévia para a folha de confirmação: o negócio depois das mudanças e o preço de cada serviço. */
export function previaLancamento(negocio, servicos, d, novoId) {
  const { negocio: novoNegocio, mudancas } = aplicarNoNegocio(negocio, d, novoId);
  const nd = computeNegocioDerivado(novoNegocio);
  return { negocio: novoNegocio, mudancas, nd, servicos: montarServicos(d, servicos, nd, novoId) };
}
