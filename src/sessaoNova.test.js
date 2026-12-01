// Issues #74 e #80: /?novo abre o app do zero, mas pergunta antes de apagar
// quando o aparelho já tem dados de um negócio. /?novo=demo apaga direto.
import { afterEach, describe, expect, it, vi } from "vitest";
import { prepararSessaoNova, temDadosDoNegocio } from "./sessaoNova.js";

function janelaFalsa(endereco, chaves) {
  const dados = new Map(Object.entries(chaves));
  const win = {
    location: { href: endereco },
    history: {
      replaceState: (_estado, _titulo, novo) => {
        win.location.href = new URL(novo, endereco).href;
      },
    },
    localStorage: {
      get length() {
        return dados.size;
      },
      key: (i) => [...dados.keys()][i] ?? null,
      removeItem: (k) => dados.delete(k),
    },
  };
  return { win, dados };
}

const NEGOCIO = "preco-justo:cache-local:negocio:config";
const ACEITE = "preco-justo:aceite-termos";
const TEMA = "preco-justo:cache-local:preco-justo:tema";

afterEach(() => vi.unstubAllGlobals());

describe("o que conta como dados de um negócio (Issue #80)", () => {
  it("custos, serviços, fechamentos, estoque, observatório, sazonalidade e rascunhos contam", () => {
    for (const nome of [
      "negocio:config",
      "servicos:abc",
      "fechamento:2026-11",
      "produto-revenda:p1",
      "movimento-estoque:m1",
      "observatorio:concorrentes",
      "painel:sazonalidade",
      "rascunho:servico-novo",
    ]) {
      expect(temDadosDoNegocio([`preco-justo:cache-local:${nome}`])).toBe(true);
    }
  });

  it("aceite dos termos, tema, modo e data da última cópia sozinhos não contam", () => {
    expect(
      temDadosDoNegocio([
        ACEITE,
        TEMA,
        "preco-justo:cache-local:preco-justo:modo",
        "preco-justo:cache-local:app:ultima-copia",
        "outro-site:negocio:config",
      ]),
    ).toBe(false);
    expect(temDadosDoNegocio([])).toBe(false);
    expect(temDadosDoNegocio(undefined)).toBe(false);
  });
});

describe("página nova (Issues #74 e #80)", () => {
  it("?novo sem dados do negócio: tira o parâmetro e apaga só as chaves do app", async () => {
    const { win, dados } = janelaFalsa("https://precojustofinal.vercel.app/?novo&utm=qr#ajuda", {
      [ACEITE]: "v1",
      [TEMA]: "escuro",
      "outro-site": "fica",
    });
    vi.stubGlobal("window", win);
    expect(await prepararSessaoNova(win)).toBe("apagou");
    expect(win.location.href).toBe("https://precojustofinal.vercel.app/?utm=qr#ajuda");
    expect([...dados.keys()]).toEqual(["outro-site"]);
  });

  it("?novo com dados do negócio: não apaga nada, tira o parâmetro e pede confirmação", async () => {
    const { win, dados } = janelaFalsa("https://precojustofinal.vercel.app/?novo", {
      [NEGOCIO]: "{}",
      [ACEITE]: "v1",
    });
    vi.stubGlobal("window", win);
    expect(await prepararSessaoNova(win)).toBe("perguntar");
    expect(win.location.href).toBe("https://precojustofinal.vercel.app/");
    expect([...dados.keys()]).toEqual([NEGOCIO, ACEITE]);
  });

  it("?novo=demo com dados do negócio: apaga sem perguntar (celulares de demonstração)", async () => {
    const { win, dados } = janelaFalsa("https://precojustofinal.vercel.app/?novo=demo", {
      [NEGOCIO]: "{}",
      [ACEITE]: "v1",
      "outro-site": "fica",
    });
    vi.stubGlobal("window", win);
    expect(await prepararSessaoNova(win)).toBe("apagou");
    expect(win.location.href).toBe("https://precojustofinal.vercel.app/");
    expect([...dados.keys()]).toEqual(["outro-site"]);
  });

  it("sem ?novo: não mexe em nada", async () => {
    const { win, dados } = janelaFalsa("https://precojustofinal.vercel.app/#lancar=abc", {
      [NEGOCIO]: "{}",
    });
    vi.stubGlobal("window", win);
    expect(await prepararSessaoNova(win)).toBe("nenhuma");
    expect(win.location.href).toBe("https://precojustofinal.vercel.app/#lancar=abc");
    expect(dados.size).toBe(1);
  });
});
