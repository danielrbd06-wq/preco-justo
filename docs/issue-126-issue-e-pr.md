# Issue #126 — Atualizar o Playwright (1.56 → 1.66) e o axe dos testes de navegador

## Issue (Melhoria)
Os testes de navegador usavam o `@playwright/test` 1.56.0, e a versão mais recente é a 1.66.0. Nas sessões do Claude Code na nuvem, os testes usam o Chrome já instalado (Issue #122), hoje na versão 158, que se afastava cada vez mais da versão esperada pelo Playwright 1.56.

## PR
- **O que mudou:**
  - `@playwright/test` 1.56.0 → 1.66.0 e `@axe-core/playwright` 4.13.0 → 4.14.1 (`package.json` e `package-lock.json`), com as versões fixadas como antes.
  - O axe 4.14 passou a cobrar a **WCAG 2.5.3, "Rótulo no nome"**: o nome de um botão para leitor de tela e comando de voz precisa conter o texto que aparece nele. Dois lugares reprovaram, e o Daniel decidiu corrigir neste PR:
    - **cartão do serviço salvo** (`src/telas/calculadora/Biblioteca.jsx`): o botão tinha o nome oculto "Ver detalhes de Escova", mas mostra o nome, a categoria e os números. Tirei o `aria-label`: o nome passa a ser o próprio texto do cartão, e o `aria-expanded` continua anunciando se está aberto;
    - **etapas do serviço novo** (`src/telas/calculadora/Calculadora.jsx`): cada etapa mostrava "1 Serviço" (ou "✓ Serviço"), mas o nome oculto era "Ir pro passo 1: Serviço". Agora o nome é "Ir pro passo" (só para o leitor de tela) seguido do texto visível; numa etapa concluída, o "✓" é trocado por "1, concluído" para o leitor de tela.
  - Nada muda no que se vê na tela.
  - `CONTEXTO.md`: linha 43 na tabela de blocos e a regra nova na seção de acessibilidade.
  - Versão v7.46.
  - `.github/workflows/qualidade.yml` sem mudança: ele já baixa o navegador da versão instalada.
- **Validação:**
  - `npm run lint`, `npm run knip`, `npx vitest run` (223 testes), `npm run build` e `npm run orcamento` (primeira tela 130,7 KB) passaram.
  - Primeira rodada do e2e com o Playwright 1.66 e o Chrome da sessão: 124 de 132; os 8 que falharam acusavam só a regra nova (`label-content-name-mismatch`) na Calculadora e no serviço novo.
  - Depois da correção, os testes de acessibilidade e do app (24) passaram, e o e2e inteiro também: 132 de 132, em 5,8 minutos.
- **Riscos e limitações:**
  - Um teste que procure esses botões pelo nome antigo quebraria; conferi que nenhum teste os usa.
  - Versões novas do axe podem trazer outras regras; o e2e do CI acusa na hora.
- **Próximos passos:**
  - Melhoria 3: movimento reduzido completo.
