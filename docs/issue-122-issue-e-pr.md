# Issue #122 — e2e (Playwright) nas sessões na nuvem com o Chrome já instalado

## Issue (Melhoria)
Nas sessões do Claude Code na nuvem, `npx playwright install` não roda porque a rede bloqueia o download do navegador. Por isso o e2e ficava só para o CI. Essas sessões já têm um Chrome instalado, indicado pela variável de ambiente `CHROME_PATH`.

## PR
- **O que mudou:**
  - `playwright.config.js`: com `CHROME_PATH` definido e fora do CI (`CI` vazio), os projetos `celular` e `computador` abrem esse Chrome (`launchOptions.executablePath`). Sem a variável, ou no CI, tudo fica como antes.
  - `CLAUDE.md` (Validação) e `CONTEXTO.md` ("Rodar localmente" e linha 41 da tabela de blocos).
  - Versão v7.44. Nada muda na tela do app.
  - Não mudam: `.github/workflows/`, `package.json` e as versões do Playwright.
- **Validação:**
  - `npm run lint`, `npm run knip`, `npx vitest run` (223 testes), `npm run build` e `npm run orcamento` (primeira tela 130,7 KB) passaram.
  - e2e na sessão na nuvem com o Chrome de `CHROME_PATH`: resultado a registrar quando a execução terminar.
  - CI do PR: o GitHub define `CI`, então a configuração nova não age lá.
- **Riscos e limitações:**
  - O Chrome da sessão (Chrome for Testing 158) é mais novo que o Chromium esperado pelo Playwright 1.56. Quando a sessão atualizar o Chrome, algum teste pode quebrar só por isso; o CI segue como referência.
  - O ajuste só vale onde `CHROME_PATH` existir.
- **Próximos passos:**
  - Se a diferença de versões causar problemas, avaliar com o Daniel a atualização do `@playwright/test`.
