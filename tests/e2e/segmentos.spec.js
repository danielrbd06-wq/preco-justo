// Bloco 22: profissões novas no cadastro (tranças, sobrancelhas e cílios, maquiagem) e os
// serviços sugeridos de cada uma na Calculadora.
import { expect, test } from "@playwright/test";
import { aceitarTermos, primeiroAcesso } from "./ajuda.js";

const irPara = (page, aba) => page.getByRole("button", { name: aba }).first().click();

test.beforeEach(async ({ page }) => {
  const erros = [];
  page.on("pageerror", (e) => erros.push(e.message));
  page.erros = erros;
});
test.afterEach(async ({ page }) => {
  expect(page.erros, "erros de JavaScript na página").toEqual([]);
});

test("cadastro mostra as profissões novas, sem rolagem lateral", async ({ page }) => {
  await page.goto("/");
  await aceitarTermos(page);
  const campos = page.locator("input");
  await campos.nth(0).fill("Ana Teste");
  await campos.nth(1).fill("Studio da Ana");
  await page.getByRole("button", { name: "Continuar" }).click();
  for (const rotulo of [
    "Tranças e Penteados",
    "Manicure, Pedicure e Nail Designer",
    "Sobrancelhas e Cílios",
    "Maquiagem",
    "Estética e Depilação",
  ]) {
    await expect(page.getByText(rotulo, { exact: true })).toBeVisible();
  }
  const sobra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(sobra).toBeLessThanOrEqual(0);
});

test("trocar o segmento para Maquiagem muda os serviços sugeridos na Calculadora", async ({ page }) => {
  await primeiroAcesso(page);
  await irPara(page, "Negócio");
  await page.getByRole("button", { name: "Perfil do negócio" }).click();
  const segmento = page.locator("xpath=//*[normalize-space(text())='Segmento']/following::select[1]");
  await segmento.selectOption({ label: "Maquiagem" });
  await irPara(page, "Calculadora");
  await page.getByRole("button", { name: "Novo serviço" }).first().click();
  for (const servico of ["Maquiagem Social", "Maquiagem de Noiva", "Curso de Automaquiagem"]) {
    await expect(page.getByRole("button", { name: servico, exact: true })).toBeVisible();
  }
  // Escolher um nome sugerido preenche só o nome; nenhum valor vem pronto.
  await page.getByRole("button", { name: "Maquiagem de Noiva", exact: true }).click();
  const nome = page.locator("xpath=//*[normalize-space(text())='Nome do serviço']/following::input[1]");
  await expect(nome).toHaveValue("Maquiagem de Noiva");
});
