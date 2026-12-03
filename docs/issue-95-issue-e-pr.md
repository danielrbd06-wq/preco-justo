# Issue #95 — Teste rápido na Calculadora antes de configurar o Negócio

## Issue (Melhoria)
A Calculadora só funcionava depois de preencher o Negócio. Quem queria só testar um preço desistia antes. Decisão do Daniel (03/12/2026): três perguntas rápidas (aluguel, horas de trabalho e quanto quer tirar por mês), com o selo "provisório".

## PR
- **O que mudou:**
  - `src/dados/negocio.js`: `negocioTesteRapido` monta um negócio provisório para 1 profissional:
    - o aluguel é a única conta fixa;
    - a retirada entra como pró-labore;
    - a capacidade é horas por semana × 52 ÷ 12 (`SEMANAS_POR_MES`);
    - não há regime, então não há imposto.
  - **Calculadora:**
    - sem Negócio configurado, a tela "Configure seu negócio primeiro" ganha o cartão "Ou teste um preço agora", com as três perguntas e o botão "Testar preços";
    - depois do teste, a Calculadora funciona com o negócio provisório, e o aviso fixo "Teste rápido, com valores provisórios" diz o que falta (outras contas fixas e imposto). O aviso tem os botões "Preencher o Negócio" e "Mudar os valores";
    - as respostas ficam guardadas no aparelho (`teste-rapido:valores`);
    - com o Negócio configurado, o teste deixa de ser usado.
  - Versão v7.41.
- **Validação:**
  - **Unitários:** com R$ 800 de aluguel, 44 h por semana e R$ 2.000 de retirada, o custo fixo é R$ 2.800 e a capacidade é 190,7 h; sem aluguel, funciona; sem horas, não funciona.
  - **Navegador:** `teste-rapido.spec.js` cobre:
    - o botão travado até haver as respostas;
    - o aviso com os valores e sem o aviso de regime;
    - as respostas mantidas ao trocar de aba;
    - "Mudar os valores" e "Preencher o Negócio";
    - acessibilidade nos dois temas.
- **Riscos e limitações:**
  - O preço provisório fica abaixo do real, porque faltam contas fixas e imposto. O aviso diz isso.
  - Serviços salvos no teste continuam salvos e passam a usar o Negócio quando ele for preenchido.
- **Próximos passos:** nenhum.
