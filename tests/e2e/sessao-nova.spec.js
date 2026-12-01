// Issues #74 e #80: o QR code dos testes abre /?novo. Num aparelho com dados de
// um negócio, o app pergunta antes de apagar; /?novo=demo apaga sem perguntar.
import { expect, test } from "@playwright/test";
import { aceitarTermos, primeiroAcesso } from "./ajuda.js";

const pergunta = (page) => page.getByRole("dialog", { name: "Começar do zero?" });

test('/?novo com dados: "Manter meus dados" não apaga nada e não pergunta de novo', async ({ page }) => {
  await primeiroAcesso(page);
  await expect(page.getByText("Salão da Maria").first()).toBeVisible();

  await page.goto("/?novo");
  await expect(pergunta(page)).toBeVisible();
  await expect(page).not.toHaveURL(/novo/);
  await page.getByRole("button", { name: "Manter meus dados" }).click();
  await expect(pergunta(page)).toBeHidden();
  await expect(page.getByText("Salão da Maria").first()).toBeVisible();

  await page.reload();
  await page.waitForTimeout(1000);
  await expect(pergunta(page)).toBeHidden();
  await expect(page.getByText("Salão da Maria").first()).toBeVisible();
});

test('/?novo com dados: "Apagar e começar do zero" abre o app vazio', async ({ page }) => {
  await primeiroAcesso(page);
  await page.goto("/?novo");
  await page.getByRole("button", { name: "Apagar e começar do zero" }).click();
  await aceitarTermos(page);
  await expect(page.locator("input").nth(0)).toHaveValue("");
  await expect(page.getByText("Salão da Maria")).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole("dialog", { name: "Antes de começar" })).toBeHidden();
});

test("/?novo=demo apaga o teste anterior sem perguntar", async ({ page }) => {
  await primeiroAcesso(page);
  await page.goto("/?novo=demo");
  await aceitarTermos(page);
  await expect(page).not.toHaveURL(/novo/);
  await expect(pergunta(page)).toHaveCount(0);
  await expect(page.locator("input").nth(0)).toHaveValue("");
  await expect(page.getByText("Salão da Maria")).toHaveCount(0);
});
