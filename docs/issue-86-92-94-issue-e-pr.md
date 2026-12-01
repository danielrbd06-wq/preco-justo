# Issues #86, #92 e #94 — Exemplo com a equipe, prévia do link e ajustes de texto

## Issues
- **#86 (Correção):** o exemplo mostrava "Profissionais: 0 ativo(s)", mas a capacidade usa 2 profissionais e os serviços pagam 30% de comissão.
- **#92 (Melhoria):** título e descrição da página ainda falavam só em salões e barbearias, e o link compartilhado aparecia sem imagem.
- **#94 (Correção):** plural "profissionalis" (Negócio) e "profissional(is)" (Painel); busca cortada no celular; depreciação sugerida com "cadeiras, secadores" para todos os segmentos; texto de 11 px na FAQ.

## PR
- **O que mudou:**
  - **#86:** o exemplo traz "Ana (exemplo)" e "Bia (exemplo)", comissionadas a 30%, com 58 e 57 atendimentos (os 115 do mês). A Maria é a dona e cuida da gestão (pró-labore). Foram duas comissionadas, e não a dona mais uma, porque com a dona a 0% a comissão média da equipe seria 15%, diferente dos 30% dos serviços. Os serviços do exemplo usam a comissão própria, então os preços não mudam (R$ 199,09, R$ 118,99, R$ 50,16).
  - **#92:**
    - novo título e nova descrição;
    - marcações Open Graph e `twitter:card`;
    - imagem 1200 × 630 em `public/og-preco-justo.jpg` (50 KB, fora do cache offline);
    - descrição do manifesto atualizada;
    - o próprio site entra na lista de endereços conhecidos do teste de serviços externos, porque o Open Graph exige endereço absoluto.
  - **#94:**
    - plural certo nos dois lugares;
    - busca "Buscar serviço";
    - "Depreciação de equipamentos e móveis" para quem começa do zero (o exemplo do salão continua como está);
    - texto da FAQ em 12 px.
  - Versão v7.34.
- **Validação:** teste do assistente ajustado (sem equipe: sem comissão; com a equipe do exemplo: comissão média de 30%); suíte completa, Biome e Knip; prévia conferida na imagem gerada.
- **Riscos e limitações:** num negócio com equipe cadastrada, um serviço novo que vem do assistente adota a comissão média da equipe, como já fazia a Calculadora. No exemplo, isso agora vale 30%. O WhatsApp guarda a prévia antiga de links já compartilhados por algum tempo.
- **Próximos passos:** exemplos por segmento (#87), que dependem de dados da equipe.
