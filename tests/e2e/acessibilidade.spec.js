// Bloco 20: acessibilidade automática (axe-core, regras WCAG 2.1 A e AA) nas telas
// principais, nos temas claro e escuro. Qualquer violação nova derruba o teste.
// Fora da verificação, com motivo:
//  - [data-logotipo]: o logotipo usa as cores da marca; logotipos são exceção da
//    regra de contraste (WCAG 1.4.3);
//  - .leaflet-container: o mapa e seus controles vêm do Leaflet/OpenStreetMap.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { aceitarTermos, esperarAnimacoes, primeiroAcesso } from "./ajuda.js";

const irPara = (page, aba) => page.getByRole("button", { name: aba }).first().click();

// soDialogo: com uma folha aberta sobre uma tela cheia, o axe mede o contraste do
// que está atrás do fundo escurecido; a verificação fica só na folha.
async function semViolacoes(page, tela, { soDialogo = false } = {}) {
  await page.waitForTimeout(500); // animações de entrada terminam
  await esperarAnimacoes(page);
  let axe = new AxeBuilder({ page });
  if (soDialogo) axe = axe.include('[role="dialog"]');
  const r = await axe
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .exclude("[data-logotipo]")
    .exclude(".leaflet-container")
    .analyze();
  const resumo = r.violations.map((v) => `${v.id} (${v.impact}): ${v.help} → ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`);
  expect(resumo, `violações de acessibilidade em "${tela}"`).toEqual([]);
}

for (const tema of ["light", "dark"]) {
  test.describe(`tema ${tema === "light" ? "claro" : "escuro"}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ colorScheme: tema });
    });

    test("aceite, termos e primeiro acesso", async ({ page }) => {
      await page.goto("/");
      await semViolacoes(page, "tela de aceite");
      await page.getByRole("button", { name: "Ler o Aviso de Privacidade" }).click();
      await semViolacoes(page, "aviso de privacidade");
      await page.keyboard.press("Escape");
      await aceitarTermos(page);
      await semViolacoes(page, "assistente do primeiro acesso");
    });

    test("todas as abas com o exemplo carregado", async ({ page }) => {
      await primeiroAcesso(page);
      for (const aba of ["Negócio", "Calculadora", "Painel", "Estoque", /Observat/, "FAQ"]) {
        await irPara(page, aba);
        await page.waitForTimeout(500);
        await semViolacoes(page, `aba ${aba}`);
      }
    });

    test("formulários e seções abertas", async ({ page }) => {
      await primeiroAcesso(page);
      await irPara(page, "Calculadora");
      await page.getByRole("button", { name: "Novo serviço" }).first().click();
      await semViolacoes(page, "serviço novo");
      // Issue #100: serviço salvo aberto para editar (custos preenchidos e gráfico do preço).
      await page.getByRole("button", { name: "Editar Escova" }).first().click();
      await expect(page.getByText("Pra onde vai cada real")).toBeVisible();
      await semViolacoes(page, "serviço salvo em edição");
      await irPara(page, "Painel");
      await page.getByRole("button", { name: "Evolução e comparativos" }).click();
      await semViolacoes(page, "Painel com Evolução aberta");
      await irPara(page, "Negócio");
      for (const secao of ["Profissionais", "Regime tributário", "Cópia de segurança"]) {
        // Clique no começo do cabeçalho: no meio pode estar o "?" da seção.
        await page
          .getByRole("button", { name: new RegExp(`^${secao}`) })
          .first()
          .click({ position: { x: 16, y: 12 } });
      }
      await semViolacoes(page, "Negócio com seções abertas");
      await irPara(page, "FAQ");
      await page.getByRole("button", { name: "Apagar todos os dados deste aparelho" }).click();
      await semViolacoes(page, "FAQ com confirmação de apagar");
    });

    test("pergunta do /?novo num aparelho com dados (Issue #80)", async ({ page }) => {
      await primeiroAcesso(page);
      await page.goto("/?novo");
      await expect(page.getByRole("dialog", { name: "Começar do zero?" })).toBeVisible();
      await semViolacoes(page, "pergunta do /?novo", { soDialogo: true });
    });
  });
}

// Issue #128: com "reduzir movimento" ligado no aparelho, nenhuma transição nem animação
// finita pode acontecer, nem na troca de aba nem na troca de tema. Só o que é infinito (o
// anel de carregamento e o brilho do esqueleto) pode continuar.
test("reduzir movimento desliga transições e animações", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await primeiroAcesso(page);
  const finitasRodando = () =>
    page.evaluate(
      () =>
        document
          .getAnimations()
          .filter((a) => a.playState === "running" && a.effect?.getComputedTiming().iterations !== Number.POSITIVE_INFINITY).length,
    );
  for (const aba of ["Calculadora", "Painel", "Negócio"]) {
    await irPara(page, aba);
    expect(await finitasRodando(), `animações na troca para ${aba}`).toBe(0);
  }
  for (const tema of ["Escuro", "Claro"]) {
    await page.getByRole("button", { name: "Tema e modo do app" }).click();
    await page.getByRole("button", { name: tema, exact: true }).click();
    expect(await finitasRodando(), `animações na troca para o tema ${tema}`).toBe(0);
  }
});
