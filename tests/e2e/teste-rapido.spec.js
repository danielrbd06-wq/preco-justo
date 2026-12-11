// Issue #95: teste rápido na Calculadora, com três perguntas, antes de preencher o Negócio.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { aceitarTermos, esperarAnimacoes } from "./ajuda.js";

const irPara = (page, aba) => page.getByRole("button", { name: aba }).first().click();
const campo = (page, rotulo) => page.locator(`xpath=//span[starts-with(normalize-space(.),'${rotulo}')]/ancestor::label[1]//input`);

async function digitar(c, valor) {
  await c.click();
  await c.press("Control+a");
  await c.pressSequentially(valor);
}

async function abrirTeste(page) {
  await page.goto("/");
  await aceitarTermos(page);
  await irPara(page, "Calculadora");
  await expect(page.getByText("Configure seu negócio primeiro")).toBeVisible();
}

test("três respostas liberam a Calculadora com o aviso de valores provisórios", async ({ page }) => {
  await abrirTeste(page);
  const testar = page.getByRole("button", { name: "Testar preços" });
  await expect(testar).toBeDisabled();
  await digitar(campo(page, "Aluguel por mês"), "800");
  await campo(page, "Horas de atendimento por semana").fill("44");
  await digitar(campo(page, "Quanto quer tirar por mês para você"), "2000");
  await testar.click();

  const aviso = page.getByRole("note").filter({ hasText: "Teste rápido, com valores provisórios" });
  await expect(aviso).toBeVisible();
  await expect(aviso).toContainText(/R\$\s800,00 de aluguel, R\$\s2\.000,00 de retirada e 44 horas/);
  await expect(page.getByText("Regime tributário ainda não definido")).toHaveCount(0);

  // As respostas ficam guardadas: depois de trocar de aba, o teste continua.
  await irPara(page, "FAQ");
  await irPara(page, "Calculadora");
  await expect(aviso).toBeVisible();

  await aviso.getByRole("button", { name: "Mudar os valores" }).click();
  await expect(campo(page, "Horas de atendimento por semana")).toHaveValue("44");
  await page.getByRole("button", { name: "Testar preços" }).click();
  await aviso.getByRole("button", { name: "Preencher o Negócio" }).click();
  await expect(page.getByRole("button", { name: "Testar preços" })).toHaveCount(0);
});

for (const tema of ["light", "dark"]) {
  test(`teste rápido sem violações de acessibilidade (tema ${tema === "light" ? "claro" : "escuro"})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: tema });
    await abrirTeste(page);
    await page.waitForTimeout(600);
    await esperarAnimacoes(page);
    const r = await new AxeBuilder({ page })
      .include('section[aria-labelledby="teste-rapido-titulo"]')
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
  });
}
