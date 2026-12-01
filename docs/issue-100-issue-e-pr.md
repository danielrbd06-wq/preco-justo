# Issue #100 — Acessibilidade ao editar um serviço salvo

## Issue (Correção)
Durante a #81, o teste automático de acessibilidade (axe) mostrou duas violações ao editar a escova do exemplo, nos dois temas: os campos de valor dos custos variáveis sem rótulo e as fatias da rosca "Pra onde vai cada real" com papel de imagem sem texto alternativo. O teste geral só abria um serviço novo, sem custos nem gráfico.

## PR
- **O que mudou:**
  - `CampoMoeda` aceita `rotulo` (nome acessível quando o campo não está dentro de um `Campo` com rótulo). O valor de cada custo variável lê "Valor por atendimento de …", e o nome do item ganhou "Nome do item".
  - A rosca do preço fica fora do leitor de tela (`aria-hidden`), porque a legenda ao lado já traz os mesmos números, e sem parada de foco (`rootTabIndex={-1}`). A animação continua.
  - `tests/e2e/acessibilidade.spec.js` passa a abrir um serviço salvo para editar, nos temas claro e escuro.
  - Versão v7.36.
- **Validação:** teste de acessibilidade com a edição, nos dois temas e nas duas telas; suíte completa, Biome e Knip.
- **Riscos e limitações:** nenhum visual; só atributos de acessibilidade.
- **Próximos passos:** nenhum.
