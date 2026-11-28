// Fluxo principal do app no navegador: primeiro acesso, dados de exemplo e
// cada aba abrindo sem erro e sem rolagem para o lado.

import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import * as XLSX from "xlsx";
import { primeiroAcesso } from "./ajuda.js";

// Valores em reais saem com espaço não separável (R$ 1,00); \s cobre os dois.
const reais = (valor) => new RegExp(`R\\$\\s${valor.replace(/\./g, "\\.")}`);
const visivel = (page, texto) => page.getByText(texto).filter({ visible: true }).first();

const irPara = (page, aba) => page.getByRole("button", { name: aba }).first().click();

async function semRolagemLateral(page) {
  const sobra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(sobra).toBeLessThanOrEqual(0);
}

test.beforeEach(async ({ page }) => {
  const erros = [];
  page.on("pageerror", (e) => erros.push(e.message));
  page.erros = erros;
});

test.afterEach(async ({ page }) => {
  expect(page.erros, "erros de JavaScript na página").toEqual([]);
});

test("exemplo carregado: Painel mostra o DRE e os pontos de equilíbrio certos", async ({ page }) => {
  await primeiroAcesso(page);
  await irPara(page, "Painel");
  await expect(visivel(page, reais("10.067,31"))).toBeVisible(); // receita bruta
  await expect(visivel(page, reais("326,06"))).toBeVisible(); // resultado operacional
  await expect(visivel(page, reais("9.222,62"))).toBeVisible(); // ponto de equilíbrio contábil
  await semRolagemLateral(page);

  // Bloco 18: o Excel é carregado só no clique e o relatório sai com as abas certas.
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Baixar Excel" }).click()]);
  expect(download.suggestedFilename()).toMatch(/^preco-justo-relatorio-\d{4}-\d{2}-\d{2}\.xlsx$/);
  const wb = XLSX.read(readFileSync(await download.path()));
  expect(wb.SheetNames).toEqual(expect.arrayContaining(["DRE Gerencial", "Indicadores", "Serviços", "Fluxo de Caixa 12m"]));
  const indicadores = XLSX.utils.sheet_to_json(wb.Sheets.Indicadores, { header: 1 });
  expect(indicadores[1][1]).toBeCloseTo(9222.62, 2); // ponto de equilíbrio contábil, igual à tela
});

test("todas as abas abrem sem erro e sem rolagem lateral", async ({ page }) => {
  await primeiroAcesso(page);
  for (const aba of ["Negócio", "Calculadora", "Painel", "Estoque", /Observat/, "FAQ"]) {
    await irPara(page, aba);
    await page.waitForTimeout(600);
    await semRolagemLateral(page);
  }
});

test("Calculadora: serviço salvo do exemplo mantém o preço", async ({ page }) => {
  await primeiroAcesso(page);
  await irPara(page, "Calculadora");
  // Progressiva ≈ R$ 200, coloração ≈ R$ 120 e escova ≈ R$ 50 (Bloco 23).
  await expect(page.getByText("Progressiva").first()).toBeVisible();
  await expect(visivel(page, reais("199,09"))).toBeVisible();
});

test("Observatório: o mapa carrega e a comparação aparece com um preço anotado", async ({ page }) => {
  await primeiroAcesso(page);
  await irPara(page, /Observat/);
  const mapa = page.locator(".mapa-concorrencia.leaflet-container");
  await expect(mapa).toBeVisible();
  await expect(page.locator(".leaflet-control-attribution")).toContainText("OpenStreetMap");
  await page.getByRole("button", { name: "Adicionar concorrente sem marcar no mapa" }).click();
  await page.getByPlaceholder("ex.: Barbearia do Zé").fill("Barbearia Teste");
  await page.getByRole("button", { name: "Salvar concorrente" }).click();
  await page.getByRole("button", { name: "anotar preço" }).click();
  await page.getByRole("combobox").filter({ hasText: "Progressiva" }).first().selectOption({ label: "Progressiva" });
  const preco = page.locator("xpath=//span[normalize-space(.)='Preço cobrado']/ancestor::label[1]//input");
  await preco.fill("220");
  await page.getByRole("button", { name: "Salvar preço" }).click();
  await expect(visivel(page, /abaixo da mediana de 1 concorrente: R\$\s220,00/)).toBeVisible();
  await expect(visivel(page, /Seu piso, sem lucro, é R\$\s117,50/)).toBeVisible();

  // Bloco 10: planilha do Observatório
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Baixar planilha (Excel)" }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^preco-justo-observatorio-\d{4}-\d{2}-\d{2}\.xlsx$/);
  const wb = XLSX.read(readFileSync(await download.path()));
  expect(wb.SheetNames).toEqual(["Sobre", "Concorrentes", "Preços anotados", "Comparação de preços"]);
  const comparacao = XLSX.utils.sheet_to_json(wb.Sheets["Comparação de preços"], { header: 1 });
  expect(comparacao[1].slice(0, 2)).toEqual(["Feira de Santana", "Progressiva"]);
  expect(comparacao[1][6]).toBe(220); // mediana
  expect(comparacao[1][9]).toBe("abaixo do concorrente");
});
