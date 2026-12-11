// Issue #106: link do robô dentro do app (FAQ), liberado só depois do aviso de privacidade.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { esperarAnimacoes, primeiroAcesso } from "./ajuda.js";

const irPara = (page, aba) => page.getByRole("button", { name: aba }).first().click();
const cartao = (page) => page.getByRole("region", { name: "Assistente no Telegram (em teste)" });

test("FAQ: o link do robô só aparece depois de marcar o aviso", async ({ page }) => {
  await primeiroAcesso(page);
  await irPara(page, "FAQ");
  const c = cartao(page);
  await c.scrollIntoViewIfNeeded();
  await expect(c).toContainText("Antes de abrir o robô");
  await expect(c).toContainText("Use só dados de exemplo");
  await expect(c.getByRole("button", { name: "Abrir o assistente no Telegram" })).toBeDisabled();
  await expect(c.getByRole("link", { name: "Abrir o assistente no Telegram" })).toHaveCount(0);

  await c.getByRole("button", { name: "Ler o Aviso de Privacidade (item 4)" }).click();
  await expect(page.getByRole("dialog")).toContainText("Assistente do Telegram");
  await page.keyboard.press("Escape");

  await c.getByLabel("Entendi como o assistente usa o que eu mando.").check();
  const link = c.getByRole("link", { name: "Abrir o assistente no Telegram" });
  await expect(link).toHaveAttribute("href", "https://t.me/precojusto_assistente_bot");
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", /noopener/);

  // A marcação vale para a versão atual dos termos: depois de recarregar, o link continua liberado.
  await page.reload();
  await page.waitForTimeout(800);
  await irPara(page, "FAQ");
  await expect(cartao(page).getByRole("link", { name: "Abrir o assistente no Telegram" })).toBeVisible();
});

for (const tema of ["light", "dark"]) {
  test(`cartão do assistente sem violações de acessibilidade (tema ${tema === "light" ? "claro" : "escuro"})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: tema });
    await primeiroAcesso(page);
    await irPara(page, "FAQ");
    const c = cartao(page);
    await c.scrollIntoViewIfNeeded();
    await c.getByLabel("Entendi como o assistente usa o que eu mando.").check();
    await page.waitForTimeout(600);
    await esperarAnimacoes(page);
    const r = await new AxeBuilder({ page })
      .include('section[aria-labelledby="assistente-titulo"]')
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
  });
}
