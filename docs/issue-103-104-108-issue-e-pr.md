# Issues #103, #104 e #108 — Pontos da revisão externa de 02/12/2026 que não dependiam de definição

## Issues
- **#103 (Nova função):** o app não avisava quando um MEI chegava perto do teto de faturamento ou passava dele. A revisão citava R$ 81 mil, mas a LC 238/2026 (21/10/2026) muda o teto: R$ 81.000 até 2026, R$ 110.000 em 2027 e R$ 140.000 a partir de 2028.
- **#104 (Correção):** a mensagem de boas-vindas do robô sugeria mandar a foto da nota de compra e, logo abaixo, pedia para não mandar documentos pessoais. Uma nota pode trazer nome, CPF e endereço de quem comprou.
- **#108 (Correção):** `/robots.txt` respondia 404 e não havia sitemap.

## PR
- **O que mudou:**
  - `src/calculos.js`:
    - `TETOS_MEI` e `tetoMei(ano)`;
    - `situacaoTetoMei(faturamentoMes, ano)`, com níveis "ok", "atencao" (a partir de 80%, inclusive) e "acima" (só acima do teto), média mensal e o teto do ano seguinte quando muda.
  - **Painel** (`AvisoTetoMei.jsx`), só no MEI e nos dois modos:
    - compara o faturamento planejado do ano (serviços e aluguel de cadeira × 12) com o teto do ano;
    - diz se o faturamento caberia no teto do ano seguinte;
    - lembra que a venda de produtos também conta.
  - **Negócio:** no MEI, mostra o teto do ano, a média mensal, o teto do ano seguinte e a regra do teto proporcional para quem abre no meio do ano.
  - **FAQ:** pergunta nova "Qual é o teto de faturamento do MEI, e o que muda com a lei nova?".
  - **Robô:** o exemplo da nota pede para cobrir nome, CPF e endereço de quem comprou, e o aviso cita clientes, CPF, comprovantes e documentos com dados pessoais. A FAQ acompanha. O Aviso de Privacidade (item 4) já dizia isso, então a versão dos termos não muda.
  - `public/robots.txt` (indexação liberada, com o sitemap) e `public/sitemap.xml`.
  - Versão v7.37.
- **Validação:**
  - **Unitários:**
    - tetos de 2018, 2026, 2027, 2028 e 2040;
    - fronteiras de 80% e do teto em 2026, 2027 e 2028;
    - teto do ano seguinte;
    - texto de boas-vindas do robô.
  - **Navegador:**
    - `teto-mei.spec.js`, com o relógio fixado: o exemplo como MEI passa do teto em 2026 (R$ 103.549,45; 128%) e fica perto dele em 2027 (94%); o Simples não mostra o aviso; acessibilidade nos dois temas;
    - `arquivos-publicos.spec.js`, para o robots e o sitemap;
    - suíte completa.
- **Riscos e limitações:**
  - A venda de produtos ainda não entra na conta do teto. Ela depende da #109.
  - O teto de 2028 está condicionado à previsão orçamentária prevista na lei. Se mudar, basta atualizar `TETOS_MEI`.
- **Próximos passos:** #109 (margem e imposto da revenda).
