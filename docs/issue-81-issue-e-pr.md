# Issue #81 — Custo das horas paradas e capacidade prática

## Issue (Melhoria)
No exemplo, cada serviço tem 25% de margem e o lucro dos cartões passa de R$ 2.500 por mês, mas a DRE mostra R$ 326,06 (3,2% da receita). A diferença é o custo fixo das horas sem atendimento: o custo fixo por hora era calculado sobre a capacidade total (416 h), e a agenda planejada usa 160 h.

Decisão do Daniel (01/12/2026): usar as três bases, cada uma com um papel.

| Base | Pergunta | Papel no app |
|---|---|---|
| Capacidade total | Quanto tempo o negócio tem? | Tamanho do negócio e de toda a ociosidade |
| Capacidade prática | Quanto dá para vender de verdade? | Base do custo fixo por hora (preço) |
| Agenda planejada | Quanto vou vender com a agenda de hoje? | Custo das horas paradas na DRE e preço da agenda como alerta |

O único dado novo é o percentual de "tempo em que não dá para atender", digitado pela usuária, sem número de mercado, a calibrar no piloto.

## PR
- **O que mudou:**
  - **Contas (`src/calculos.js`):**
    - `computeNegocioDerivado` ganhou `tempoNaoProdutivoPct` (0% a 90%) e `horasPraticas`; `custoFixoPorHora` passa a ser custo fixo ÷ horas práticas. Vazio vale 0%, então nada muda para quem não preencher.
    - `calcularHorasParadas`: horas da agenda, horas paradas, ocupação, custo das horas paradas e lucro dos serviços antes delas.
    - `precoComAgendaDeHoje`: o preço que pagaria todas as contas fixas só com a agenda (alerta).
    - `fmtHoras` para horas com uma casa decimal.
  - **Negócio:** campo "Tempo em que não dá para atender" (%), com a capacidade prática logo abaixo. Os três campos da capacidade passam a ficar um embaixo do outro no celular, porque os rótulos se sobrepunham.
  - **Calculadora:** "Lucro do serviço/mês, antes das horas paradas"; cartão amarelo "Com a agenda de hoje" com o preço da agenda; a trava de jornada usa a capacidade prática.
  - **Painel:** linha "dos quais, custo das horas paradas" na DRE; cartão "Agenda e horas paradas" (barra com agenda, horas paradas e tempo não produtivo, e a conta que fecha com a DRE); explicação no cartão "Margem média entre serviços"; modo simples com uma frase; planilha e memorial de cálculo com as horas.
  - **FAQ:** nova pergunta "Por que cada serviço tem 25% de margem, mas o mês sobra bem menos?" e o rateio explicando a capacidade prática.
  - Exemplo em 0%: os preços continuam R$ 199,09, R$ 118,99 e R$ 50,16.
  - Versão v7.35.
- **Validação:**
  - 9 testes novos em `calculos.test.js`: 160 h de 416 h, R$ 2.190,77, lucro − horas paradas = DRE (R$ 326,06), 15% (353,6 h; escova R$ 54,36), capacidade toda usada, agenda acima da prática, teto de 90% e escova R$ 88,19 pela agenda.
  - `tests/e2e/horas-paradas.spec.js`: Painel, planilha, Calculadora, Negócio com 15%, modo simples e acessibilidade do alerta e do campo nos dois temas.
  - Suíte completa, Biome, Knip, build e orçamento de tamanho.
- **Riscos e limitações:** quem preencher o percentual vê os preços subirem (é o efeito esperado). O alerta da agenda, com poucos serviços cadastrados, pode mostrar um preço muito alto; o texto deixa claro que é alerta. Os fechamentos de meses passados não mostram as horas paradas, porque não guardam a agenda.
- **Próximos passos:** calibrar o percentual no piloto; a #85 (margem de segurança) pode usar a ocupação da agenda como contexto.
