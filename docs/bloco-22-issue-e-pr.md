# Bloco 22 — Issue e Pull Request

Issue e PR criados direto pelo Claude no GitHub.

## Issue #60 — [Melhoria] Mais profissões da beleza no cadastro e nos serviços sugeridos

**Tipo:** Melhoria

### Objetivo
Hoje o cadastro tem cinco segmentos: Barbearia, Salão de Cabeleireiro, Manicure / Nail Designer, Estética Avançada e Espaço Misto. Ficam de fora profissões comuns entre as empreendedoras da beleza, como trancistas, designers de sobrancelha e de cílios e maquiadoras. Nas entrevistas da semana do hackathon também apareceram serviços de salão que não estavam na lista, como escova, alongamento capilar e cuidados com cachos.

### Escopo
- [ ] Segmentos novos: **Tranças e Penteados**, **Sobrancelhas e Cílios** e **Maquiagem**, cada um com ícone, termo para o negócio ("espaço", "studio"), serviços sugeridos e insumos sugeridos.
- [ ] Rótulos mais amplos, sem mudar os ids: **Manicure, Pedicure e Nail Designer** e **Estética e Depilação**.
- [ ] Mais serviços sugeridos em salão, manicure, estética e espaço misto.
- [ ] Continuar sem nenhum valor pré-preenchido: os serviços e insumos sugeridos trazem só nome e categoria (ou nome e modo, nos insumos).
- [ ] Teste unitário dos dados dos segmentos e teste E2E do cadastro e da Calculadora.

### Critério de aceite
- Quem já escolheu um segmento continua com ele (ids antigos preservados).
- As oito opções cabem no celular sem rolagem lateral.
- Ao trocar o segmento, a Calculadora sugere os serviços dele.
- Todos os testes, o lint, o Knip e o orçamento de tamanho passando.

## Pull Request — Bloco 22

Fecha #60 e #62.

### O que mudou
- **Três profissões novas no cadastro e no Perfil do negócio:**
  - **Tranças e Penteados** (ícone de ondas): box braids, tranças nagô, twist, manutenção de tranças e penteado. Insumos: cabelo sintético (jumbo), gel ou pomada, mousse e elásticos.
  - **Sobrancelhas e Cílios** (ícone de olho): design de sobrancelha, design com henna, brow lamination, extensão de cílios, manutenção de cílios e lash lifting. Insumos: henna, fios para extensão, cola, microbrush e removedor de cola.
  - **Maquiagem** (ícone de pincel): maquiagem social, de noiva, maquiagem + penteado, penteado e curso de automaquiagem. Insumos: base e corretivo; pó, blush e iluminador; cílios postiços; esponja; demaquilante.
- **Rótulos mais amplos, com os mesmos ids:** "Manicure / Nail Designer" virou **Manicure, Pedicure e Nail Designer**; "Estética Avançada" virou **Estética e Depilação**. Quem já tinha escolhido esses segmentos não precisa fazer nada.
- **Mais serviços sugeridos:**
  - salão: escova, alongamento capilar e tratamento para cachos (os dois últimos apareceram nas entrevistas);
  - manicure: unha de fibra de vidro, manutenção de alongamento, blindagem de unha e spa dos pés, além de gel ou fibra de vidro nos insumos;
  - estética: depilação com cera, depilação com linha e drenagem linfática, além de cera depilatória nos insumos;
  - espaço misto: design de sobrancelha e maquiagem social.
- **Nenhum valor inventado:** como antes, os serviços sugeridos trazem só nome e categoria, e os insumos, só nome e modo de custo. Preço, custo e tempo continuam vindo da pessoa.
- **Pisos salariais sem mudança:** a convenção coletiva usada no app só traz pisos para barbeiro e cabeleireiro, manicure e pedicure, auxiliar, recepcionista e gerente. Para as profissões novas não há piso nessa fonte, e por isso nenhum foi acrescentado.
- **Testes novos:** `src/dados/segmentos.test.js` (6 testes) e `tests/e2e/segmentos.spec.js` (2 testes, no celular e no computador).
- **Verificação automática:** o `ubuntu-latest` do GitHub passou a ser o Ubuntu 26.04, onde o Playwright 1.56 não instala o navegador dos testes. Os dois workflows agora rodam fixos no Ubuntu 24.04, o mesmo do último sucesso em `main` (#62).
- **Versão do app:** v7.27.

### Como foi validado
- **Testes unitários:** 130 passando (124 que já existiam e 6 novos). O teste novo confere ids e rótulos únicos, os ids antigos preservados, serviços e insumos sem valor e um termo com artigo para cada segmento.
- **Testes E2E:** os 44 que já existiam passando sem mudança nos valores esperados, e mais 4 novos (2 testes, no celular e no computador). Os novos conferem que as oito opções aparecem no cadastro sem rolagem lateral e que, ao trocar o segmento para Maquiagem, a Calculadora sugere os serviços de maquiagem e o nome escolhido preenche só o nome.
- **Conferência visual no celular (390 px):** a lista de oito segmentos e os nove nomes sugeridos de manicure quebram de linha sem cortar texto.
- **Outras verificações:** `npm run lint` e `npm run knip` sem erros; build funcionando; orçamento de tamanho dentro do limite (primeira tela com 115,2 KB, limite de 150 KB).

### Riscos e limitações
- A lista de segmentos no cadastro ficou mais longa (oito opções). No celular ela cabe numa tela, mas pede um pouco de rolagem vertical em aparelhos pequenos.
- Os nomes de serviços e insumos sugeridos são uma lista inicial da equipe; vale revisar com profissionais de cada área no piloto.
- O observatório continua com salões e barbearias; as profissões novas ainda não têm estabelecimentos levantados.

### Próximos passos
- Revisar os nomes sugeridos com trancistas, designers de sobrancelha e maquiadoras no piloto.
- Levantar estabelecimentos dessas profissões para o observatório.
