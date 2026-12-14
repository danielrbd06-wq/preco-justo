# Issue #128 — Movimento reduzido completo (nenhuma transição para quem pediu menos movimento)

## Issue (Correção)
O app respeitava a preferência "reduzir movimento" do aparelho (`prefers-reduced-motion`) só em algumas animações: entrada dos cartões, folhas, esqueletos e botões. Outras transições continuavam acontecendo: a troca de cor do tema (estilo escrito direto no `App.jsx`), as abas e as transições escritas direto nas telas (Negócio, Painel, Estoque e outras). Movimento na tela pode causar enjoo ou tontura em quem tem distúrbio vestibular e atrapalha quem tem dificuldade de concentração.

## PR
- **O que mudou:**
  - `src/App.jsx`: dentro de `@media (prefers-reduced-motion: reduce)`, a regra geral `*, *::before, *::after { transition: none !important; }`. Uma regra de folha de estilo com `!important` vence o `style` escrito no elemento sem `!important`, então cobre todas as telas sem mexer em cada arquivo. A lista de animações que já existia continua.
  - O anel de carregamento (`animate-spin`) continua girando: é animação, não transição, e mostra que algo está acontecendo.
  - `tests/e2e/acessibilidade.spec.js`: teste "reduzir movimento desliga transições e animações". Com o movimento reduzido, troca de aba (Calculadora, Painel, Negócio) e de tema (Escuro, Claro) e confere que nenhuma animação finita fica rodando.
  - `CONTEXTO.md` (linha 44 e seção de acessibilidade) e `CLAUDE.md`: a regra e o que fazer com animação nova.
  - Versão v7.47. Para quem não pediu menos movimento, nada muda.
- **Validação:**
  - O teste novo falha sem a correção ("animações na troca para o tema Escuro": esperado 0, recebido 2) e passa com ela, no celular e no computador.
  - `npm run lint`, `npm run knip`, `npx vitest run` (223 testes), `npm run build` e `npm run orcamento` (primeira tela 130,9 KB) passaram.
  - e2e completo com o Chrome da sessão (`CHROME_PATH`).
- **Riscos e limitações:**
  - Animação nova feita com `@keyframes` não é coberta pela regra geral de transição: precisa entrar na lista de animações da mesma regra (registrado no `CONTEXTO.md` e no `CLAUDE.md`).
- **Próximos passos:**
  - Melhoria 4: dividir o `Negocio.jsx` por seções.
