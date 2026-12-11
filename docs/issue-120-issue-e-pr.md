# Issue #120 — Criar CLAUDE.md para o trabalho no Claude Code

## Issue (Melhoria)
O Daniel vai levar o trabalho de código do Preço Justo para o Claude Code. O Claude Code lê um arquivo `CLAUDE.md` na raiz do repositório no começo de toda sessão. Até aqui o repositório só tinha o `CONTEXTO.md`, que uma sessão nova não lê sozinha.

Várias decisões e aprendizados das últimas semanas também estavam só nas conversas: login só quando o Daniel liberar (#113), Aviso v0.4 numa versão só, Sentry depois da #83, nunca manusear senhas e chaves, cuidados com o e2e.

## PR
- **O que mudou:**
  - `CLAUDE.md` novo na raiz, com:
    - as regras que não podem falhar (português, não inventar dados, segredos só com o Daniel, nada direto na `main`, perguntar antes de decidir pelo Daniel);
    - o fluxo de cada tarefa e os comandos de validação antes do PR;
    - as convenções do repositório (versão, `docs/issue-N-issue-e-pr.md`, `VERSAO_TERMOS`, tema, Commitlint);
    - as decisões em vigor em dezembro de 2026 e as armadilhas conhecidas (preview antigo na porta 4173, conflitos em `calculos.test.js`, axe depois de animação);
    - a importação `@CONTEXTO.md`, para que o contexto completo entre em toda sessão.
  - `CONTEXTO.md`: item 5 no fluxo de trabalho (atualizar os dois arquivos juntos) e linha 40 na tabela de blocos.
  - Versão v7.43. Nada muda na tela do app.
- **Validação:**
  - Conferi no código os nomes citados: `VERSAO_APP`, `VERSAO_TERMOS` em `src/termos.js`, os scripts do `package.json`, os nomes dos checks do CI (**Testes e build** e **Teste de mutação das contas**) e os tipos aceitos no `commitlint.config.js`.
  - A sintaxe de importação (`@caminho`) e a leitura do `CLAUDE.md` no início da sessão seguem a documentação do Claude Code ([memória do projeto](https://code.claude.com/docs/en/memory.md)).
  - Nenhum segredo, e-mail pessoal ou dado de terceiro no arquivo. O id do projeto Supabase antigo aparece só para avisar que não deve ser mexido; ele não dá acesso a nada.
  - CI do PR (lint, testes, build e e2e) verde.
- **Riscos e limitações:**
  - O `CONTEXTO.md` tem cerca de 47 KB e entra inteiro em toda sessão, o que ocupa contexto. Se pesar, dá para trocar a importação por um aviso de leitura.
  - As decisões em vigor envelhecem: quando uma delas mudar, o `CLAUDE.md` precisa ser atualizado no mesmo PR.
  - O e2e pode não rodar dentro de uma sessão na nuvem se o navegador do Playwright não puder ser baixado. O CI continua rodando o e2e em todo PR.
- **Próximos passos:**
  - Daniel conecta o GitHub em claude.ai/code e testa com uma issue pequena.
  - Se outros agentes forem usados, avaliar um `AGENTS.md` apontando para o mesmo `CONTEXTO.md`.
