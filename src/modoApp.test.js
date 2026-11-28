import { describe, expect, it } from "vitest";
import { abaVisivel, lerModo, MODOS } from "./modoApp.js";

describe("modo do app (Bloco 23)", () => {
  it("só fica no simples quem escolheu o simples; o resto (inclusive quem nunca escolheu) fica no completo", () => {
    expect(lerModo("simples")).toBe("simples");
    expect(lerModo("completo")).toBe("completo");
    expect(lerModo(null)).toBe("completo");
    expect(lerModo(undefined)).toBe("completo");
    expect(lerModo("qualquer coisa")).toBe("completo");
  });

  it("o simples mostra Negócio, Calculadora, Painel e FAQ; esconde Estoque e Observatório", () => {
    for (const aba of ["negocio", "calculadora", "painel", "faq"]) expect(abaVisivel(aba, true)).toBe(true);
    for (const aba of ["estoque", "observatorio"]) expect(abaVisivel(aba, true)).toBe(false);
  });

  it("o completo mostra todas as abas", () => {
    for (const aba of ["negocio", "calculadora", "painel", "estoque", "observatorio", "faq"]) expect(abaVisivel(aba, false)).toBe(true);
  });

  it("os dois modos têm rótulo e descrição para o cadastro e o menu", () => {
    expect(MODOS.map((m) => m.id)).toEqual(["simples", "completo"]);
    for (const m of MODOS) {
      expect(m.label.length).toBeGreaterThan(0);
      expect(m.descricao.length).toBeGreaterThan(0);
    }
  });
});
