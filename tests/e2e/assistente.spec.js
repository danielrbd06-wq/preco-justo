// Bloco 24: o link do assistente do Telegram (#lancar=...) abre a folha de confirmação
// e só grava no app depois de "Lançar no app".
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { limparDadosIA, montarLinkLancamento, PREFIXO_LANCAR } from "../../src/assistente.js";
import { aceitarTermos, esperarAnimacoes, primeiroAcesso } from "./ajuda.js";

const irPara = (page, aba) => page.getByRole("button", { name: aba }).first().click();
const reais = (valor) => new RegExp(`R\\$\\s${valor.replace(/\./g, "\\.")}`);

function enderecoDoLink(dados) {
  const { link } = montarLinkLancamento(limparDadosIA(dados), "http://localhost:4173");
  return `/${link.slice(link.indexOf(PREFIXO_LANCAR))}`;
}

const LANCAMENTO = {
  contasFixas: [{ nome: "Aluguel", valor: 1000 }],
  servicos: [{ nome: "Hidratação", horas: 0.75, atendimentosMes: 40, materiais: [{ nome: "Máscara", valor: 9 }] }],
  compras: [{ nome: "Tinta 60g", quantidade: 2, valorUnitario: 28 }],
};

test.beforeEach(async ({ page }) => {
  const erros = [];
  page.on("pageerror", (e) => erros.push(e.message));
  page.erros = erros;
});
test.afterEach(async ({ page }) => {
  expect(page.erros, "erros de JavaScript na página").toEqual([]);
});

test("link do assistente: confere, lança e preenche Negócio, Calculadora e Estoque", async ({ page }) => {
  await primeiroAcesso(page);
  await page.waitForTimeout(800);
  await page.goto(enderecoDoLink(LANCAMENTO));
  const folha = page.getByRole("dialog", { name: "Confira antes de lançar no app" });
  await expect(folha).toBeVisible();
  // O endereço é limpo: recarregar não lança de novo.
  expect(page.url()).not.toContain(PREFIXO_LANCAR);
  await expect(folha.getByText('entra em "Aluguel do espaço", que tinha R$')).toBeVisible();
  await expect(folha.getByText("Hidratação")).toBeVisible();
  await expect(folha.getByText("Tinta 60g")).toBeVisible();

  await esperarAnimacoes(page);
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).include('[role="dialog"]').analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);

  // Issue #82: no primeiro lançamento, o aviso de privacidade precisa ser marcado.
  const lancar = folha.getByRole("button", { name: "Lançar no app" });
  await expect(folha.getByText("Antes do primeiro lançamento")).toBeVisible();
  await expect(lancar).toBeDisabled();
  await folha.getByLabel("Entendi como o assistente usa o que eu mando.").check();
  await lancar.click();
  await expect(page.getByText("Pronto! Lançado no app.")).toBeVisible();
  await expect(folha).toBeHidden();

  // Serviço novo na Calculadora, com preço calculado.
  await expect(page.getByText("Hidratação").first()).toBeVisible();
  // Contas fixas: 1.000 + 280 + 180 = R$ 1.460,00 por mês.
  await irPara(page, "Negócio");
  await expect(page.getByText(reais("1.460,00")).first()).toBeVisible();
  // Compra no Estoque.
  await irPara(page, "Estoque");
  await expect(page.getByText("Tinta 60g").first()).toBeVisible();
});

test("cancelar não muda nada; link quebrado é ignorado sem erro", async ({ page }) => {
  await primeiroAcesso(page);
  await page.waitForTimeout(800);
  await page.goto(enderecoDoLink({ servicos: [{ nome: "Serviço que não deve entrar", horas: 1, atendimentosMes: 10 }] }));
  const folha = page.getByRole("dialog", { name: "Confira antes de lançar no app" });
  await expect(folha).toBeVisible();
  await folha.getByRole("button", { name: "Cancelar", exact: true }).click();
  await expect(folha).toBeHidden();
  await irPara(page, "Calculadora");
  await expect(page.getByText("Serviço que não deve entrar")).toHaveCount(0);

  await page.goto(`/${PREFIXO_LANCAR}isto-nao-e-um-lancamento`);
  await page.waitForTimeout(600);
  await expect(page.getByRole("dialog", { name: "Confira antes de lançar no app" })).toHaveCount(0);
});

test("primeira vez no app: aceita os termos e depois confere o lançamento", async ({ page }) => {
  await page.goto(enderecoDoLink({ contasFixas: [{ nome: "Contador", valor: 180 }] }));
  await aceitarTermos(page);
  const folha = page.getByRole("dialog", { name: "Confira antes de lançar no app" });
  await expect(folha).toBeVisible();
  await expect(folha.getByText('entra em "Contador"')).toBeVisible();
});

test("aviso do assistente (Issue #82): abre o Aviso de Privacidade e não volta no segundo lançamento", async ({ page }) => {
  await primeiroAcesso(page);
  await page.waitForTimeout(800);
  await page.goto(enderecoDoLink({ contasFixas: [{ nome: "Contador", valor: 180 }] }));
  const folha = page.getByRole("dialog", { name: "Confira antes de lançar no app" });
  await expect(folha).toBeVisible();

  // Lê o item 4 do Aviso; o Esc fecha só o Aviso, e a folha do assistente continua.
  await folha.getByRole("button", { name: "Ler o Aviso de Privacidade (item 4)" }).click();
  const aviso = page.getByRole("dialog", { name: "Aviso de Privacidade" });
  await expect(aviso.getByText("4. Assistente do Telegram (opcional, em teste)")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(aviso).toBeHidden();
  await expect(folha).toBeVisible();

  await folha.getByLabel("Entendi como o assistente usa o que eu mando.").check();
  await folha.getByRole("button", { name: "Lançar no app" }).click();
  await expect(folha).toBeHidden();

  // Segundo link: sem o aviso, e o botão já vem liberado.
  await page.goto(enderecoDoLink({ contasFixas: [{ nome: "Luz", valor: 150 }] }));
  await expect(folha).toBeVisible();
  await expect(folha.getByText("Antes do primeiro lançamento")).toHaveCount(0);
  await expect(folha.getByRole("button", { name: "Lançar no app" })).toBeEnabled();
});
