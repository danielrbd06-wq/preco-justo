// Issue #74: o QR code dos testes abre /?novo, que começa do zero no mesmo celular.
import { expect, test } from "@playwright/test";
import { aceitarTermos, primeiroAcesso } from "./ajuda.js";

test("/?novo apaga o teste anterior, e recarregar depois não apaga de novo", async ({ page }) => {
  await primeiroAcesso(page);
  await expect(page.getByText("Salão da Maria").first()).toBeVisible();

  await page.goto("/?novo");
  await aceitarTermos(page);
  await expect(page).not.toHaveURL(/novo/);
  await expect(page.locator("input").nth(0)).toHaveValue("");
  await expect(page.getByText("Salão da Maria")).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole("dialog", { name: "Antes de começar" })).toBeHidden();
});
