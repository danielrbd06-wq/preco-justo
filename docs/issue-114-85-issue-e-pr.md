# Issues #114 e #85 — Produtos no fechamento do mês e margem de segurança amarela

## Issues
- **#114 (Melhoria):** a #111 levou a venda prevista de produtos para a DRE do Painel, mas os fechamentos de meses passados continuavam só com serviços.
- **#85 (Melhoria):** a margem de segurança ficava verde sempre que positiva. No exemplo, 8,4% de folga aparece em verde. Decisão do Daniel (03/12/2026): amarelo quando a margem for menor que a maior queda de faturamento do próprio salão.

## PR
- **O que mudou:**
  - `src/calculos.js`:
    - `vendaProdutosNoMes`: receita, custo, imposto do Anexo I e taxa por produto;
    - `montarDREMensal` e `receitaDoSalao` somam os campos de produtos do fechamento; fechamentos antigos não mudam;
    - `quedaDeReferencia`: com 3 ou mais fechamentos, (média − mês mais fraco) ÷ média; sem isso, 100 − o mês mais baixo da sazonalidade; sem nenhum dos dois, null;
    - `nivelMargemSeguranca`: negativa, atencao ou ok.
  - `src/produtosRevenda.js`: `lerMovimentosEstoque`, usado também pelo Estoque.
  - **Fechamento do mês:**
    - bloco "Venda de produtos no mês", com as unidades vendidas de cada produto e as saídas do Estoque no mês como referência;
    - receita e margem dos produtos no resumo e no lucro do mês;
    - campos `produtosVendidos` e `*ProdutosSnapshot` gravados;
    - produtos já excluídos continuam no fechamento salvo.
  - **Painel:**
    - margem de segurança em vermelho, amarelo ("folga pequena") ou verde, com a frase que compara com o mês mais fraco ou com a sazonalidade, ou que pede 3 fechamentos ou a sazonalidade;
    - a planilha ganha a "Queda de receita de referência (%)".
  - **FAQ:** a regra do amarelo na pergunta da margem de segurança, e o fechamento na pergunta da revenda.
  - Versão v7.40.
- **Validação:**
  - **Unitários:**
    - venda do mês;
    - DRE do mês com e sem produtos;
    - receita do salão;
    - queda por fechamentos (20%), com cota-parte, sem queda, pela sazonalidade (15%, junho) e sem dados;
    - os três níveis da margem.
  - **Navegador:** `fechamento-produtos.spec.js` cobre o fechamento com 4 pomadas (R$ 200 de receita, R$ 112 de margem) e a DRE do mês com as linhas de produtos. Também cobre a margem de 8,4% pedindo dados sem histórico e ficando amarela com a sazonalidade de junho em 80.
  - Suíte completa.
- **Riscos e limitações:**
  - O fechamento usa o preço e o custo cadastrados hoje para cada produto.
  - A sugestão pelas saídas do Estoque é só informativa.
  - Com menos de 3 fechamentos e sem sazonalidade, a margem fica verde e o app pede os dados.
- **Próximos passos:** comissão sobre a venda de produtos (#115).
