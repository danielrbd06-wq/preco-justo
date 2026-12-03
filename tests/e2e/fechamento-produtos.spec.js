// Issue #114: venda de produtos no fechamento do mês. Issue #85: margem de segurança
// amarela quando é menor que a queda de receita do próprio salão.
import { expect, test } from "@playwright/test";
import { primeiroAcesso } from "./ajuda.js";

const visivel = (page, texto) => page.getByText(texto).filter({ visible: true }).first();
const irPara = (page, aba) => page.getByRole("button", { name: aba }).first().click();
const campoApos = (page, rotulo) => page.locator(`xpath=//*[normalize-space(text())='${rotulo}']/following::input[1]`);
const abrirSecao = async (page, titulo) => {
  const botao = page.getByRole("button", { name: new RegExp(`^${titulo}`) }).first();
  if ((await botao.getAttribute("aria-expanded")) === "false") await botao.click({ position: { x: 16, y: 12 } });
};

async function digitar(campo, valor) {
  await campo.click();
  await campo.press("Control+a");
  await campo.pressSequentially(valor);
}

test("fechamento do mês: a venda de produtos entra na conta e na DRE do mês", async ({ page }) => {
  await primeiroAcesso(page);
  await irPara(page, "Estoque");
  await page.getByRole("button", { name: "novo produto" }).click();
  await page.getByPlaceholder("ex: Pomada modeladora").fill("Pomada de teste");
  await digitar(campoApos(page, "Custo de aquisição"), "20");
  await digitar(campoApos(page, "Preço de venda"), "50");
  await page.getByRole("button", { name: "Salvar produto" }).click();

  await irPara(page, "Painel");
  await abrirSecao(page, "Fechamento mensal");
  await page.getByRole("button", { name: "Fechar agora" }).click();
  const detalhar = page.getByRole("button", { name: /^detalhar por serviço/ });
  if (await detalhar.count()) {
    const faturamento = page.locator("xpath=//span[starts-with(normalize-space(.),'Faturamento bruto do mês')]/ancestor::label[1]//input");
    await faturamento.click();
    await faturamento.pressSequentially("9000");
    await page
      .locator("xpath=//span[starts-with(normalize-space(.),'Atendimentos realizados no mês')]/ancestor::label[1]//input")
      .fill("150");
  } else {
    await page.locator("xpath=//*[normalize-space(text())='Quantidade']/following::input[1]").first().fill("100");
  }
  await page.getByLabel("Unidades vendidas de Pomada de teste").fill("4");
  // 4 × R$ 50 = R$ 200; custo R$ 80; Anexo I 4% = R$ 8; sem taxa média no exemplo.
  await expect(visivel(page, /Receita de produtos: R\$\s200,00/)).toBeVisible();
  await expect(visivel(page, /margem depois do custo, do imposto e da taxa: R\$\s112,00/)).toBeVisible();
  await expect(visivel(page, "Margem dos produtos vendidos")).toBeVisible();
  await page.getByRole("button", { name: "Salvar fechamento" }).click();

  await page.getByRole("button", { name: "ver DRE" }).first().click();
  await expect(visivel(page, "de produtos (revenda)")).toBeVisible();
  await expect(visivel(page, "dos quais, custo dos produtos vendidos")).toBeVisible();
});

test("margem de segurança: sem histórico pede dados; com a sazonalidade, fica amarela", async ({ page }) => {
  await primeiroAcesso(page);
  await irPara(page, "Painel");
  await expect(visivel(page, /Registre 3 fechamentos do mês ou ajuste a sazonalidade/)).toBeVisible();
  await page.getByRole("button", { name: "ajustar sazonalidade" }).click();
  const junho = page.locator("xpath=//span[normalize-space(.)='Jun']/following-sibling::input[1]");
  await junho.fill("80");
  // O exemplo tem 8,4% de margem de segurança; a sazonalidade prevê um mês 20% mais fraco.
  await expect(visivel(page, /Mas a sua sazonalidade prevê um mês 20,0% mais fraco \(Jun\): a folga é pequena/)).toBeVisible();
  await expect(visivel(page, "folga pequena")).toBeVisible();
});
