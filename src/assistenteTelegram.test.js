// Bloco 24: o robô do Telegram (api/telegram.js) com o Telegram e o Gemini simulados.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import handler, { codigoConversa, diaDeBrasilia, limiteDiario } from "../api/telegram.js";
import { decodificarLancamento, PREFIXO_LANCAR } from "./assistente.js";

const SEGREDO = "segredo-de-teste";
const RESPOSTA_IA = {
  contasFixas: [{ nome: "Aluguel", valor: 900 }],
  diasPorMes: 26,
  horasPorDia: 8,
  proLabore: 2000,
  servicos: [{ nome: "Escova", horas: 1, atendimentosMes: 70, precoCobrado: null, materiais: [{ nome: "Produtos", valor: 9.5 }] }],
  compras: [],
  observacao: "",
};

let chamadas;
let geminiStatus;
let respostaIA;
let apagarOk;
let supabase;

function respostaJson(obj, status = 200) {
  return { ok: status < 400, status, json: async () => obj, arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer };
}

function fetchFalso(url, init = {}) {
  const corpo = init.body ? JSON.parse(init.body) : null;
  chamadas.push({ url: String(url), corpo, headers: init.headers || {} });
  const u = String(url);
  if (u.includes("generativelanguage.googleapis.com")) {
    const proximo = geminiStatus.length ? geminiStatus.shift() : 200;
    const [status, mensagem, estado] = Array.isArray(proximo) ? proximo : [proximo, "", null];
    if (status !== 200) return Promise.resolve(respostaJson({ error: { code: status, message: mensagem, status: estado } }, status));
    return Promise.resolve(respostaJson({ candidates: [{ content: { parts: [{ text: JSON.stringify(respostaIA) }] } }] }));
  }
  if (u.includes("supabase.co")) {
    const proximo = supabase.length ? supabase.shift() : 1;
    if (proximo instanceof Error) return Promise.reject(proximo);
    return Promise.resolve(Array.isArray(proximo) ? respostaJson(proximo[1], proximo[0]) : respostaJson(proximo));
  }
  if (u.endsWith("/deleteMessages")) return Promise.resolve(respostaJson({ ok: apagarOk.length ? apagarOk.shift() : true }));
  if (u.endsWith("/getFile")) return Promise.resolve(respostaJson({ ok: true, result: { file_path: "voice/file_1.oga", file_size: 3 } }));
  if (u.includes("/file/bot")) return Promise.resolve(respostaJson({}));
  return Promise.resolve(respostaJson({ ok: true, result: {} }));
}

function resFalso() {
  const r = { statusCode: 0, corpo: null };
  r.status = (c) => {
    r.statusCode = c;
    return r;
  };
  r.json = (o) => {
    r.corpo = o;
    return r;
  };
  r.cabecalhos = {};
  r.setHeader = (k, v) => {
    r.cabecalhos[k] = v;
  };
  r.send = (t) => {
    r.corpo = t;
    return r;
  };
  return r;
}

// Issue #90, item 3: ações de administração chegam num POST, com a ação e o segredo em cabeçalhos.
const admin = (acao, segredo) => ({ method: "POST", headers: { "x-preco-justo-acao": acao, "x-preco-justo-segredo": segredo }, body: {} });

const post = (message, segredo = SEGREDO) => ({
  method: "POST",
  headers: { "x-telegram-bot-api-secret-token": segredo },
  body: { update_id: 1, message: { message_id: 1, chat: { id: 42 }, ...message } },
});
const enviadas = () => chamadas.filter((c) => c.url.endsWith("/sendMessage")).map((c) => c.corpo);
const geminis = () => chamadas.filter((c) => c.url.includes("generativelanguage"));

