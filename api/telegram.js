/* ======================================================================= */
/* Robô do Telegram do Preço Justo (Bloco 24) — função da Vercel.           */
/* A empreendedora manda texto, áudio ou foto; o Gemini transforma em JSON; */
/* o robô responde com um resumo e o botão "Lançar no Preço Justo", que     */
/* abre o app com os dados no endereço (#lancar=). Nada é guardado aqui:    */
/* nem mensagem, nem áudio, nem foto, nem log com o conteúdo.               */
/*                                                                          */
/* Variáveis de ambiente (configuradas na Vercel, nunca no código):         */
/*   TELEGRAM_BOT_TOKEN       token do @BotFather                           */
/*   TELEGRAM_WEBHOOK_SECRET  segredo que o Telegram manda em cada chamada   */
/*   GEMINI_API_KEY           chave do Google AI Studio                     */
/*   GEMINI_MODEL             opcional; padrão gemini-3.6-flash             */
/*   APP_URL                  opcional; padrão https://precojustofinal.vercel.app */
/*   TELEGRAM_CHATS_PERMITIDOS opcional; ids separados por vírgula          */
/*   SUPABASE_URL             opcional; liga o limite de mensagens por dia  */
/*   SUPABASE_SECRET_KEY      opcional; chave secreta do mesmo projeto      */
/*   LIMITE_MENSAGENS_DIA     opcional; padrão 20 (Issue #90, item 1)       */
/* Sem SUPABASE_URL e SUPABASE_SECRET_KEY o limite fica desligado. Com elas, */
/* o Supabase guarda só um código da conversa (HMAC do id, não o id), o dia  */
/* e quantas mensagens chegaram. Nada do que a pessoa escreveu.             */
/* Ligar o robô (uma vez) ou testar o Gemini (Issue #90, item 3): abrir    */
/*   https://precojustofinal.vercel.app/api/telegram?configurar             */
/*   https://precojustofinal.vercel.app/api/telegram?diagnostico            */
/* e digitar o segredo na página. Ele vai num cabeçalho, nunca no endereço, */
/* que fica gravado nos registros da Vercel e no histórico do navegador.    */
/* ======================================================================= */
import { createHmac } from "node:crypto";
import { lancamentoVazio, limparDadosIA, montarLinkLancamento, resumirLancamento } from "../src/assistente.js";

const APP_URL_PADRAO = "https://precojustofinal.vercel.app";
// Do mais forte ao mais leve: se um estiver fora do ar ou sobrecarregado, tenta o próximo.
const MODELOS_RESERVA = ["gemini-3.6-flash", "gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-flash-lite-latest", "gemini-2.5-flash"];
// Erros passageiros do Google (sobrecarga, limite por modelo): vale tentar de novo ou outro modelo.
const PASSAGEIRO = new Set([429, 500, 502, 503, 504]);
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const TAMANHO_MAXIMO_ARQUIVO = 15 * 1024 * 1024;
const LIMITE_MENSAGENS_PADRAO = 20;

const BOAS_VINDAS = [
  "Oi! Eu sou o assistente do Preço Justo (versão de teste).",
  "",
  "Me mande um áudio, uma foto ou uma mensagem, por exemplo:",
  "• \"Pago 900 de aluguel, 150 de luz e 180 de contador. Trabalho 6 dias por semana, 8 horas, e quero tirar 2 mil por mês.\"",
  "• \"A escova leva 1 hora, gasto 9 e 50 de produto e faço umas 70 por mês.\"",
  // Issue #104: a nota pode trazer nome, CPF e endereço de quem comprou.
  "• A foto da nota da compra de produtos, com o nome, o CPF e o endereço de quem comprou cobertos.",
  "",
  "Eu respondo com um botão que lança tudo no app. Nada fica guardado aqui: os dados vão para o seu celular.",
  "",
  "Atenção: nesta fase de teste, a IA usada é a gratuita do Google, que pode ler o conteúdo. Use só dados de exemplo. Não mande nomes ou telefones de clientes, CPF, comprovantes de pagamento nem documentos com dados pessoais.",
].join("\n");

