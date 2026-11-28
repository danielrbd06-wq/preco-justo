import { describe, expect, it } from "vitest";
import { custosVariaveisIniciaisPorSegmento, SEGMENTOS, TEMPLATES_SERVICO_POR_SEGMENTO, termoEstabelecimento } from "./segmentos.js";

describe("segmentos de beleza", () => {
  it("cada segmento tem id e rótulo únicos e um ícone", () => {
    const ids = SEGMENTOS.map((s) => s.id);
    const rotulos = SEGMENTOS.map((s) => s.label);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(rotulos).size).toBe(rotulos.length);
    for (const s of SEGMENTOS) expect(s.icon).toBeTruthy();
  });

  it("os ids que já existiam continuam valendo (quem já escolheu não perde o segmento)", () => {
    const ids = SEGMENTOS.map((s) => s.id);
    for (const antigo of ["barbearia", "salao", "manicure", "estetica", "misto"]) expect(ids).toContain(antigo);
  });

  it("inclui as profissões novas: tranças, sobrancelhas e cílios, maquiagem", () => {
    const ids = SEGMENTOS.map((s) => s.id);
    expect(ids).toEqual(expect.arrayContaining(["trancas", "sobrancelhas", "maquiagem"]));
  });

  it("todo segmento tem serviços sugeridos, só com nome e categoria (nenhum valor inventado)", () => {
    for (const s of SEGMENTOS) {
      const lista = TEMPLATES_SERVICO_POR_SEGMENTO[s.id];
      expect(lista?.length, s.id).toBeGreaterThan(0);
      for (const tpl of lista) {
        expect(Object.keys(tpl).sort()).toEqual(["categoria", "nome"]);
        expect(tpl.nome.trim()).not.toBe("");
      }
      const nomes = lista.map((t) => t.nome);
      expect(new Set(nomes).size, s.id).toBe(nomes.length);
    }
  });

  it("todo segmento tem um termo para o negócio, com artigo", () => {
    for (const s of SEGMENTOS) {
      const { termo, artigo } = termoEstabelecimento(s.id);
      expect(termo).toBeTruthy();
      expect(["o", "a"]).toContain(artigo);
    }
  });

  it("os insumos sugeridos vêm sem valores, para a pessoa preencher", () => {
    for (const s of SEGMENTOS) {
      const itens = custosVariaveisIniciaisPorSegmento(s.id);
      expect(itens.length, s.id).toBeGreaterThan(0);
      for (const item of itens) {
        expect(item.valorCompra).toBe("");
        expect(["unidade", "duracao"]).toContain(item.modo);
      }
    }
  });
});
