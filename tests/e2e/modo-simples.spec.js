// Bloco 23: modo simples. Escolhido no cadastro ou no menu do topo, mostra só o
// essencial (4 abas e o mês em três números) com as mesmas contas do completo.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { aceitarTermos, esperarAnimacoes, primeiroAcesso } from "./ajuda.js";

const irPara = (page, aba) => page.getByRole("button", { name: aba }).first().click();
const aba = (page, nome) => page.getByRole("button", { name: nome, exact: true });

async function cadastroNoModoSimples(page) {
  await page.goto("/");
  await aceitarTermos(page);
  const campos = page.locator("input");
  await campos.nth(0).fill("Rosa Teste");
  await campos.nth(1).fill("Salão da Rosa");
  for (const opcao of ["Salão de Cabeleireiro", "Autônomo(a), sozinho(a)", "Simples", null]) {
    await page.getByRole("button", { name: "Continuar" }).click();
    if (opcao) await page.getByText(opcao, { exact: true }).click();
  }
  await expect(page.getByText(/no modo simples/)).toBeVisible();
  await page.getByRole("button", { name: "Confirmar e ir pros custos fixos" }).click();
  await page.getByRole("button", { name: "Carregar exemplo" }).click();
}

async function semViolacoes(page, tela) {
  await page.waitForTimeout(500);
  await esperarAnimacoes(page);
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).exclude("[data-logotipo]").analyze();
  const resumo = r.violations.map((v) => `${v.id} (${v.impact}): ${v.help} → ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`);
  expect(resumo, `violações de acessibilidade em "${tela}"`).toEqual([]);
}

test.beforeEach(async ({ page }) => {
  const erros = [];
  page.on("pageerror", (e) => erros.push(e.message));
  page.erros = erros;
});
test.afterEach(async ({ page }) => {
  expect(page.erros, "erros de JavaScript na página").toEqual([]);
});

test("cadastro no modo simples: 4 abas e o Painel em três números, sem rolagem lateral", async ({ page }) => {
  await cadastroNoModoSimples(page);
  await expect(aba(page, "Painel").first()).toBeVisible();
  await expect(aba(page, "Estoque")).toHaveCount(0);
  await expect(aba(page, "Observatório")).toHaveCount(0);

  await irPara(page, "Painel");
  await expect(page.getByText("Seu mês em três números")).toBeVisible();
  await expect(page.getByText("Para não ter prejuízo")).toBeVisible();
  await expect(page.getByText("Serviços em prejuízo")).toBeVisible();
  await expect(page.getByText(/^DRE gerencial do mês/)).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Baixar Excel/ })).toHaveCount(0);
  await expect(page.getByText("Modo simples.", { exact: false })).toBeVisible();

  for (const tela of ["Negócio", "Calculadora", "Painel"]) {
    await irPara(page, tela);
    await page.waitForTimeout(400);
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(sobra, `rolagem lateral em ${tela}`).toBeLessThanOrEqual(0);
  }
});

test("o que sobra no simples é o resultado operacional do DRE no completo", async ({ page }) => {
  await cadastroNoModoSimples(page);
  await irPara(page, "Painel");
  const cartaoSobra = page.getByRole("status").filter({ hasText: /^(Sobra|Falta)/ });
  const textoSobra = await cartaoSobra.locator("p.font-num").innerText();
  const falta = (await cartaoSobra.innerText()).startsWith("Falta");

  await page.getByRole("button", { name: "Ver o modo completo" }).click();
  await expect(aba(page, "Estoque").first()).toBeVisible();
  const cartaoDre = page
    .locator("div.rounded-2xl")
    .filter({ has: page.getByText("DRE gerencial do mês") })
    .last();
  const linha = cartaoDre.locator("div.flex").filter({ hasText: "= Resultado operacional" }).last();
  const textoDre = await linha.locator("span.font-num").innerText();
  const digitos = (texto) => texto.replace(/\D/g, "");
  expect(digitos(textoSobra).length).toBeGreaterThan(0);
  expect(digitos(textoDre)).toBe(digitos(textoSobra));
  expect(textoDre.includes("-")).toBe(falta);
});

test("trocar de modo pelo menu do topo não apaga nada e fica guardado", async ({ page }) => {
  await primeiroAcesso(page);
  const cartoesServico = page.getByRole("button", { name: /^Editar / });
  await irPara(page, "Painel");
  await expect(cartoesServico).toHaveCount(3);

  await irPara(page, /Observat/);
  await page.getByRole("button", { name: "Tema e modo do app" }).click();
  await page.getByRole("button", { name: "Simples", exact: true }).click();
  // A aba aberta sumiu no simples: o app vai para a Calculadora.
  await expect(aba(page, "Observatório")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Novo serviço" }).first()).toBeVisible();
  await irPara(page, "Painel");
  await expect(cartoesServico).toHaveCount(3);

  await page.reload();
  await expect(aba(page, "Estoque")).toHaveCount(0);
  await irPara(page, "Painel");
  await expect(page.getByText("Seu mês em três números")).toBeVisible();
  await expect(cartoesServico).toHaveCount(3);

  await page.getByRole("button", { name: "Tema e modo do app" }).click();
  await page.getByRole("button", { name: "Completo", exact: true }).click();
  await expect(aba(page, "Estoque").first()).toBeVisible();
  await expect(aba(page, "Observatório").first()).toBeVisible();
  await expect(page.getByText(/^DRE gerencial do mês/)).toBeVisible();
  await expect(cartoesServico).toHaveCount(3);
});

for (const tema of ["light", "dark"]) {
  test(`acessibilidade do modo simples (tema ${tema === "light" ? "claro" : "escuro"})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: tema });
    await page.goto("/");
    await aceitarTermos(page);
    const campos = page.locator("input");
    await campos.nth(0).fill("Rosa Teste");
    await campos.nth(1).fill("Salão da Rosa");
    for (const opcao of ["Salão de Cabeleireiro", "Autônomo(a), sozinho(a)", null]) {
      await page.getByRole("button", { name: "Continuar" }).click();
      if (opcao) await page.getByText(opcao, { exact: true }).click();
    }
    await semViolacoes(page, "passo do modo no cadastro");
    await page.getByText("Simples", { exact: true }).click();
    await page.getByRole("button", { name: "Continuar" }).click();
    await page.getByRole("button", { name: "Confirmar e ir pros custos fixos" }).click();
    await page.getByRole("button", { name: "Carregar exemplo" }).click();
    await irPara(page, "Painel");
    await semViolacoes(page, "Painel no modo simples");
    await page.getByRole("button", { name: "Tema e modo do app" }).click();
    await semViolacoes(page, "menu do topo com o modo");
  });
}