const PROMPT = `Você ajuda profissionais da beleza (cabeleireira, barbearia, manicure, estética) a preencher um app de preços.
Leia a mensagem (texto, transcrição de áudio ou foto) e devolva SÓ um JSON com este formato:
{
  "contasFixas": [{"nome": "Aluguel", "valor": 900}],
  "diasPorMes": 26,
  "horasPorDia": 8,
  "proLabore": 2000,
  "regime": "mei",
  "dasMei": 76.9,
  "servicos": [{"nome": "Escova", "horas": 1, "atendimentosMes": 70, "precoCobrado": null, "materiais": [{"nome": "Produtos", "valor": 9.5}]}],
  "compras": [{"nome": "Tinta 60g", "quantidade": 2, "valorUnitario": 28}],
  "observacao": ""
}
Regras:
- Valores em reais, como número (9 e 50 = 9.5; mil e duzentos = 1200).
- Só preencha o que a pessoa disse ou o que aparece na foto. Nunca invente valor, quantidade ou tempo: use null ou lista vazia.
- contasFixas: contas que se pagam todo mês (aluguel, luz, água, internet, contador, telefone, sistema). Conta de luz, água ou internet em foto vira uma conta fixa com o valor total. O DAS do MEI NÃO entra aqui.
- regime: "mei" se a pessoa disser que é MEI; "simples" se disser Simples Nacional; null se não disser. dasMei: valor mensal do DAS do MEI, se disser.
- diasPorMes: "6 dias por semana" = 26; "5 dias por semana" = 22. horasPorDia: horas de trabalho por dia.
- proLabore: quanto a pessoa quer retirar para si por mês.
- servicos: cada serviço com o tempo de um atendimento em horas (meia hora = 0.5; 1h30 = 1.5), quantos faz por mês, o preço que já cobra (se disser) e o gasto de material por atendimento.
- compras: itens de nota fiscal ou cupom de compra; valorUnitario = valor do item dividido pela quantidade. Ignore impostos, descontos e totais.
- observacao: frase curta em português dizendo o que faltou ou o que não deu para entender (vazio se estiver tudo claro).`;

/* ---------- Telegram ---------- */

