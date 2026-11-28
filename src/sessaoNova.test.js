// Issue #74: /?novo apaga os dados deste aparelho e abre o app do zero.
import { afterEach, describe, expect, it, vi } from "vitest";
import { prepararSessaoNova } from "./sessaoNova.js";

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

afterEach(() => vi.unstubAllGlobals());

describe("página nova para testes (Issue #74)", () => {
  it("com ?novo: tira o parâmetro do endereço e apaga só os dados do app", async () => {
    const { win, dados } = janelaFalsa("https://precojustofinal.vercel.app/?novo&utm=qr#ajuda", {
      "preco-justo:cache-local:negocio:config": "{}",
      "preco-justo:aceite": "v1",
      "outro-site": "fica",
    });
    vi.stubGlobal("window", win);
    expect(await prepararSessaoNova(win)).toBe(true);
    expect(win.location.href).toBe("https://precojustofinal.vercel.app/?utm=qr#ajuda");
    expect([...dados.keys()]).toEqual(["outro-site"]);
  });

  it("sem ?novo: não mexe em nada", async () => {
    const { win, dados } = janelaFalsa("https://precojustofinal.vercel.app/#lancar=abc", {
      "preco-justo:cache-local:negocio:config": "{}",
    });
    vi.stubGlobal("window", win);
    expect(await prepararSessaoNova(win)).toBe(false);
    expect(win.location.href).toBe("https://precojustofinal.vercel.app/#lancar=abc");
    expect(dados.size).toBe(1);
  });
});
