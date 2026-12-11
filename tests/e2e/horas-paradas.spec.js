// Issue #81: capacidade prática como base do preço, custo das horas paradas na DRE e
// o preço da agenda de hoje como alerta (nunca como preço sugerido).
import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import * as XLSX from "xlsx";
import { esperarAnimacoes, primeiroAcesso } from "./ajuda.js";

const reais = (valor) => new RegExp(`R\\$\\s${valor.replace(/\./g, "\\.")}`);
const visivel = (page, texto) => page.getByText(texto).filter({ visible: true }).first();
const irPara = (page, aba) => page.getByRole("button", { name: aba }).first().click();
const FOTOS = process.env.FOTOS_81;
const foto = async (page, nome, testInfo) => {
  if (FOTOS) await page.screenshot({ path: `${FOTOS}/${testInfo.project.name}-${nome}.png`, fullPage: true });
};

test.beforeEach(async ({ page }) => {
  const erros = [];
  page.on("pageerror", (e) => erros.push(e.message));
  page.erros = erros;
});
test.afterEach(async ({ page }) => {
  expect(page.erros, "erros de JavaScript na página").toEqual([]);
});

test("exemplo: Painel mostra 160 h de 416 h e R$ 2.190,77 de horas paradas, que fecham com a DRE", async ({ page }, testInfo) => {
  await primeiroAcesso(page);
  await irPara(page, "Painel");
  const cartao = page.getByRole("region", { name: /Agenda e horas paradas/ });
  await expect(cartao).toBeVisible();
  await expect(cartao).toContainText(/160 h de 416 h \(38%/);
  await expect(cartao).toContainText(reais("2.190,77"));
  await expect(cartao).toContainText(reais("2.516,83")); // lucro dos serviços antes das horas paradas
  await expect(cartao).toContainText(reais("326,06")); // resultado da DRE
  await expect(cartao).toContainText(reais("22,25")); // custo fixo por hora só com a agenda
  await expect(visivel(page, "dos quais, custo das horas paradas (256 h)")).toBeVisible();
  await expect(visivel(page, /O mês fecha com 3,2% da receita/)).toBeVisible();
  await foto(page, "painel", testInfo);

  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Baixar Excel" }).click()]);
  const wb = XLSX.read(readFileSync(await download.path()));
  const indicadores = Object.fromEntries(XLSX.utils.sheet_to_json(wb.Sheets.Indicadores, { header: 1 }));
  expect(indicadores["Horas da agenda planejada (horas/mês)"]).toBe(160);
  expect(indicadores["Custo das horas paradas (R$/mês)"]).toBeCloseTo(2190.77, 2);
  const dre = XLSX.utils.sheet_to_json(wb.Sheets["DRE Gerencial"], { header: 1 });
  expect(dre.some((l) => String(l[0]).includes("custo das horas paradas") && Math.abs(l[1] + 2190.77) < 0.01)).toBe(true);
});

test("Calculadora: o preço da agenda de hoje aparece só como alerta", async ({ page }, testInfo) => {
  await primeiroAcesso(page);
  await irPara(page, "Calculadora");
  await page.getByRole("button", { name: "Editar Escova" }).first().click();
  const alerta = page.getByRole("note").filter({ hasText: "Com a agenda de hoje" });
  await expect(alerta).toBeVisible();
  await expect(alerta).toContainText(reais("88,19"));
  await expect(alerta).toContainText(reais("50,16"));
  await expect(visivel(page, "antes das horas paradas")).toBeVisible();
  await foto(page, "calculadora", testInfo);
});

test("Negócio: 15% de tempo não produtivo vira a base do preço", async ({ page }, testInfo) => {
  await primeiroAcesso(page);
  await irPara(page, "Negócio");
  await page.getByRole("button", { name: /^Capacidade produtiva/ }).click();
  const campo = page.locator("xpath=//span[starts-with(normalize-space(.),'Tempo em que não dá para atender')]/ancestor::label[1]//input");
  await campo.fill("15");
  await expect(visivel(page, /Capacidade prática: 353,6 h\/mês/)).toBeVisible();
  await foto(page, "negocio", testInfo);
  await irPara(page, "Calculadora");
  await expect(visivel(page, reais("54,36"))).toBeVisible(); // escova sobre 353,6 h
  await irPara(page, "Painel");
  await expect(visivel(page, "dos quais, custo das horas paradas (193,6 h)")).toBeVisible();
  await foto(page, "painel-15", testInfo);
});

test("modo simples: as horas paradas numa frase, sem a DRE", async ({ page }) => {
  await primeiroAcesso(page);
  await page.getByRole("button", { name: "Tema e modo do app" }).click();
  await page.getByRole("button", { name: "Simples", exact: true }).click();
  await irPara(page, "Painel");
  await expect(visivel(page, /Sua agenda usa 38% das horas do mês/)).toBeVisible();
  await expect(visivel(page, reais("2.190,77"))).toBeVisible();
  await expect(page.getByRole("region", { name: /Agenda e horas paradas/ })).toHaveCount(0);
});

// O alerta da Calculadora só aparece editando um serviço; a verificação geral de
// acessibilidade não passa por ele.
for (const tema of ["light", "dark"]) {
  test(`alerta da agenda e campo novo sem violações de acessibilidade (tema ${tema === "light" ? "claro" : "escuro"})`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: tema });
    await primeiroAcesso(page);
    await irPara(page, "Calculadora");
    await page.getByRole("button", { name: "Editar Escova" }).first().click();
    await expect(page.getByRole("note").filter({ hasText: "Com a agenda de hoje" })).toBeVisible();
    await irPara(page, "Negócio");
    await page.getByRole("button", { name: /^Capacidade produtiva/ }).click();
    await page
      .locator("xpath=//span[starts-with(normalize-space(.),'Tempo em que não dá para atender')]/ancestor::label[1]//input")
      .fill("15");
    await irPara(page, "Calculadora");
    await page.waitForTimeout(500);
    // Na Calculadora, só o alerta: o formulário de edição tem violações antigas,
    // registradas em Issue própria.
    for (const [tela, alvo] of [
      ["Calculadora", '[role="note"]'],
      ["Negócio", "main"],
    ]) {
      await irPara(page, tela);
      await page.waitForTimeout(500);
      await esperarAnimacoes(page);
      const r = await new AxeBuilder({ page })
        .include(alvo)
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .exclude("[data-logotipo]")
        .analyze();
      const resumo = r.violations.map((v) => `${v.id}: ${v.help} → ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`);
      expect(resumo, `violações em ${tela}`).toEqual([]);
    }
  });
}
