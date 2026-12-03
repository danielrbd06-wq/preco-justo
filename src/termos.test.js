import { describe, expect, it } from "vitest";
import {
  AVISO_ASSISTENTE,
  CHAVE_ACEITE,
  CHAVE_AVISO_ASSISTENTE,
  CONTATO_PRIVACIDADE,
  chavesDoApp,
  DOCUMENTOS_LEGAIS,
  lerAceite,
  montarAceite,
  RESUMO_ACEITE,
  VERSAO_TERMOS,
} from "./termos.js";

describe("aceite dos termos", () => {
  it("ida e volta: o aceite gravado é lido de volta", () => {
    const texto = montarAceite({ agora: new Date("2026-10-16T13:00:00Z") });
    expect(lerAceite(texto)).toEqual({ versao: VERSAO_TERMOS, aceitoEm: "2026-10-16T13:00:00.000Z" });
  });
  it("versão nova dos textos pede o aceite de novo", () => {
    const antigo = montarAceite({ versao: "0.0" });
    expect(lerAceite(antigo)).toBeNull();
    expect(lerAceite(montarAceite({ versao: "0.2" }), "0.2")).not.toBeNull();
  });
  it.each([
    [null],
    [""],
    ["texto qualquer"],
    ["[]"],
    ["null"],
    [JSON.stringify({ versao: VERSAO_TERMOS })],
    [JSON.stringify({ versao: VERSAO_TERMOS, aceitoEm: "ontem" })],
  ])("registro ausente ou corrompido conta como não aceito (%#)", (texto) => {
    expect(lerAceite(texto)).toBeNull();
  });
  it("o registro fica fora do espaço de dados que vai para a cópia de segurança", () => {
    expect(CHAVE_ACEITE.startsWith("preco-justo:cache-local:")).toBe(false);
  });
});

describe("apagar todos os dados", () => {
  it("só remove as chaves do app", () => {
    const todas = ["preco-justo:cache-local:negocio:config", "preco-justo:aceite-termos", "outro-app:x", "tema", null];
    expect(chavesDoApp(todas)).toEqual(["preco-justo:cache-local:negocio:config", "preco-justo:aceite-termos"]);
    expect(chavesDoApp(undefined)).toEqual([]);
  });
});

describe("textos legais", () => {
  const secoes = Object.values(DOCUMENTOS_LEGAIS).flatMap((d) => d.secoes);
  it("toda seção tem título e texto", () => {
    expect(secoes.length).toBeGreaterThan(10);
    for (const s of secoes) {
      expect(s.titulo).toBeTruthy();
      expect(s.paragrafos.length).toBeGreaterThan(0);
    }
  });
  it("nenhuma marcação de rascunho ([a definir], [revisão jurídica]) aparece para o usuário", () => {
    const tudo = [...RESUMO_ACEITE, ...secoes.flatMap((s) => [s.titulo, ...s.paragrafos, ...(s.itens || []), ...(s.depois || [])])].join(
      " ",
    );
    expect(tudo).not.toMatch(/[[\]]/);
  });
  it("o canal de contato aparece nos Termos e no Aviso de Privacidade", () => {
    expect(CONTATO_PRIVACIDADE).toMatch(/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/);
    for (const doc of Object.values(DOCUMENTOS_LEGAIS)) {
      const texto = doc.secoes.flatMap((s) => [...s.paragrafos, ...(s.depois || [])]).join(" ");
      expect(texto).toContain(CONTATO_PRIVACIDADE);
    }
  });
});

describe("assistente do Telegram nos textos legais (Issue #82)", () => {
  const texto = (doc) =>
    DOCUMENTOS_LEGAIS[doc].secoes.flatMap((s) => [s.titulo, ...s.paragrafos, ...(s.itens || []), ...(s.depois || [])]).join(" ");
  it("o Aviso de Privacidade tem uma seção do assistente com Telegram, Vercel e Google", () => {
    const secao = DOCUMENTOS_LEGAIS.privacidade.secoes.find((s) => s.titulo.includes("Assistente do Telegram"));
    expect(secao).toBeTruthy();
    const conteudo = [...secao.paragrafos, ...secao.itens, ...secao.depois].join(" ");
    for (const servico of ["Telegram", "Vercel", "Google", "faixa gratuita", "dados de exemplo", "transferência internacional"]) {
      expect(conteudo).toContain(servico);
    }
  });
  it("os Termos e o resumo do aceite citam o assistente", () => {
    expect(texto("termos")).toContain("assistente opcional no Telegram");
    expect(RESUMO_ACEITE[0]).toContain("assistente do Telegram");
  });
  it("as seções do Aviso seguem numeradas de 1 a 9", () => {
    const numeros = DOCUMENTOS_LEGAIS.privacidade.secoes.map((s) => Number.parseInt(s.titulo, 10));
    expect(numeros).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });
  it("o aviso do primeiro lançamento fica fora do espaço de dados e fala dos três serviços", () => {
    expect(CHAVE_AVISO_ASSISTENTE.startsWith("preco-justo:cache-local:")).toBe(false);
    expect(chavesDoApp([CHAVE_AVISO_ASSISTENTE])).toEqual([CHAVE_AVISO_ASSISTENTE]);
    for (const servico of ["Telegram", "Vercel", "Google"]) expect(AVISO_ASSISTENTE).toContain(servico);
  });
});

describe("serviços externos", () => {
  // O Aviso de Privacidade lista quem recebe dados técnicos de acesso. Se o código
  // passar a chamar outro endereço, este teste falha: atualize o aviso (e a versão).
  const DECLARADOS = new Set([
    "tile.openstreetmap.org", // imagens do mapa (Aviso, item 3)
    "www.openstreetmap.org", // só link de atribuição, aberto se a pessoa clicar
    "www.w3.org", // namespace de SVG, não é acessado
    "precojustofinal.vercel.app", // o próprio site: endereço absoluto exigido pela prévia do link (Open Graph)
    "t.me", // link do robô no Telegram (Aviso, item 4), só abre se a pessoa tocar (Issue #106)
  ]);
  it("o código só acessa os serviços declarados no Aviso de Privacidade", async () => {
    const { readdirSync, readFileSync } = await import("node:fs");
    const arquivos = [
      ...readdirSync("src")
        .filter((f) => /\.(jsx?|css)$/.test(f) && !f.includes(".test."))
        .map((f) => `src/${f}`),
      "index.html",
    ];
    const hosts = new Set();
    for (const arq of arquivos) {
      for (const m of readFileSync(arq, "utf8").matchAll(/https?:\/\/([a-z0-9.-]+)/gi)) hosts.add(m[1].toLowerCase());
    }
    expect([...hosts].filter((h) => !DECLARADOS.has(h))).toEqual([]);
  });
});
