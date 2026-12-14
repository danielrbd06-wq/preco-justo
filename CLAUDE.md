# Preço Justo: instruções para o Claude Code

Leia tudo antes de mexer no código. As regras completas e o estado do projeto estão no `CONTEXTO.md`, importado no fim deste arquivo. Se algo aqui contradisser o `CONTEXTO.md`, avise o Daniel antes de seguir.

## Regras que não podem falhar

- Fale com o Daniel em português do Brasil. Interface, documentação, issues e PRs também.
- Não invente dados. Sem fonte oficial ou dado informado pela usuária, mostre que falta (por exemplo, "aguardando fonte oficial").
- Nunca peça, leia, cole ou grave senhas, tokens ou chaves. Quem põe segredos na Vercel, no Supabase ou no Google é o Daniel.
- Não ponha o e-mail pessoal do Daniel nem dados de terceiros em arquivos, issues ou PRs.
- Nada vai direto para a `main`.
- Quando a tarefa depender de uma decisão do Daniel, pergunte antes. Não decida por ele.

## Fluxo de cada tarefa

1. Abra uma issue no GitHub com o tipo (**Correção**, **Melhoria** ou **Nova função**) e as seções Contexto, O que fazer, Aguardando definição e Critérios de aceite.
2. Crie a branch a partir da `main` atualizada.
3. Escreva o código e os testes. Contas ficam em funções puras em `src/calculos.js`, com testes que conferem a definição.
4. Rode a validação abaixo.
5. Abra o PR com `Refs #N` ou `Closes #N`, o que mudou, como foi validado, riscos, limitações e próximos passos.
6. Faça o merge só com o check **Testes e build** verde. Quando `src/calculos.js` mudar, espere também o **Teste de mutação das contas**.

## Validação antes do PR

```bash
npm run lint             # Biome
npm run knip             # código e exports sem uso
npx vitest run           # unitários (npm run test:cobertura mede a cobertura)
npm run build
npm run orcamento        # primeira tela até 150 KB, total até 450 KB
npx playwright test --reporter=line   # e2e, cerca de 11 minutos
```

- Antes do e2e local, pare qualquer `vite preview` antigo na porta 4173. Um servidor velho já serviu o build errado.
- Nas sessões na nuvem, o e2e usa sozinho o Chrome de `CHROME_PATH` (Issue #122): não rode `playwright install`. Sem `CHROME_PATH` e sem o navegador do Playwright, rode o resto, deixe o e2e para o CI e diga isso no PR.
- Para issues e PRs, use `gh api` (REST). Comandos que usam GraphQL podem ser bloqueados.
- Commits seguem o `commitlint.config.js`, checado no CI: `feat:`, `fix:`, `docs:`, `test:`, `chore:` etc. ou `Bloco N:`, com o resumo em português.

## Convenções do repositório

- Cada entrega sobe `VERSAO_APP` em `src/versao.js`.
- Cada PR ganha um `docs/issue-N-issue-e-pr.md` (issue e PR) e uma linha na tabela de blocos do `CONTEXTO.md`.
- Mudou o texto dos Termos ou do Aviso de Privacidade? Suba `VERSAO_TERMOS` em `src/termos.js`, porque todas as usuárias terão de aceitar de novo. Junte as mudanças legais para pedir o menor número de aceites.
- Cores sempre pelo tema (`useT`). Botão cheio: `background: t.primaryText, color: t.onPrimary`. Avisos: `t.warningSoft` e `t.warningText`.
- Texto de interface nunca fica justificado.
- Reutilize os componentes que já existem (lista no `CONTEXTO.md`). Não recrie.
- Depois de um rebase ou de resolver conflito, confira `git diff origin/main --stat` e rode os testes. Uma resolução automática já apagou fechamentos de bloco em `calculos.test.js`.
- Teste de acessibilidade (axe): chame `esperarAnimacoes(page)` (`tests/e2e/ajuda.js`) logo antes do `AxeBuilder`. Medido no meio de um esmaecimento, o texto sai mais claro e o contraste reprova sem motivo; uma espera fixa (500 ou 600 ms) não basta com a máquina carregada (Issue #122).
- Reduzir movimento (Issue #128): a regra geral `transition: none !important` no `App.jsx` já cobre transição nova. Animação nova com `@keyframes` entra na lista de animações dessa regra.

## Decisões em vigor (dezembro de 2026)

- **Login (#113):** não implementar até o Daniel liberar. Quando vier, opcional nos testes e obrigatório só quando o app for vendido.
- **Observatório:** mostra só quem é a concorrência. Sem comparação automática de preços e sem dados de exemplo.
- **Robô do Telegram (#90):** o contador de mensagens no Supabase (projeto `preco-justo`, São Paulo) está pronto e desligado. A ordem combinada é:
  1. o Daniel ativa o Gemini pago;
  2. o Aviso vai para a v0.4 numa versão só (Supabase, Gemini pago e o e-mail da #105, se estiver pronto);
  3. o Daniel põe `SUPABASE_URL` e `SUPABASE_SECRET_KEY` na Vercel.
- **Supabase antigo:** não mexer no projeto `qzbzukyqqxfzcyembkvn`.
- **Sentry (#93):** só depois da revisão jurídica (#83) e da conta da equipe no Sentry. O DSN entra como variável da Vercel, posta pela equipe.
- **Esperando dados ou decisões da equipe:** comissão sobre produtos (#115), exemplos por segmento (#87), Observatório por CNAE (#88) e Vercel Pro (#91).

## Contexto completo

@CONTEXTO.md
