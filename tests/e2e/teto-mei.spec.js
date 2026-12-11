// Issue #103: teto do MEI por ano (LC 238/2026). O relógio da página é fixado para
// que o ano do teto não dependa do dia em que o teste roda.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { esperarAnimacoes, primeiroAcesso } from "./ajuda.js";

const visivel = (page, texto) => page.getByText(texto).filter({ visible: true }).first();
const irPara = (page, aba) => page.getByRole("button", { name: aba }).first().click();
const avisoMei = (page) => page.getByRole("note").filter({ hasText: /teto do MEI/i });

async function exemploComoMei(page, data) {
  await page.clock.setFixedTime(new Date(data));
  await primeiroAcesso(page);
  await irPara(page, "Negócio");
  await page.getByRole("button", { name: /^Regime tributário/ }).click();
  await page.getByRole("button", { name: "MEI", exact: true }).click();
}

test("Simples Nacional não mostra o aviso do teto do MEI", async ({ page }) => {
  await primeiroAcesso(page);
  await irPara(page, "Painel");
  await expect(visivel(page, "DRE gerencial do mês")).toBeVisible();
  await expect(avisoMei(page)).toHaveCount(0);
});

test("2026: o exemplo como MEI passa do teto de R$ 81 mil, mas caberia no de 2027", async ({ page }) => {
  await exemploComoMei(page, "2026-12-02T12:00:00-03:00");
  await expect(visivel(page, /Teto do MEI em 2026: R\$\s81\.000,00 por ano/)).toBeVisible();
  await expect(visivel(page, /Em 2027, R\$\s110\.000,00/)).toBeVisible();
  await irPara(page, "Painel");
  const aviso = avisoMei(page);
  await expect(aviso).toContainText("Acima do teto do MEI");
  await expect(aviso).toContainText(/R\$\s103\.549,45 no ano, 128% do teto de 2026/);
  await expect(aviso).toContainText("esse faturamento caberia nele");
  await expect(aviso).toContainText("cadastre a previsão de vendas no Estoque");
});

test("2027: o mesmo faturamento fica perto do teto de R$ 110 mil", async ({ page }) => {
  await exemploComoMei(page, "2027-03-10T12:00:00-03:00");
  await expect(visivel(page, /Teto do MEI em 2027: R\$\s110\.000,00 por ano/)).toBeVisible();
  await irPara(page, "Painel");
  const aviso = avisoMei(page);
  await expect(aviso).toContainText("Perto do teto do MEI");
  await expect(aviso).toContainText(/94% do teto de 2027/);
  await expect(aviso).toContainText(/Em 2028, o teto passa a R\$\s140\.000,00/);
});

for (const tema of ["light", "dark"]) {
  test(`aviso do teto sem violações de acessibilidade (tema ${tema === "light" ? "claro" : "escuro"})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: tema });
    await exemploComoMei(page, "2026-12-02T12:00:00-03:00");
    await irPara(page, "Painel");
    await expect(avisoMei(page)).toBeVisible();
    await page.waitForTimeout(600); // fim da animação de entrada (opacidade parcial reprova o contraste)
    await esperarAnimacoes(page);
    const r = await new AxeBuilder({ page }).include('[role="note"]').withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
  });
}