async function telegram(token, metodo, corpo) {
  const r = await fetch(`https://api.telegram.org/bot${token}/${metodo}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(corpo),
  });
  return r.json().catch(() => ({ ok: false }));
}

async function baixarArquivo(token, fileId) {
  const info = await telegram(token, "getFile", { file_id: fileId });
  const caminho = info?.result?.file_path;
  if (!info?.ok || !caminho) throw new Error("arquivo indisponível");
  if (N_(info.result.file_size) > TAMANHO_MAXIMO_ARQUIVO) throw new Error("arquivo grande demais");
  const r = await fetch(`https://api.telegram.org/file/bot${token}/${caminho}`);
  if (!r.ok) throw new Error("download falhou");
  const bytes = new Uint8Array(await r.arrayBuffer());
  if (bytes.length > TAMANHO_MAXIMO_ARQUIVO) throw new Error("arquivo grande demais");
  return Buffer.from(bytes).toString("base64");
}

const N_ = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

/* ---------- Gemini ---------- */

// Erro da IA com o código HTTP, o status do Google e a mensagem (sem conteúdo da usuária).
class ErroIA extends Error {
  constructor(http, status, mensagem) {
    super(mensagem || `Gemini respondeu ${http}`);
    this.http = http;
    this.status = status;
  }
}

// Mensagem do Google sem nada que pareça uma chave.
// Cobre os dois formatos: o antigo (AIza...) e o novo do AI Studio (AQ....).
const semChave = (t) =>
  String(t || "")
    .replace(/AIza[0-9A-Za-z_-]{10,}/g, "[chave]")
    .replace(/AQ\.[0-9A-Za-z_.-]{10,}/g, "[chave]")
    .slice(0, 300);

// Erro que só significa "este modelo não existe ou não está liberado": vale tentar o próximo.
const modeloIndisponivel = (http, msg) => http === 404 || (http === 400 && /model|not found|not supported|unsupported/i.test(msg) && !/api key/i.test(msg));

function textoDaResposta(json) {
  const partes = json?.candidates?.[0]?.content?.parts || [];
  return partes
    .filter((p) => typeof p.text === "string" && !p.thought)
    .map((p) => p.text)
    .join("")
    .trim();
}

function lerJson(texto) {
  const limpo = texto
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();
  const ini = limpo.indexOf("{");
  const fim = limpo.lastIndexOf("}");
  if (ini === -1 || fim <= ini) throw new Error("resposta sem JSON");
  return JSON.parse(limpo.slice(ini, fim + 1));
}

/* Menos raciocínio = resposta mais rápida (Issue #76). A tarefa é extrair valores, */
/* não resolver problema difícil. Gemini 3: "low" é aceito por todos os Flash e   */
/* Flash-Lite ("minimal" não é aceito em alguns). Gemini 2.5 Flash: orçamento 0.   */
function configRaciocinio(modelo) {
  if (/^gemini-2\.5-flash/.test(modelo)) return { thinkingBudget: 0 };
  if (/^gemini-(1\.|2\.)/.test(modelo)) return null;
  return { thinkingLevel: "low" };
}

async function perguntarGemini(chave, modeloPreferido, partes, { pausaMs = 1200 } = {}) {
  const modelos = [...new Set([modeloPreferido, ...MODELOS_RESERVA].filter(Boolean))];
  let ultimoErro = null;
  const tentativas = [];
  let repetiu = false;
  const semRaciocinio = new Set();
  for (let i = 0; i < modelos.length; i++) {
    const modelo = modelos[i];
    const raciocinio = semRaciocinio.has(modelo) ? null : configRaciocinio(modelo);
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": chave },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: PROMPT }, ...partes] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0, ...(raciocinio ? { thinkingConfig: raciocinio } : {}) },
      }),
    });
    if (!r.ok) {
      const erro = await r.json().catch(() => null);
      const msg = semChave(erro?.error?.message);
      const status = erro?.error?.status || null;
      tentativas.push({ modelo, http: r.status, status, mensagem: msg });
      // O modelo não aceitou a configuração de raciocínio: repete o mesmo modelo sem ela.
      if (raciocinio && r.status === 400 && /think/i.test(msg || "")) {
        semRaciocinio.add(modelo);
        i -= 1;
        continue;
      }
      // Sobrecarga no primeiro modelo: espera um pouco e tenta o mesmo de novo, uma vez.
      if (PASSAGEIRO.has(r.status) && i === 0 && !repetiu) {
        repetiu = true;
        await esperar(pausaMs);
        i -= 1;
        ultimoErro = new ErroIA(r.status, status, msg);
        continue;
      }
      // Modelo inexistente, fora da faixa gratuita ou sobrecarregado: tenta o próximo da lista.
      if (modeloIndisponivel(r.status, msg) || PASSAGEIRO.has(r.status)) {
        ultimoErro = new ErroIA(r.status, status, msg);
        ultimoErro.tentativas = tentativas;
        continue;
      }
      const e = new ErroIA(r.status, status, msg);
      e.tentativas = tentativas;
      throw e;
    }
    let dados;
    try {
      dados = lerJson(textoDaResposta(await r.json()));
    } catch {
      const e = new ErroIA(200, "RESPOSTA_SEM_JSON", "a IA respondeu, mas sem o JSON esperado");
      e.tentativas = tentativas;
      throw e;
    }
    return { dados, modelo };
  }
  const e = ultimoErro || new ErroIA(0, null, "nenhum modelo disponível");
  e.tentativas = tentativas;
  throw e;
}

