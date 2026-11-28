# Issue #74 — Link de página nova para os testes (app e robô)

## Issue (Nova função)
Na rodada de validação de 28/11, várias pessoas testam no mesmo celular reserva. O app carregava o que a pessoa anterior gravou, e a conversa do Telegram mostrava o teste anterior.

## PR
- **O que mudou:** `/?novo` apaga os dados do app neste aparelho (reaproveita `apagarTodosOsDados`) e abre do zero; o parâmetro sai do endereço antes de apagar. No robô, `/start novo` apaga as mensagens anteriores da conversa (`deleteMessages`, últimas 100; se recusado, as 20 mais recentes) e manda as boas-vindas.
- **Validação:** testes unitários novos (`src/sessaoNova.test.js`, 2 casos no robô), teste de navegador `tests/e2e/sessao-nova.spec.js` (celular e computador), Biome, Knip, orçamento de tamanho e suíte completa.
- **Riscos e limitações:** quem abrir `/?novo` perde os dados guardados no aparelho, então esse link é só para os testes. O Telegram só apaga mensagens das últimas 48 h. O botão "Lançar no Preço Justo" do robô continua abrindo o app normal.
- **Próximos passos:** depois do piloto, decidir se o link de teste continua existindo.