beforeEach(() => {
  chamadas = [];
  geminiStatus = [];
  respostaIA = RESPOSTA_IA;
  apagarOk = [];
  supabase = [];
  vi.stubGlobal("fetch", vi.fn(fetchFalso));
  vi.stubEnv("TELEGRAM_BOT_TOKEN", "123:abc");
  vi.stubEnv("TELEGRAM_WEBHOOK_SECRET", SEGREDO);
  vi.stubEnv("GEMINI_API_KEY", "chave-teste");
  vi.stubEnv("GEMINI_MODEL", "");
  vi.stubEnv("APP_URL", "https://precojustofinal.vercel.app");
  vi.stubEnv("TELEGRAM_CHATS_PERMITIDOS", "");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("robô do Telegram (Bloco 24)", () => {
  it("recusa chamada sem o segredo do webhook", async () => {
    const res = resFalso();
    await handler(post({ text: "aluguel 900" }, "errado"), res);
    expect(res.statusCode).toBe(401);
    expect(chamadas).toHaveLength(0);
  });

  it("texto → Gemini → resposta com resumo e botão que abre o app com os dados", async () => {
    const res = resFalso();
    await handler(post({ text: "pago 900 de aluguel; a escova leva 1 hora, gasto 9 e 50 e faço 70 por mês" }), res);
    expect(res.statusCode).toBe(200);
    const [ia] = geminis();
    expect(ia.headers["x-goog-api-key"]).toBe("chave-teste");
    expect(ia.url).toContain("models/gemini-3.6-flash:generateContent");
    expect(ia.corpo.contents[0].parts[1].text).toContain("pago 900 de aluguel");
    expect(ia.corpo.generationConfig.responseMimeType).toBe("application/json");
    const [msg] = enviadas();
    expect(msg.chat_id).toBe(42);
    expect(msg.text).toContain("Entendi isto:");
    expect(msg.text).toMatch(/Contas fixas: Aluguel R\$\s900,00/);
    const botao = msg.reply_markup.inline_keyboard[0][0];
    expect(botao.text).toBe("Lançar no Preço Justo");
    expect(botao.url.startsWith(`https://precojustofinal.vercel.app/${PREFIXO_LANCAR}`)).toBe(true);
    const dados = decodificarLancamento(botao.url.split(PREFIXO_LANCAR)[1]);
    expect(dados.proLabore).toBe(2000);
    expect(dados.servicos[0]).toMatchObject({ nome: "Escova", horas: 1, atendimentosMes: 70 });
  });

  it("áudio: baixa o arquivo do Telegram e manda para o Gemini como audio/ogg", async () => {
    await handler(post({ voice: { file_id: "abc", mime_type: "audio/ogg", duration: 8 } }), resFalso());
    expect(chamadas.some((c) => c.url.endsWith("/getFile") && c.corpo.file_id === "abc")).toBe(true);
    expect(chamadas.some((c) => c.url === "https://api.telegram.org/file/bot123:abc/voice/file_1.oga")).toBe(true);
    const parte = geminis()[0].corpo.contents[0].parts[2];
    expect(parte.inlineData).toEqual({ mimeType: "audio/ogg", data: "AQID" });
    expect(enviadas()[0].reply_markup).toBeDefined();
  });

  it("foto: usa a maior com até 1.600 px e manda como imagem (Issue #76)", async () => {
    respostaIA = { compras: [{ nome: "Tinta 60g", quantidade: 2, valorUnitario: 28 }] };
    const tamanhos = [320, 800, 1280, 2560].map((lado) => ({ file_id: `foto-${lado}`, width: lado, height: Math.round(lado * 0.75) }));
    await handler(post({ photo: tamanhos, caption: "nota da distribuidora" }), resFalso());
    expect(chamadas.find((c) => c.url.endsWith("/getFile")).corpo.file_id).toBe("foto-1280");
    const partes = geminis()[0].corpo.contents[0].parts;
    expect(partes.some((p) => p.text === "Legenda da foto: nota da distribuidora")).toBe(true);
    expect(partes.at(-1).inlineData.mimeType).toBe("image/jpeg");
    expect(enviadas()[0].text).toMatch(/Compras: Tinta 60g 2 x R\$\s28,00/);
  });

  it("pede pouco raciocínio: Gemini 3 com thinkingLevel low, Gemini 2.5 Flash com orçamento 0 (Issue #76)", async () => {
    await handler(post({ text: "aluguel 900" }), resFalso());
    expect(geminis()[0].corpo.generationConfig.thinkingConfig).toEqual({ thinkingLevel: "low" });
    chamadas = [];
    vi.stubEnv("GEMINI_MODEL", "gemini-2.5-flash");
    await handler(post({ text: "aluguel 900" }), resFalso());
    expect(geminis()[0].url).toContain("models/gemini-2.5-flash:generateContent");
    expect(geminis()[0].corpo.generationConfig.thinkingConfig).toEqual({ thinkingBudget: 0 });
  });

  it("modelo recusa a configuração de raciocínio: repete o mesmo modelo sem ela", async () => {
    geminiStatus = [[400, "thinking_level is not supported by this model.", "INVALID_ARGUMENT"]];
    await handler(post({ text: "aluguel 900" }), resFalso());
    const [primeira, segunda] = geminis();
    expect(segunda.url).toBe(primeira.url);
    expect(primeira.corpo.generationConfig.thinkingConfig).toBeDefined();
    expect(segunda.corpo.generationConfig.thinkingConfig).toBeUndefined();
    expect(enviadas()[0].reply_markup).toBeDefined();
  });

  it("modelo indisponível: tenta o próximo da lista", async () => {
    geminiStatus = [404];
    await handler(post({ text: "aluguel 900" }), resFalso());
    const urls = geminis().map((c) => c.url);
    expect(urls[0]).toContain("gemini-3.6-flash");
    expect(urls[1]).toContain("gemini-3.5-flash:");
    expect(enviadas()[0].reply_markup).toBeDefined();
  });

  it("sobrecarga (503): tenta o mesmo modelo de novo e depois o próximo, até um responder", async () => {
    vi.stubEnv("GEMINI_MODEL", "gemini-flash-latest");
    geminiStatus = [
      [503, "The model is overloaded.", "UNAVAILABLE"],
      [503, "The model is overloaded.", "UNAVAILABLE"],
    ];
    await handler(post({ text: "aluguel 900" }), resFalso());
    const urls = geminis().map((c) => c.url);
    expect(urls[0]).toContain("gemini-flash-latest");
    expect(urls[1]).toContain("gemini-flash-latest");
    expect(urls[2]).toContain("gemini-3.6-flash");
    expect(enviadas()[0].reply_markup).toBeDefined();
  }, 10000);

  it("IA fora do ar em todos os modelos: aviso de sobrecarga, sem botão, e o Telegram recebe 200", async () => {
    geminiStatus = Array(7).fill([503, "The model is overloaded.", "UNAVAILABLE"]);
    const res = resFalso();
    await handler(post({ text: "aluguel 900" }), res);
    expect(res.statusCode).toBe(200);
    expect(enviadas()[0].text).toMatch(/sobrecarregada/);
    expect(enviadas()[0].reply_markup).toBeUndefined();
  });

  it("chave inválida (400 do Google): não tenta outros modelos e avisa para conferir a chave", async () => {
    geminiStatus = [[400, "API key not valid. Please pass a valid API key.", "INVALID_ARGUMENT"]];
    await handler(post({ text: "aluguel 900" }), resFalso());
    expect(geminis()).toHaveLength(1);
    expect(enviadas()[0].text).toMatch(/chave da IA não foi aceita/);
  });

  it("chave no formato novo (AQ.) recusada com 401: avisa da chave e não mostra a chave no diagnóstico", async () => {
    geminiStatus = [[401, "Request had invalid authentication credentials. AQ.Ab8RN6exemploexemplo", "UNAUTHENTICATED"]];
    await handler(post({ text: "aluguel 900" }), resFalso());
    expect(enviadas()[0].text).toMatch(/chave da IA não foi aceita/);
    geminiStatus = [[401, "Request had invalid authentication credentials. AQ.Ab8RN6exemploexemplo", "UNAUTHENTICATED"]];
    const diag = resFalso();
    await handler(admin("diagnostico", SEGREDO), diag);
    expect(diag.corpo.erro.mensagem).toBe("Request had invalid authentication credentials. [chave]");
  });

  it("limite gratuito (429) em todos os modelos: pede para esperar um minuto", async () => {
    geminiStatus = Array(7).fill([429, "Resource has been exhausted", "RESOURCE_EXHAUSTED"]);
    await handler(post({ text: "aluguel 900" }), resFalso());
    expect(enviadas()[0].text).toMatch(/limite gratuito da IA/);
  });

  it("variáveis com espaço ou aspas sobrando funcionam", async () => {
    vi.stubEnv("GEMINI_API_KEY", '  "chave-teste"\n');
    vi.stubEnv("GEMINI_MODEL", " gemini-flash-latest ");
    await handler(post({ text: "aluguel 900" }), resFalso());
    expect(geminis()[0].headers["x-goog-api-key"]).toBe("chave-teste");
    expect(geminis()[0].url).toContain("models/gemini-flash-latest:generateContent");
  });

  it("diagnóstico: com o segredo, testa o Gemini e mostra o modelo usado ou o erro exato, sem a chave", async () => {
    const certo = resFalso();
    await handler(admin("diagnostico", SEGREDO), certo);
    expect(certo.corpo).toMatchObject({ ok: true, tokenDoRobo: true, modeloUsado: "gemini-3.6-flash" });
    expect(certo.corpo.chaveDaIA).toBe("chav… (11 caracteres)");
    expect(certo.corpo.entendeu[0]).toMatch(/Aluguel/);

    geminiStatus = [[400, "API key not valid AIzaSyEXEMPLO1234567890", "INVALID_ARGUMENT"]];
    const erro = resFalso();
    await handler(admin("diagnostico", SEGREDO), erro);
    expect(erro.corpo.ok).toBe(false);
    expect(erro.corpo.erro).toMatchObject({ http: 400, status: "INVALID_ARGUMENT" });
    expect(erro.corpo.erro.mensagem).toBe("API key not valid [chave]");

    const semSegredo = resFalso();
    await handler(admin("diagnostico", "outro"), semSegredo);
    expect(semSegredo.statusCode).toBe(404);
  });

  it("nada para lançar: devolve a observação da IA e um exemplo", async () => {
    respostaIA = { contasFixas: [], servicos: [], compras: [], observacao: "Faltou dizer os valores." };
    await handler(post({ text: "oi" }), resFalso());
    expect(enviadas()[0].text).toMatch(/^Faltou dizer os valores\./);
    expect(enviadas()[0].reply_markup).toBeUndefined();
  });

  it("/start explica o uso e o aviso de privacidade, sem chamar a IA", async () => {
    await handler(post({ text: "/start" }), resFalso());
    expect(geminis()).toHaveLength(0);
    expect(enviadas()[0].text).toMatch(/Use só dados de exemplo/);
    expect(chamadas.some((c) => c.url.endsWith("/deleteMessages"))).toBe(false);
  });

  it("/start: o exemplo da nota pede para cobrir os dados pessoais, e o aviso cita clientes, CPF e comprovantes (Issue #104)", async () => {
    await handler(post({ text: "/start" }), resFalso());
    const texto = enviadas()[0].text;
    const linhaNota = texto.split("\n").find((l) => l.includes("nota"));
    expect(linhaNota).toMatch(/nome, o CPF e o endereço de quem comprou cobertos/);
    expect(texto).toMatch(/clientes/);
    expect(texto).toMatch(/CPF, comprovantes de pagamento nem documentos com dados pessoais/);
  });

  it("/start novo apaga a conversa anterior e depois manda as boas-vindas (Issue #74)", async () => {
    await handler(post({ message_id: 150, text: "/start novo" }), resFalso());
    const metodos = chamadas.map((c) => c.url.split("/").pop());
    expect(metodos.indexOf("deleteMessages")).toBeLessThan(metodos.indexOf("sendMessage"));
    const apagar = chamadas.find((c) => c.url.endsWith("/deleteMessages")).corpo;
    expect(apagar.chat_id).toBe(42);
    expect(apagar.message_ids).toHaveLength(100);
    expect(apagar.message_ids[0]).toBe(51);
    expect(apagar.message_ids.at(-1)).toBe(150);
    expect(geminis()).toHaveLength(0);
    expect(enviadas()[0].text).toMatch(/Use só dados de exemplo/);
  });

  it("/start novo: se o Telegram recusa o lote grande, apaga só as 20 mais recentes", async () => {
    apagarOk = [false, true];
    await handler(post({ message_id: 150, text: "/start novo" }), resFalso());
    const lotes = chamadas.filter((c) => c.url.endsWith("/deleteMessages")).map((c) => c.corpo.message_ids);
    expect(lotes.map((l) => l.length)).toEqual([100, 20]);
    expect(lotes[1][0]).toBe(131);
    expect(enviadas()).toHaveLength(1);
  });

  it("teste fechado: só atende os chats permitidos", async () => {
    vi.stubEnv("TELEGRAM_CHATS_PERMITIDOS", "7, 8");
    await handler(post({ text: "aluguel 900" }), resFalso());
    expect(geminis()).toHaveLength(0);
    expect(enviadas()[0].text).toMatch(/teste fechado/);
  });

  it("segredo no endereço não vale mais: o GET só devolve a página para digitar o segredo (Issue #90, item 3)", async () => {
    for (const query of [{ configurar: SEGREDO }, { diagnostico: SEGREDO }, { configurar: "" }]) {
      const r = resFalso();
      await handler({ method: "GET", query }, r);
      expect(r.statusCode).toBe(200);
      expect(r.cabecalhos["Content-Type"]).toMatch(/text\/html/);
      expect(r.cabecalhos["Cache-Control"]).toBe("no-store");
      expect(r.corpo).toMatch(/type="password"/);
      expect(r.corpo).not.toContain(SEGREDO);
    }
    expect(chamadas.some((c) => c.url.endsWith("/setWebhook"))).toBe(false);
    expect(geminis()).toHaveLength(0);
    const nada = resFalso();
    await handler({ method: "GET", query: {} }, nada);
    expect(nada.statusCode).toBe(404);
    const acaoInvalida = resFalso();
    await handler(admin("apagar-tudo", SEGREDO), acaoInvalida);
    expect(acaoInvalida.statusCode).toBe(404);
  });

  it("link de configuração: com o segredo, liga o webhook com o mesmo segredo; sem ele, 404", async () => {
    const errado = resFalso();
    await handler(admin("configurar", "outro"), errado);
    expect(errado.statusCode).toBe(404);
    const certo = resFalso();
    await handler(admin("configurar", SEGREDO), certo);
    const webhook = chamadas.find((c) => c.url.endsWith("/setWebhook"));
    expect(webhook.corpo).toMatchObject({
      url: "https://precojustofinal.vercel.app/api/telegram",
      secret_token: SEGREDO,
      allowed_updates: ["message"],
    });
    expect(chamadas.some((c) => c.url.endsWith("/setMyCommands"))).toBe(true);
    expect(certo.corpo.ok).toBe(true);
  });
});

// Issue #90, item 1: limite de mensagens por dia, guardado no Supabase só como código da conversa.
describe("robô do Telegram: limite de mensagens por dia (Issue #90, item 1)", () => {
  const URL_SUPABASE = "https://exemplo.supabase.co";
  const ligarContador = (limite) => {
    vi.stubEnv("SUPABASE_URL", `${URL_SUPABASE}/`);
    vi.stubEnv("SUPABASE_SECRET_KEY", "sb_secret_teste");
    if (limite !== undefined) vi.stubEnv("LIMITE_MENSAGENS_DIA", String(limite));
  };
  const contagens = () => chamadas.filter((c) => c.url.includes("supabase.co"));

  it("sem as variáveis do Supabase o contador fica desligado e o robô responde normalmente", async () => {
    await handler(post({ text: "aluguel 900" }), resFalso());
    expect(contagens()).toHaveLength(0);
    expect(geminis()).toHaveLength(1);
  });

  it("dentro do limite: conta a mensagem com o código da conversa e chama a IA", async () => {
    ligarContador();
    supabase.push(20);
    await handler(post({ text: "aluguel 900" }), resFalso());
    const [conta] = contagens();
    expect(conta.url).toBe(`${URL_SUPABASE}/rest/v1/rpc/contar_mensagem`);
    expect(conta.headers.apikey).toBe("sb_secret_teste");
    expect(conta.headers.Authorization).toBeUndefined();
    expect(conta.corpo.p_conversa).toMatch(/^[0-9a-f]{64}$/);
    expect(conta.corpo.p_conversa).toBe(codigoConversa(42, SEGREDO));
    expect(JSON.stringify(conta.corpo)).not.toContain("aluguel");
    expect(conta.corpo.p_dia).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(geminis()).toHaveLength(1);
  });

  it("passou do limite: avisa até amanhã e não chama a IA", async () => {
    ligarContador();
    supabase.push(21);
    await handler(post({ text: "aluguel 900" }), resFalso());
    expect(geminis()).toHaveLength(0);
    const [msg] = enviadas();
    expect(msg.text).toContain("limite de 20 mensagens por hoje");
    expect(msg.text).toContain("Amanhã o robô volta a responder");
  });

  it("o limite pode ser mudado pela variável LIMITE_MENSAGENS_DIA", async () => {
    ligarContador(5);
    supabase.push(6);
    await handler(post({ text: "aluguel 900" }), resFalso());
    expect(enviadas()[0].text).toContain("limite de 5 mensagens");
    expect(geminis()).toHaveLength(0);
  });

  it("Supabase fora do ar ou recusando: o robô segue respondendo", async () => {
    ligarContador();
    supabase.push([500, { message: "erro" }], new Error("rede"));
    await handler(post({ text: "aluguel 900" }), resFalso());
    await handler(post({ text: "luz 150" }), resFalso());
    expect(contagens()).toHaveLength(2);
    expect(geminis()).toHaveLength(2);
  });

  it("chave antiga (JWT) também vai no cabeçalho Authorization", async () => {
    ligarContador();
    vi.stubEnv("SUPABASE_SECRET_KEY", "eyJhbGciOi.teste");
    await handler(post({ text: "aluguel 900" }), resFalso());
    expect(contagens()[0].headers.Authorization).toBe("Bearer eyJhbGciOi.teste");
  });

  it("/start e /ajuda não contam", async () => {
    ligarContador();
    await handler(post({ text: "/start" }), resFalso());
    await handler(post({ text: "/ajuda" }), resFalso());
    expect(contagens()).toHaveLength(0);
  });

  it("código da conversa, dia de Brasília e limite padrão", () => {
    expect(codigoConversa(42, "a")).not.toBe(codigoConversa(43, "a"));
    expect(codigoConversa(42, "a")).not.toBe(codigoConversa(42, "b"));
    expect(codigoConversa(42, "a")).not.toContain("42");
    // 02:30 UTC de 4/12 ainda é 3/12 em Brasília (UTC−3).
    expect(diaDeBrasilia(new Date("2026-12-04T02:30:00Z"))).toBe("2026-12-03");
    expect(diaDeBrasilia(new Date("2026-12-04T03:30:00Z"))).toBe("2026-12-04");
    expect(limiteDiario(undefined)).toBe(20);
    expect(limiteDiario("abc")).toBe(20);
    expect(limiteDiario("0")).toBe(20);
    expect(limiteDiario("30")).toBe(30);
  });
});