// Frase para a usuária conforme o erro (sem detalhes técnicos além do código).
function avisoErroIA(e) {
  const msg = String(e?.message || "");
  if (e?.http === 429) return "O limite gratuito da IA foi atingido por agora. Espere um minuto e tente de novo.";
  if (e?.http >= 500) return "A IA do Google está sobrecarregada neste momento. Tente de novo em um minuto.";
  if (/api key|API_KEY|ACCESS_TOKEN/i.test(msg) || e?.http === 401 || e?.http === 403) return "A chave da IA não foi aceita. Avise a equipe do Preço Justo (conferir GEMINI_API_KEY na Vercel).";
  return `A IA não respondeu agora${e?.http ? ` (código ${e.http})` : ""}. Tente de novo em instantes ou escreva a mensagem em texto.`;
}

/* ---------- mensagem recebida → partes para a IA ---------- */

/* O Telegram manda a foto em vários tamanhos, do menor para o maior. A maior pode */
/* passar de 2.500 px: até 1.600 px no lado maior já dá para ler uma nota, e o      */
/* download e a leitura ficam mais rápidos (Issue #76).                              */
function fotoParaLer(tamanhos, limite = 1600) {
  const cabem = tamanhos.filter((f) => Math.max(Number(f.width) || 0, Number(f.height) || 0) <= limite);
  return (cabem.length ? cabem : tamanhos).at(-1);
}

async function partesDaMensagem(token, msg) {
  if (msg.voice || msg.audio) {
    const a = msg.voice || msg.audio;
    return [{ text: "A mensagem é este áudio:" }, { inlineData: { mimeType: a.mime_type || "audio/ogg", data: await baixarArquivo(token, a.file_id) } }];
  }
  if (Array.isArray(msg.photo) && msg.photo.length) {
    const foto = fotoParaLer(msg.photo);
    const legenda = msg.caption ? [{ text: `Legenda da foto: ${msg.caption}` }] : [];
    return [{ text: "A mensagem é esta foto:" }, ...legenda, { inlineData: { mimeType: "image/jpeg", data: await baixarArquivo(token, foto.file_id) } }];
  }
  if (msg.document && /^image\//.test(msg.document.mime_type || "")) {
    return [{ text: "A mensagem é esta foto:" }, { inlineData: { mimeType: msg.document.mime_type, data: await baixarArquivo(token, msg.document.file_id) } }];
  }
  if (typeof msg.text === "string" && msg.text.trim()) return [{ text: `A mensagem é: ${msg.text.slice(0, 4000)}` }];
  return null;
}

/* ---------- conversa nova para testes (Issue #74) ---------- */

/* /start novo apaga as mensagens anteriores antes de um novo teste no mesmo  */
/* celular. O Telegram só apaga as das últimas 48 h e pula as que não acha;  */
/* se o lote grande for recusado, tenta só as mais recentes.                 */
function idsAnteriores(ultimoId, quantidade) {
  const fim = Number(ultimoId) || 0;
  const inicio = Math.max(1, fim - quantidade + 1);
  return fim < 1 ? [] : Array.from({ length: fim - inicio + 1 }, (_, i) => inicio + i);
}

async function limparConversa(token, chatId, ultimoId) {
  for (const quantidade of [100, 20]) {
    const ids = idsAnteriores(ultimoId, quantidade);
    if (!ids.length) return;
    const r = await telegram(token, "deleteMessages", { chat_id: chatId, message_ids: ids });
    if (r?.ok) return;
  }
}

/* ---------- atendimento de uma mensagem ---------- */

/* Limite de mensagens por dia (Issue #90, item 1). A conversa vira um código    */
/* HMAC (64 letras e números): o Supabase nunca vê o id do Telegram. O dia é o  */
/* de Brasília. Se o Supabase falhar, o robô segue respondendo (não trava a     */
/* pessoa por causa do contador) e o log leva só o código do erro.              */
export function codigoConversa(chatId, segredo) {
  return createHmac("sha256", String(segredo || "")).update(String(chatId)).digest("hex");
}

export function diaDeBrasilia(agora = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(agora);
}

export function limiteDiario(valor) {
  const n = Number.parseInt(valor, 10);
  return Number.isFinite(n) && n > 0 ? n : LIMITE_MENSAGENS_PADRAO;
}

