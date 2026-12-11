# Issue #122 — e2e (Playwright) nas sessões na nuvem com o Chrome já instalado

## Issue (Melhoria)
Nas sessões do Claude Code na nuvem, `npx playwright install` não roda porque a rede bloqueia o download do navegador. Por isso o e2e ficava só para o CI. Essas sessões já têm um Chrome instalado, indicado pela variável de ambiente `CHROME_PATH`.

## PR
- **O que mudou:**
  - `playwright.config.js`: com `CHROME_PATH` definido e fora do CI (`CI` vazio), os projetos `celular` e `computador` abrem esse Chrome (`launchOptions.executablePath`). Sem a variável, ou no CI, tudo fica como antes.
  - Testes de acessibilidade: auxiliar novo `esperarAnimacoes(page)` em `tests/e2e/ajuda.js`, chamado antes de cada `AxeBuilder` (8 arquivos de teste). Ele espera as animações e transições finitas da página terminarem (`document.getAnimations()`).
  - `CLAUDE.md` (Validação e armadilhas) e `CONTEXTO.md` ("Rodar localmente", seção de acessibilidade e linha 41 da tabela de blocos).
  - Versão v7.44. Nada muda na tela do app.
  - Não mudam: `.github/workflows/`, `package.json` e as versões do Playwright.
- **Por que mexer nos testes de acessibilidade:**
  - Na primeira rodada com o Chrome da sessão, 125 de 132 testes passaram. Os 7 que falharam acusavam só contraste de cor, e de forma intermitente.
  - O axe mediu o texto secundário como `#67707d` e `#727a86`, quando a cor do tema é `#5B6472`, e o verde como `#0a7e6a`, quando o do tema é `#037A65`. Ou seja, mediu o texto ainda semitransparente, no meio de um esmaecimento.
  - Sozinha, a mesma tela passou 3 vezes seguidas sem nenhuma violação. A espera fixa de 500 ms não bastava com 132 testes rodando em paralelo. Desligar as animações por `reducedMotion` também não resolveu, porque nem toda transição do app obedece ao movimento reduzido.
  - A espera pelas animações vale também no CI e deixa os testes menos sujeitos ao tempo da máquina.
- **Validação:**
  - `npm run lint`, `npm run knip`, `npx vitest run` (223 testes), `npm run build` e `npm run orcamento` (primeira tela 130,7 KB) passaram.
  - e2e na sessão na nuvem com o Chrome de `CHROME_PATH` (Chrome for Testing 158): **132 de 132 em duas rodadas completas seguidas**, cerca de 5,5 minutos cada.
  - CI do PR: o GitHub define `CI`, então a configuração do `CHROME_PATH` não age lá; a espera nova do axe vale lá também.
- **Riscos e limitações:**
  - O Chrome da sessão é mais novo que o Chromium do Playwright 1.56. Quando a sessão atualizar o Chrome, algum teste pode quebrar só por isso; o CI segue como referência.
  - O ajuste só vale onde `CHROME_PATH` existir.
  - Uma animação nova que nunca termine sem ser infinita faria `esperarAnimacoes` esperar até o limite do teste (60 s). As animações infinitas de hoje (anel de carregamento e brilho do esqueleto) ficam de fora.
- **Próximos passos:**
  - Se a diferença de versões causar problemas, avaliar com o Daniel a atualização do `@playwright/test`.
  - Avaliar se as transições do app (cor do tema, botões) também devem obedecer ao movimento reduzido.
