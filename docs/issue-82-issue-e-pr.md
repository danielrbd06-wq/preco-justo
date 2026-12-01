# Issue #82 — Assistente do Telegram nos Termos e no Aviso de Privacidade

## Issue (Correção)
Revisão de 01/12/2026: o Aviso de Privacidade dizia que o app não recebe dados e listava só Vercel e OpenStreetMap, mas o assistente do Telegram (#66) leva áudio, foto e texto ao Telegram, à função `/api/telegram` na Vercel e ao Gemini (faixa gratuita). Só a FAQ avisava.

## PR
- **O que mudou:**
  - Termos e Aviso na versão 0.3 (1º/12/2026). O app pede novo aceite.
  - Termos, item 4: o assistente opcional, em teste.
  - Aviso: exceção no resumo e novo item 4, "Assistente do Telegram (opcional, em teste)". Ele explica o que o Telegram (guarda a conversa e o link), a Vercel (roda o robô, sem guardar) e o Google (faixa gratuita, pode usar o conteúdo) recebem, além da transferência internacional. Os itens seguintes foram renumerados de 5 a 9.
  - Resumo do aceite, cartão de privacidade da FAQ e resposta da FAQ alinhados.
  - No primeiro lançamento vindo do robô, a folha "Confira antes de lançar no app" mostra o aviso e só libera "Lançar no app" com "Entendi como o assistente usa o que eu mando." marcado. Isso fica guardado em `preco-justo:aviso-assistente`, com a versão dos termos.
  - O link "Ler o Aviso de Privacidade (item 4)" abre o aviso por cima; o Esc fecha só o aviso.
  - Versão v7.32.
- **Validação:** 4 testes unitários novos em `termos.test.js`; 1 teste de navegador novo e 1 atualizado em `tests/e2e/assistente.spec.js`; suíte completa, Biome e Knip.
- **Riscos e limitações:** os textos continuam preliminares, em revisão jurídica (#83). Quem já usava o app vê a tela de aceite de novo.
- **Próximos passos:** levar a versão 0.3 para a revisão jurídica (#83); migrar o robô para a faixa paga do Gemini (#90).
