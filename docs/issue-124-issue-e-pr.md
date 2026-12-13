# Issue #124 — Alertas de segurança nas dependências (npm audit fix sem versões grandes)

## Issue (Correção)
O `npm audit` acusava 22 alertas nas dependências (4 críticos, 2 altos, 15 moderados e 1 baixo). Quase todos estão em ferramentas de desenvolvimento (Vitest, Stryker, Vite e as dependências delas), que não vão para o app publicado. Uma parte tinha correção sem trocar versão grande de nenhum pacote, entre elas a do `cross-spawn` (crítico).

## PR
- **O que mudou:**
  - `package-lock.json` atualizado com `npm audit fix` (sem `--force`): `cross-spawn` 7.0.6 → 7.1.2, `fast-uri` 3.1.8 → 3.1.9, `postcss-selector-parser` 6.1.4 → 6.1.6, `serialize-javascript` 7.1.2 → 7.1.5 e `terser` 5.51.2 → 5.51.4; o `cssesc` deixou de ser necessário.
  - `package.json` sem nenhuma mudança e nenhuma versão principal nova.
  - `CONTEXTO.md`: linha 42 na tabela de blocos e os alertas restantes em Pendências.
  - Versão v7.45. Nada muda na tela do app.
- **Antes e depois do `npm audit`:**
  - antes: 22 alertas (4 críticos, 2 altos, 15 moderados, 1 baixo);
  - depois: 17 alertas (3 críticos, 2 altos, 12 moderados).
- **O que sobrou, e por quê:**
  - `vitest`, `@vitest/coverage-v8`, `tinypool`, `vite-node`, `@vitest/mocker`, `glob` e `test-exclude`: só somem com o Vitest 5 (versão grande).
  - `vite` e `esbuild`: só com o Vite 8; `vite-plugin-pwa` e `workbox-build`: só com o vite-plugin-pwa 2. As duas são versões grandes.
  - `@stryker-mutator/*`, `qs`, `typed-rest-client` e `minimatch`: presos às versões que o Stryker exige.
  - `xlsx`: sem correção publicada; o app só gera planilhas, então o risco é baixo (já registrado).
  - Todos, exceto o `xlsx`, afetam só quem roda os testes ou o servidor de desenvolvimento, não o app publicado.
- **Validação:**
  - `npm run lint`, `npm run knip`, `npx vitest run` (223 testes), `npm run build`, `npm run build:single` e `npm run orcamento` (primeira tela 130,7 KB) passaram.
  - e2e com o Chrome da sessão (`CHROME_PATH`): 132 de 132 testes passaram, em 6 minutos.
- **Riscos e limitações:**
  - As atualizações são de correção (patch e minor) em dependências indiretas; o risco de mudar comportamento é baixo, e os testes cobrem build, contas e navegador.
- **Próximos passos:**
  - Issue própria para subir Vitest, Vite e vite-plugin-pwa de versão grande, depois da atualização do Playwright.
