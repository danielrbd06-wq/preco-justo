# Issues #84 e #89 — Cartões de serviço: parte das contas fixas e margem por hora

## Issues (Melhoria)
- **#84:** o "Ponto de equilíbrio" por serviço (escova: 169/mês × 70 planejados) supõe que só aquele serviço pagaria todas as contas fixas. Lido rápido, parece que nenhum serviço se paga, embora o mês feche positivo.
- **#89:** o "R$/hora" dos cartões era preço ÷ horas. No salão, o recurso escasso é a hora de cadeira, então o que orienta decisão é a margem de contribuição por hora.

## PR
- **O que mudou:**
  - **Contas novas em `src/calculos.js`:**
    - `parteContasFixasCoberta` (margem de contribuição × atendimentos ÷ custo fixo do mês, em %);
    - `margemPorHora` (margem de contribuição ÷ horas);
    - `textoParteContasFixas` (frase do cartão).
  - **Telas:**
    - cartões da Calculadora e do Painel: "Paga X% das contas fixas do mês" no lugar do equilíbrio por serviço;
    - "Margem/hora" no lugar de "R$/hora", também na ordenação;
    - o equilíbrio "se fosse o único serviço" continua no detalhe do cartão e nos resultados, com o rótulo claro;
    - no modo simples, o Painel diz quantos atendimentos no mês o mix precisa para se pagar.
  - **FAQ:** as perguntas de ponto de equilíbrio e de tempo de cadeira ganharam o exemplo (escova 41,5%, coloração 35,9%, progressiva 31,8%, soma 109,2%; margem por hora: R$ 28,39, R$ 25,15 e R$ 21,10).
  - Versão v7.33.
- **Validação:** 5 testes novos em `calculos.test.js`. Os testes conferem pela definição e ligam a soma das partes à margem de contribuição total do DRE ÷ custo fixo, e o mês positivo à soma acima de 100%. Suíte completa, Biome, Knip e teste de mutação no CI.
- **Riscos e limitações:** a ordenação "Margem/hora" substitui "R$/hora" (não é guardada, então não há preferência antiga a migrar). O "lucro projetado" de cada serviço continua igual até a decisão da #81 (horas paradas).
- **Próximos passos:** #81 (custo das horas paradas), que explica a diferença entre a margem de cada serviço e a sobra do mês.
