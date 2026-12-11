// Issue #109: margem do produto de revenda com o imposto do Anexo I e a venda prevista
// na DRE do Painel. Exemplo: Simples com R$ 90 mil em 12 meses (Anexo I, 4%) e sem formas
// de pagamento preenchidas (sem taxa média).
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { esperarAnimacoes, primeiroAcesso } from "./ajuda.js";

const reais = (valor) => new RegExp(`R\\$\\s${valor.replace(/\./g, "\\.")}`);
const visivel = (page, texto) => page.getByText(texto).filter({ visible: true }).first();
const irPara = (page, aba) => page.getByRole("button", { name: aba }).first().click();
const campoApos = (page, rotulo) => page.locator(`xpath=//*[normalize-space(text())='${rotulo}']/following::input[1]`);

async function digitar(campo, valor) {
  await campo.click();
  await campo.press("Control+a");
  await campo.pressSequentially(valor);
}

async function cadastrarPomada(page) {
  await primeiroAcesso(page);
  await irPara(page, "Estoque");
  await page.getByRole("button", { name: "novo produto" }).click();
  await page.getByPlaceholder("ex: Pomada modeladora").fill("Pomada de teste");
  await digitar(campoApos(page, "Custo de aquisição"), "20");
  await digitar(campoApos(page, "Preço de venda"), "50");
  await digitar(campoApos(page, "Vendas por mês (estimativa)"), "10");
}

test("Estoque: a margem do produto desconta o imposto do Anexo I", async ({ page }) => {
  await cadastrarPomada(page);
  await expect(visivel(page, /Margem bruta \(preço − custo\): R\$\s30,00 \(60,0%\)/)).toBeVisible();
  await expect(visivel(page, /Depois do imposto e da taxa: R\$\s28,00 \(56,0%\)/)).toBeVisible();
  await expect(visivel(page, /Anexo I \(comércio\): 4,00%/)).toBeVisible();
  await expect(visivel(page, /Informe as formas de pagamento no Negócio/)).toBeVisible();
  await page.getByRole("button", { name: "Salvar produto" }).click();
  await expect(visivel(page, "descontados imposto e taxa")).toBeVisible();
  await expect(visivel(page, /Previsão: 10 por mês, com R\$\s280,00 de margem no mês/)).toBeVisible();
  await expect(visivel(page, /Vendas previstas no mês: R\$\s500,00 de receita e R\$\s280,00 de margem/)).toBeVisible();
});

test("Painel: a venda prevista de produtos entra na DRE e nas horas paradas", async ({ page }) => {
  await cadastrarPomada(page);
  await page.getByRole("button", { name: "Salvar produto" }).click();
  await irPara(page, "Painel");
  await expect(visivel(page, "de produtos (revenda)")).toBeVisible();
  await expect(visivel(page, "dos quais, custo dos produtos vendidos")).toBeVisible();
  const cartao = page.getByRole("region", { name: /Agenda e horas paradas/ });
  await expect(cartao).toContainText(reais("280,00")); // margem dos produtos
  await expect(cartao).toContainText(reais("606,06")); // R$ 326,06 + R$ 280,00
});

for (const tema of ["light", "dark"]) {
  test(`formulário do produto sem violações de acessibilidade (tema ${tema === "light" ? "claro" : "escuro"})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: tema });
    await cadastrarPomada(page);
    await page.waitForTimeout(600);
    await esperarAnimacoes(page);
    const r = await new AxeBuilder({ page })
      .include("main")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .exclude("[data-logotipo]")
      .analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
  });
}
