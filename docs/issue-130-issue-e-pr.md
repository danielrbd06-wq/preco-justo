# Issue #130 — Dividir o Negocio.jsx por seções

## Issue (Melhoria)
`src/telas/negocio/Negocio.jsx` tinha 1.518 linhas e passou do limite de cerca de 1.500 que o `CONTEXTO.md` define para dividir uma tela por seções. O arquivo juntava a tela inteira e cinco peças auxiliares independentes.

## PR
- **O que mudou:**
  - Cinco peças saíram para arquivos próprios em `src/telas/negocio/`, com o código igual:
    - `DiagnosticoSimples.jsx`;
    - `Profissionais.jsx` (`LinhaProfissional`);
    - `FormasPagamento.jsx`;
    - `CopiaSeguranca.jsx`;
    - `InsumosCompartilhados.jsx` (`ItemInsumoCompartilhado`).
  - `Negocio.jsx` caiu de 1.518 para 849 linhas e importa as peças. `InfoTetoMei` e `ResumoItem` ficaram nele, porque são pequenas.
  - Cada arquivo novo importa só o que usa e exporta só a peça que o `Negocio.jsx` usa (Knip sem aviso).
  - Saiu um título de seção antigo e errado ("Aba: Calculadora") que ficava acima do item de insumo compartilhado.
  - `CONTEXTO.md`: linha 45 e a lista de arquivos de `negocio/`. Versão v7.48. Nada muda na tela nem nas contas.
- **Validação:**
  - Script compara o corpo de cada função antes e depois: as 8 funções (as 5 movidas, `Negocio`, `InfoTetoMei` e `ResumoItem`) ficaram idênticas.
  - `npm run lint`, `npm run knip`, `npx vitest run` (223 testes), `npm run build` e `npm run orcamento` passaram. A primeira tela ficou em 130,8 KB (antes 130,9 KB).
  - e2e completo com o Chrome da sessão (`CHROME_PATH`): 134 de 134 passaram, em 5,7 minutos.
- **Riscos e limitações:**
  - Só mudança de lugar; o risco é um import faltando, e o build, o lint e o e2e cobrem isso.
- **Próximos passos:**
  - As quatro melhorias combinadas estão concluídas. Fica registrada em Pendências a subida de versão grande de Vitest, Vite e vite-plugin-pwa.
