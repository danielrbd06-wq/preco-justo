// Issue #78: atalhos no cadastro — ver o exemplo sem preencher, "Não tenho CNPJ" e pular a última parte.
import { expect, test } from "@playwright/test";
import { aceitarTermos } from "./ajuda.js";

test("ver o exemplo pronto sem preencher nada, no modo simples, e o cadastro não volta", async ({ page }) => {
  await page.goto("/");
  await aceitarTermos(page);
  await page.getByRole("button", { name: "Ver o exemplo pronto" }).click();

  await expect(page.getByText("Meus serviços")).toBeVisible();
  await expect(page.getByText("R$ 50,16").first()).toBeVisible();
  await expect(page.getByText("Salão da Maria").first()).toBeVisible();

  await page
    .getByRole("button", { name: /Painel/ })
    .first()
    .click();
  await expect(page.getByText("Seu mês em três números")).toBeVisible();

  await page.reload();
  await page
    .getByRole("button", { name: /Negócio/ })
    .first()
    .click();
  await expect(page.getByText("Vamos te conhecer rapidinho")).toHaveCount(0);
});

test("Não tenho CNPJ esconde o campo, e Pular esta parte segue para os custos fixos", async ({ page }) => {
  await page.goto("/");
  await aceitarTermos(page);
  const campos = page.locator("input");
  await campos.nth(0).fill("Ana Teste");
  await campos.nth(1).fill("Studio da Ana");
  for (const opcao of ["Manicure, Pedicure e Nail Designer", "Autônomo(a), sozinho(a)", "Simples", null]) {
    await page.getByRole("button", { name: "Continuar", exact: true }).click();
    if (opcao) await page.getByText(opcao, { exact: true }).click();
  }

  const campoCnpj = page.getByPlaceholder("00.000.000/0000-00");
  await expect(campoCnpj).toHaveCount(0);
  await page.getByRole("button", { name: "Tenho CNPJ", exact: true }).click();
  await expect(campoCnpj).toBeVisible();
  await page.getByRole("button", { name: "Não tenho CNPJ", exact: true }).click();
  await expect(campoCnpj).toHaveCount(0);
  await expect(page.getByText("o app funciona igual sem CNPJ")).toBeVisible();

  await page.getByRole("button", { name: "Pular esta parte" }).click();
  await expect(page.getByText("Vamos te conhecer rapidinho")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Carregar exemplo" })).toBeVisible();
});