async function contarMensagem(env, chatId) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) return null;
  const chave = env.SUPABASE_SECRET_KEY;
  const headers = { "Content-Type": "application/json", apikey: chave };
  // Chave antiga (JWT) também vai no Authorization; a nova (sb_secret_…) só no apikey.
  if (!chave.startsWith("sb_")) headers.Authorization = `Bearer ${chave}`;
  try {
    const r = await fetch(`${env.SUPABASE_URL.replace(/\/+$/, "")}/rest/v1/rpc/contar_mensagem`, {
      method: "POST",
      headers,
      body: JSON.stringify({ p_conversa: codigoConversa(chatId, env.TELEGRAM_WEBHOOK_SECRET), p_dia: diaDeBrasilia() }),
      signal: AbortSignal.timeout(4000),
    });
    if (!r.ok) {
      console.warn("Contador de mensagens falhou:", r.status);
      return null;
    }
    const total = Number(await r.json());
    return Number.isFinite(total) ? total : null;
  } catch (e) {
    console.warn("Contador de mensagens falhou:", e?.name || "erro");
    return null;
  }
}

export async function atenderMensagem(msg, env) {
  const token = env.TELEGRAM_BOT_TOKEN;
  const chatId = msg?.chat?.id;
  if (!chatId) return;
  const responder = (text, extra = {}) => telegram(token, "sendMessage", { chat_id: chatId, text, ...extra });

  const permitidos = String(env.TELEGRAM_CHATS_PERMITIDOS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (permitidos.length && !permitidos.includes(String(chatId))) {
    await responder("Este assistente ainda está em teste fechado. Fale com a equipe do Preço Justo para participar.");
    return;
  }

  const palavras = typeof msg.text === "string" ? msg.text.trim().toLowerCase().split(/\s+/) : [];
  const comando = palavras[0] || "";
  if (comando === "/start" || comando === "/ajuda") {
    if (comando === "/start" && palavras[1] === "novo") await limparConversa(token, chatId, msg.message_id);
    await responder(BOAS_VINDAS);
    return;
  }

  if (!env.GEMINI_API_KEY) {
    await responder("O assistente ainda não está configurado (falta a chave da IA). Avise a equipe do Preço Justo.");
    return;
  }

  const limite = limiteDiario(env.LIMITE_MENSAGENS_DIA);
  const total = await contarMensagem(env, chatId);
  if (total !== null && total > limite) {
    await responder(
      `Você chegou ao limite de ${limite} mensagens por hoje nesta fase de teste. Amanhã o robô volta a responder. Enquanto isso, dá para preencher direto no app.`,
    );
    return;
  }

  // O "digitando…" some em ~5 s: repete enquanto baixa o arquivo e a IA trabalha (Issue #76).
  const digitando = () => telegram(token, "sendChatAction", { chat_id: chatId, action: "typing" }).catch(() => {});
  await digitando();
  const manterDigitando = setInterval(digitando, 4500);
  try {
    await processarMidia(token, msg, env, responder);
  } finally {
    clearInterval(manterDigitando);
  }
}

async function processarMidia(token, msg, env, responder) {
  let partes;
  try {
    partes = await partesDaMensagem(token, msg);
  } catch {
    await responder("Não consegui baixar o arquivo. Tente mandar de novo (áudio ou foto de até 15 MB).");
    return;
  }
  if (!partes) {
    await responder("Por enquanto eu entendo texto, áudio e foto. Mande /ajuda para ver exemplos.");
    return;
  }

  let dados;
  try {
    dados = limparDadosIA((await perguntarGemini(env.GEMINI_API_KEY, env.GEMINI_MODEL, partes)).dados);
  } catch (e) {
    // Só o código e a mensagem do Google vão para o log da Vercel; nada do que a pessoa mandou.
    console.error("Gemini falhou:", e?.http, e?.status, String(e?.message || "").slice(0, 200));
    await responder(avisoErroIA(e));
    return;
  }

  if (lancamentoVazio(dados)) {
    await responder(
      [dados.observacao || "Não encontrei valores para lançar.", "", "Exemplo: \"aluguel 900, luz 150; a escova leva 1 hora e gasto 9 e 50 de produto\"."].join("\n"),
    );
    return;
  }

  const { link, dados: cabem, cortadas, cabe } = montarLinkLancamento(dados, env.APP_URL || APP_URL_PADRAO);
  const linhas = [
    "Entendi isto:",
    ...resumirLancamento(cabem).map((l) => `• ${l}`),
    ...(cortadas > 0 ? ["", `A nota tinha muitos itens: mandei os ${cabem.compras.length} primeiros. Mande o resto numa segunda foto.`] : []),
    ...(dados.observacao ? ["", dados.observacao] : []),
    "",
    "Toque no botão para conferir e lançar no app. Nada fica guardado aqui.",
  ];
  if (!cabe) {
    await responder("A mensagem tem informação demais para um botão só. Mande em partes menores.");
    return;
  }
  await responder(linhas.join("\n"), { reply_markup: { inline_keyboard: [[{ text: "Lançar no Preço Justo", url: link }]] } });
}

/* ---------- função da Vercel ---------- */

// Variáveis coladas com espaço ou quebra de linha no fim também funcionam.
function lerEnv(e) {
  const limpo = (v) => (typeof v === "string" ? v.trim().replace(/^["']|["']$/g, "") : v);
  return {
    TELEGRAM_BOT_TOKEN: limpo(e.TELEGRAM_BOT_TOKEN),
    TELEGRAM_WEBHOOK_SECRET: limpo(e.TELEGRAM_WEBHOOK_SECRET),
    GEMINI_API_KEY: limpo(e.GEMINI_API_KEY),
    GEMINI_MODEL: limpo(e.GEMINI_MODEL),
    APP_URL: limpo(e.APP_URL),
    TELEGRAM_CHATS_PERMITIDOS: e.TELEGRAM_CHATS_PERMITIDOS,
    SUPABASE_URL: limpo(e.SUPABASE_URL),
    SUPABASE_SECRET_KEY: limpo(e.SUPABASE_SECRET_KEY),
    LIMITE_MENSAGENS_DIA: limpo(e.LIMITE_MENSAGENS_DIA),
  };
}

/* Página de administração (Issue #90, item 3): só um campo para o segredo e um botão. */
/* O segredo vai por cabeçalho num POST para este mesmo endereço.                       */
function paginaAdmin(acao) {
  const titulo = acao === "configurar" ? "Ligar o robô do Preço Justo" : "Testar a IA do robô do Preço Justo";
  const botao = acao === "configurar" ? "Ligar o robô" : "Testar a IA";
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${titulo}</title>
<style>body{font-family:system-ui,sans-serif;max-width:560px;margin:40px auto;padding:0 16px;color:#1e2a2a}label{display:block;margin:16px 0 6px;font-weight:600}input{width:100%;padding:10px;font-size:16px;box-sizing:border-box}button{margin-top:12px;padding:10px 16px;font-size:16px;font-weight:600;cursor:pointer}pre{background:#f3f6f6;padding:12px;white-space:pre-wrap;word-break:break-word}</style></head>
<body><h1>${titulo}</h1><p>Digite o segredo do robô (a variável TELEGRAM_WEBHOOK_SECRET da Vercel). Ele vai num cabeçalho e não fica no endereço.</p>
<form id="f"><label for="s">Segredo do robô</label><input id="s" type="password" autocomplete="off" required><button type="submit">${botao}</button></form><pre id="r" aria-live="polite"></pre>
<script>document.getElementById("f").addEventListener("submit",async(e)=>{e.preventDefault();const r=document.getElementById("r");r.textContent="Aguarde…";try{const resp=await fetch(location.pathname,{method:"POST",headers:{"x-preco-justo-acao":"${acao}","x-preco-justo-segredo":document.getElementById("s").value}});r.textContent=resp.status===404?"Segredo não aceito.":JSON.stringify(await resp.json(),null,2);}catch(err){r.textContent="Não foi possível falar com o robô agora.";}});</script></body></html>`;
}

// Diagnóstico: testa o Gemini com uma frase fixa e mostra o resultado (ou o erro exato).
async function diagnosticar(env, res) {
  const base = {
    tokenDoRobo: Boolean(env.TELEGRAM_BOT_TOKEN),
    chaveDaIA: env.GEMINI_API_KEY ? `${env.GEMINI_API_KEY.slice(0, 4)}… (${env.GEMINI_API_KEY.length} caracteres)` : "faltando",
    modeloConfigurado: env.GEMINI_MODEL || null,
  };
  if (!env.GEMINI_API_KEY) {
    res.status(200).json({ ok: false, ...base });
    return;
  }
  try {
    const r = await perguntarGemini(env.GEMINI_API_KEY, env.GEMINI_MODEL, [{ text: "A mensagem é: pago 900 de aluguel" }]);
    res.status(200).json({ ok: true, ...base, modeloUsado: r.modelo, entendeu: resumirLancamento(limparDadosIA(r.dados)) });
  } catch (e) {
    res.status(200).json({ ok: false, ...base, erro: { http: e?.http ?? null, status: e?.status ?? null, mensagem: semChave(e?.message) }, tentativas: e?.tentativas || [] });
  }
}

// Ligar o robô: registra este endereço no Telegram, com o segredo, e o menu de comandos.
async function configurar(env, segredo, res) {
  if (!env.TELEGRAM_BOT_TOKEN) {
    res.status(404).json({ ok: false });
    return;
  }
  const base = String(env.APP_URL || APP_URL_PADRAO).replace(/\/+$/, "");
  const webhook = await telegram(env.TELEGRAM_BOT_TOKEN, "setWebhook", {
    url: `${base}/api/telegram`,
    secret_token: segredo,
    allowed_updates: ["message"],
    drop_pending_updates: true,
  });
  await telegram(env.TELEGRAM_BOT_TOKEN, "setMyCommands", {
    commands: [
      { command: "start", description: "Como usar o assistente" },
      { command: "ajuda", description: "Exemplos de mensagens" },
    ],
  });
  res.status(200).json({ ok: !!webhook?.ok, descricao: webhook?.description || null, endereco: `${base}/api/telegram` });
}

export default async function handler(req, res) {
  const env = lerEnv(process.env);
  const segredo = env.TELEGRAM_WEBHOOK_SECRET;

  // Issue #90, item 3: o segredo nunca vem no endereço. Um GET devolve só a página
  // onde a pessoa digita o segredo; a ação chega num POST, com o segredo e a ação em
  // cabeçalhos próprios. Qualquer valor no endereço é ignorado.
  if (req.method === "GET") {
    const acao = req.query?.configurar !== undefined ? "configurar" : req.query?.diagnostico !== undefined ? "diagnostico" : null;
    if (!acao) {
      res.status(404).json({ ok: false });
      return;
    }
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Robots-Tag", "noindex");
    res.status(200).send(paginaAdmin(acao));
    return;
  }

  const acaoAdmin = req.method === "POST" ? req.headers?.["x-preco-justo-acao"] : undefined;
  if (acaoAdmin !== undefined) {
    if (!segredo || req.headers?.["x-preco-justo-segredo"] !== segredo || !["diagnostico", "configurar"].includes(acaoAdmin)) {
      res.status(404).json({ ok: false });
      return;
    }
    if (acaoAdmin === "diagnostico") await diagnosticar(env, res);
    else await configurar(env, segredo, res);
    return;
  }

  if (req.method !== "POST") {
    res.status(405).json({ ok: false });
    return;
  }
  // Só o Telegram conhece o segredo: qualquer outra chamada é recusada.
  if (!segredo || req.headers?.["x-telegram-bot-api-secret-token"] !== segredo || !env.TELEGRAM_BOT_TOKEN) {
    res.status(401).json({ ok: false });
    return;
  }

  const update = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  try {
    if (update.message) await atenderMensagem(update.message, env);
  } catch {
    // Sem log do conteúdo (privacidade). Responde 200 para o Telegram não repetir a mensagem.
  }
  res.status(200).json({ ok: true });
}
