# Issues #109 e #111 — Revenda pelo Anexo I e venda de produtos na DRE

## Issues
- **#109 (Correção):** no Estoque, a margem de um produto era só preço menos custo, sem imposto e sem taxa da maquininha. A revenda é comércio e, no Simples, vai para o Anexo I, não para o Anexo III dos serviços. O Daniel confirmou o Anexo I em 03/12/2026.
- **#111 (Melhoria):** decisão do Daniel (03/12/2026) de levar a venda de produtos para a DRE do Painel.

## PR
- **O que mudou:**
  - `src/calculos.js`:
    - `ANEXO_I`, conferido no texto da LC 123/2006 no Planalto (redação da LC 155/2016);
    - `nd.impostoRevendaPct` e `nd.aliqInfoRevenda`, só no Simples, com o mesmo RBT12;
    - `calcularProdutoRevenda`: margem bruta e margem depois do imposto e da taxa média;
    - `totaisRevenda`: soma do mês;
    - `montarDRE(…, revenda)`: receita de produtos, imposto, CMV e taxa;
    - ponto de equilíbrio em atendimentos com a margem dos produtos por atendimento.
  - `src/produtosRevenda.js`: leitura dos produtos, compartilhada por Estoque e Painel.
  - **Estoque:**
    - campo "Vendas por mês (estimativa)";
    - margem bruta e margem depois do imposto e da taxa, com a explicação do Anexo I, do MEI ou do regime não definido, e da taxa média;
    - cartão do produto com a margem descontada e a previsão do mês;
    - resumo das vendas previstas.
  - **Painel:**
    - a DRE separa a receita de serviços e a de produtos e mostra o custo dos produtos vendidos (com parceiros, a linha "(+) Venda de produtos");
    - o cartão de horas paradas soma a margem dos produtos;
    - o aviso do teto do MEI considera os produtos;
    - planilha e memorial com as mesmas linhas.
  - **FAQ:** pergunta nova "Como o app calcula o imposto e a margem dos produtos que eu revendo?", e a pergunta do teto do MEI atualizada.
  - Versão v7.38.
- **Validação:**
  - **Unitários:**
    - tabela do Anexo I e fronteiras;
    - imposto da revenda por regime;
    - margem do produto;
    - totais;
    - DRE com e sem produtos;
    - ponto de equilíbrio;
    - horas paradas fechando com a margem dos produtos.
  - **Navegador:** `revenda.spec.js` cobre:
    - Estoque com 4% de Anexo I;
    - Painel com receita de produtos de R$ 500 e resultado de R$ 606,06;
    - acessibilidade nos dois temas.
  - Suíte completa.
- **Riscos e limitações:**
  - Os fechamentos de meses passados ainda não incluem produtos.
  - A comissão sobre venda de produtos não é considerada.
  - Sem formas de pagamento completas, a taxa da maquininha do produto fica em zero, e o app avisa.
- **Próximos passos:**
  - venda de produtos no fechamento do mês;
  - produtos no exemplo (#87).
