# Contexto do Projeto — Preço Justo

> **Leia este arquivo antes de qualquer mudança.** Vale para qualquer pessoa ou agente de IA, de qualquer modelo, que for trabalhar neste repositório.

## 1. O que é o projeto

Aplicativo (PWA) de **precificação e gestão gerencial** para pequenos e médios negócios do setor de beleza — principalmente **salões de beleza e barbearias** — no estado da **Bahia**, com possível expansão para o Nordeste.

- **Diferencial:** vai além da calculadora que para na margem de contribuição. Integra contabilidade gerencial: markup divisor, custeio, três pontos de equilíbrio (contábil, financeiro e econômico), ponto de equilíbrio pelo mix (MCP), GAO, DRE por competência, Simples Nacional com alíquota efetiva e Fator R.
- **Público:** profissionais de beleza geralmente **leigos em contabilidade**. O desafio central do produto é tornar a conta correta compreensível sem simplificá-la errado.
- **Visão de médio prazo:** mapa de Feira de Santana para análise de densidade e concorrência, observatório de mercado e benchmarking regional com dados de sindicatos oficiais.

## 2. Restrições (inegociáveis)

- **Proibido inventar dados.** Use apenas dados de fontes oficiais (sindicatos como SINDBEFS) e dados informados pelo próprio empreendedor. Quando não houver fonte, mostre isso ("aguardando fonte oficial") em vez de preencher com estimativa.
- **Conformidade tributária:** respeitar o regime aplicável (MEI, Simples Nacional — LC 123/2006, Fator R). Nenhum imposto incidente pode ser omitido.
- **LGPD:** dados financeiros e operacionais tratados como confidenciais. Hoje ficam salvos apenas no dispositivo do usuário (localStorage).
- **Travas de validação:** o sistema deve bloquear ou sinalizar dados matematicamente inconsistentes (percentuais somando 100% ou mais, jornadas irreais, custos zerados).
- Toda documentação e texto de interface em **português do Brasil**.

## 3. Fluxo de trabalho obrigatório

### Issues e Pull Requests
1. Crie uma **Issue** no GitHub para cada tarefa, classificada como **Correção**, **Melhoria** ou **Nova função**.
2. Toda entrega entra por **Pull Request**. Nada vai direto para a `main`.
3. Todo PR deve:
   - mencionar a Issue relacionada (`Refs #N` ou `Closes #N`);
   - explicar o que mudou;
   - descrever como foi validado;
   - registrar riscos, limitações e próximos passos.
4. Mantenha **este arquivo** atualizado quando o padrão ou o estado do projeto mudar.
5. O **`CLAUDE.md`** na raiz resume estas regras para o Claude Code (comandos de validação, convenções, decisões em vigor e armadilhas conhecidas) e importa este arquivo, para que ele entre em toda sessão. Quando uma regra ou decisão mudar, atualize os dois juntos (Issue #120).

### Interface (Motion Principles)
Siga a skill **Motion Principles**: https://github.com/kylezantos/design-principles

Toda interface deve ter, quando fizer sentido:
- lazy loading;
- skeleton screens no carregamento;
- animações suaves de entrada e saída;
- estados de progresso em elementos interativos;
- feedback visual para ações do usuário;
- transições consistentes entre telas, cards, modais e listas.

Antes de finalizar, revise a interface como **designer de produto sênior** e corrija o que parecer brusco, travado, genérico ou amador.

### Esteira de qualidade (aplicar quando fizer sentido para o porte do projeto)
1. **Observabilidade:** Sentry, Datadog, New Relic, OpenTelemetry.
2. **Qualidade e lint:** arch-contract, Biome, Commitlint, Knip, Stryker.
3. **Testes:** unitários, integração, end-to-end, Codecov, Playwright, Endtest.
4. **Segurança e operação:** rate limit, revisão de segurança, performance budget, separação backend/frontend, termos de uso e política de privacidade aprovados pelo jurídico.
5. **Arquitetura:** evitar overengineering e gargalos; componentizar desde o início; DRY com critério, sem abstrações prematuras; **não reconstruir componentes que já existem** (ex.: `CampoNumero`, `Campo`, `Ajuda`, `SecaoColapsavel`, `SemaforoDiagnostico`).

## 4. Arquitetura atual

- **React 18 + Vite 5 + Tailwind CSS 3**, fonte **Poppins** local (`@fontsource/poppins`), gráficos com **Recharts**, ícones **lucide-react**, exportação Excel com **xlsx**, mapa com **Leaflet** 1.9.4 sobre o **OpenStreetMap**.
- PWA via **vite-plugin-pwa** (instalável, funciona offline).
- **Carregamento (Bloco 18):** a biblioteca do Excel é carregada só quando a pessoa pede uma planilha (`carregarXLSX()`, com desestruturação para o build levar só o que é usado), e o mapa é carregado só no Observatório (`React.lazy`). React e gráficos ficam em arquivos próprios (`manualChunks` no `vite.config.js`). Botões de ação demorada usam **`useAcaoComProgresso`** (evita clique duplo e mostra "Gerando…"). Hooks sempre antes de qualquer `return` condicional; o Biome acusa se não estiverem.
- **Orçamento de tamanho (Bloco 18, apertado no 21):** `npm run orcamento` (depois do build; também roda no CI) mede os arquivos compactados: primeira tela ≤ 150 KB (era 270), maior arquivo ≤ 130 KB, total ≤ 450 KB. Biblioteca nova e grande deve ser carregada sob demanda; aumentar um limite só com justificativa no PR.
- **Telas e componentes divididos por arquivo (Bloco 21).** Até a v7.25 tudo ficava em `src/App.jsx` (~12.400 linhas); agora:
  - `src/App.jsx`: só a casca (tema, cabeçalho, abas, folhas por cima da tela).
  - `src/telas/`: uma pasta ou arquivo por aba — `negocio/` (`Negocio.jsx`, `Onboarding.jsx`, `DiagnosticoSimples.jsx`, `Profissionais.jsx`, `FormasPagamento.jsx`, `CopiaSeguranca.jsx`, `InsumosCompartilhados.jsx`), `calculadora/` (`Calculadora.jsx`, `CustosEComissao.jsx`, `Biblioteca.jsx`, `Resultados.jsx`), `painel/` (`Painel.jsx`, `DRECard.jsx`, `FechamentoMensal.jsx`, `Evolucao.jsx`, `ProjecaoCaixa.jsx`, `meses.js`), `Estoque.jsx`, `Observatorio.jsx`, `Faq.jsx`.
  - `src/componentes/`: peças usadas por mais de uma tela — `base.jsx` (esqueletos, aviso rápido, botão com progresso, selos, semáforo, rede de segurança), `campos.jsx` (campos, "?" e seções), `salvamento.jsx` (salvar sozinho, rascunhos, cópia de segurança), `folhas.jsx` (explicação do FAQ, documentos legais, tela de aceite), `marca.jsx`, `AvisoNovaVersao.jsx`, `GraficoRoscaPreco.jsx`.
  - `src/dados/`: dados fixos — `faq.js`, `segmentos.js`, `negocio.js` (negócio vazio e exemplo), `referencias.js` (estabelecimentos coletados e referência salarial, com fonte).
  - Base: `src/tema.js` (cores e `useT`), `src/armazenamento.js` (guardar no aparelho, rascunhos, apagar tudo), `src/planilhas.js` (Excel sob demanda), `src/versao.js` (`VERSAO_APP`).
- **Abas sob demanda (Bloco 21):** Negócio e Calculadora vêm com o app; Painel, Estoque, Observatório e FAQ (e os gráficos que usam) baixam quando a aba é escolhida (`CARREGAR_ABA` + `React.lazy` no `App.jsx`, com o mesmo esqueleto da troca de aba). O desenho da rosca do preço também (`RoscaPizza.jsx`): a legenda aparece na hora e um anel de carregamento do mesmo tamanho segura o lugar.
- **Contas em `src/calculos.js`** (funções puras, sem React): leitura de valores, Simples Nacional, motores de preço (Modo A e B), custos variáveis, comissão e taxa médias, DRE, pontos de equilíbrio, pacote e comparação com a concorrência. Testadas em `src/calculos.test.js`.
- `src/MapaConcorrencia.jsx`: mapa do Observatório (`src/telas/Observatorio.jsx`), carregado sob demanda (`React.lazy`) para o Leaflet não pesar no resto do app.
- Persistência: `window.storage` com fallback para `localStorage` (`listarComFallback()`), tudo no dispositivo do usuário.
- Autenticação com Supabase: **pausada** (não está em uso nesta versão).
- Deploy: **Vercel**, conectada a este repositório (push na `main` = deploy; cada PR ganha URL de preview).

## 5. Estado atual e próximos passos

As melhorias foram organizadas em **blocos** (os 7 da análise inicial e os seguintes), um PR por bloco, por ordem de risco e dependência (detalhes em `docs/analise-critica.md`).

| Bloco | Conteúdo | Status |
|---|---|---|
| 1 | Travas de jornada (31 dias / 24 h), modo "por duração" como padrão em novo custo variável, aviso de regime indefinido na Calculadora | ✅ Implementado (`docs/bloco-1-issues-e-pr.md`) |
| 2 | Dicas "?" com link para a explicação completa do FAQ; rótulo "dado real" / "exemplo" / "projeção" no DRE; aviso de coleta única no Observatório; correção do "Carregar exemplo" (Issue #4) | ✅ Implementado (`docs/bloco-2-issues-e-pr.md`) |
| 3 | Fator R/Anexo em linguagem natural (padrão semáforo); escada dos 3 pontos de equilíbrio com margem de segurança; leitura de valores no padrão brasileiro (Issue #11); percentuais com vírgula | ✅ Implementado (`docs/bloco-3-issues-e-pr.md`) |
| 4 | Comissão média da equipe ponderada pelos atendimentos; aluguel de cadeira nos dois lados (dono recebe: receita; profissional que aluga: custo fixo ou % por serviço) | ✅ Implementado (`docs/bloco-4-issues-e-pr.md`) |
| 5 | Taxa média de recebimento: formas de pagamento no Negócio (dinheiro, Pix, débito, crédito à vista e parcelado) com média ponderada, usada por serviço como a comissão média; ajustes visuais da Calculadora | ✅ Implementado (`docs/bloco-5-issues-e-pr.md`) |
| 6 | Observatório: mapa da concorrência (Leaflet + OpenStreetMap) em Feira de Santana, Irará e Salvador, com marcação por toque; preços dos concorrentes anotados pelo usuário e comparação com os preços dele (mediana, faixa e piso), com raio de distância | ✅ Implementado (`docs/bloco-6-issues-e-pr.md`) |
| 7 | Polimento visual (decidido com o Daniel): quebra de linha equilibrada (`text-wrap`), largura máxima de linha, rótulos sem vão ao quebrar, seções do Negócio sem linhas divisórias redundantes, títulos de seção sem corte, selos longos como nota de rodapé | ✅ Implementado (`docs/bloco-7-issue-e-pr.md`) |
| 8 | Esteira de qualidade: contas separadas em `src/calculos.js`, 38 testes das contas (Vitest), testes no navegador (Playwright) e verificação no GitHub (Actions) em cada PR | ✅ Implementado (`docs/bloco-8-issue-e-pr.md`) |
| 9 | Não perder trabalho: o que foi digitado sobrevive à troca de aba, ao recarregar e à atualização (auto-salvar descarrega pendências; rascunhos do serviço novo e do fechamento); aviso "Nova versão disponível"; cópia de segurança (baixar e restaurar) | ✅ Implementado (`docs/bloco-9-issues-e-pr.md`) |
| 10 | Excel do Observatório: botão "Baixar planilha (Excel)" no Observatório (Sobre, Concorrentes, Preços anotados, Comparação de preços) e as mesmas abas no relatório completo do Painel | ✅ Implementado (`docs/bloco-10-issue-e-pr.md`) |
| 11 | Lei do Salão-Parceiro: tipo "Profissional-parceiro" (cota-parte, CNPJ, contrato homologado), imposto e taxa da maquininha só sobre a parte do salão, DRE com valor cobrado − cota-parte, fechamento mensal e FAQ | ✅ Implementado (`docs/bloco-11-issue-e-pr.md`) |
| 12 | Termos de Uso e Aviso de Privacidade preliminares (v0.1): tela de aceite, leitura dos textos no app, FAQ → Privacidade e termos, "Apagar todos os dados deste aparelho" | ✅ Implementado (`docs/bloco-12-issue-e-pr.md`) |
| 13 | Lembrete de cópia de segurança depois de salvar o fechamento do mês; rascunho automático no Observatório (concorrente e preço) e no Estoque (produto e movimentação) | ✅ Implementado (`docs/bloco-13-issues-e-pr.md`) |
| 14 | Fonte Poppins dentro do app (`@fontsource/poppins`, sem Google Fonts, no cache offline); Aviso de Privacidade v0.2 com dois terceiros e teste que barra endereço externo não declarado | ✅ Implementado (`docs/bloco-14-issue-e-pr.md`) |
| 15 | Biome (lint e formatação) no CI, código todo formatado, 16 testes de casos-limite e piso de cobertura com ramos (calculos.js: 71,8% → 92,9% dos ramos) | ✅ Implementado (`docs/bloco-15-issue-e-pr.md`) |
| 16 | Régua única com parceiros (opção C): Evolução, sazonalidade, anomalia e projeção na receita do salão; equivalência em valor cobrado na escada, no memorial e no Excel; linha do ponto de equilíbrio sempre visível no gráfico | ✅ Implementado (`docs/bloco-16-issue-e-pr.md`) |
| 17 | Os 23 avisos do Biome revisados (17 corrigidos, 6 justificados) e regras de volta a erro; rascunhos do serviço novo e do fechamento com `useRascunho` | ✅ Implementado (`docs/bloco-17-issues-e-pr.md`) |
| 18 | Excel carregado sob demanda, React e gráficos em arquivos próprios, orçamento de tamanho no CI (primeira tela: 354 → 259 KB compactados) | ✅ Implementado (`docs/bloco-18-issue-e-pr.md`) |
| 19 | Knip, Commitlint e teste de mutação (Stryker): 20 testes novos de fórmula; pontuação de mutação das contas 67,7% → 83,9% | ✅ Implementado (`docs/bloco-19-issue-e-pr.md`) |
| 20 | Teste automático de acessibilidade (axe, WCAG 2.1 AA, 2 temas × 2 tamanhos) e correções: contraste dos botões, "?" fora do botão das seções, abas da Calculadora, rolagem pelo teclado | ✅ Implementado (`docs/bloco-20-issue-e-pr.md`) |
| 21 | `App.jsx` dividido por tela (12.400 linhas em 32 arquivos; 186 das 189 declarações com o código idêntico, conferido por script) e abas carregadas sob demanda: primeira tela de 259 → 114 KB compactados | ✅ Implementado (`docs/bloco-21-issue-e-pr.md`) |
| 22 | Profissões novas da beleza no cadastro (Tranças e Penteados, Sobrancelhas e Cílios, Maquiagem) e rótulos mais amplos (Manicure, Pedicure e Nail Designer; Estética e Depilação), com serviços e insumos sugeridos sem valores | ✅ Implementado (`docs/bloco-22-issue-e-pr.md`) |
| 23 | Modo simples (escolhido no cadastro ou no menu do topo): 4 abas, Painel com o mês em três números e o faturamento mínimo, seções opcionais escondidas, mesmas contas do completo; exemplo com Progressiva (R$ 199,09), Coloração (R$ 118,99) e Escova (R$ 50,16) | ✅ Implementado (`docs/bloco-23-issue-e-pr.md`) |
| 24 | Assistente no Telegram (teste): robô em `api/telegram.js` (função da Vercel) com o Gemini entende áudio, foto e texto e responde com o botão "Lançar no Preço Justo" (`#lancar=`); o app mostra a prévia e só grava depois da confirmação (contas fixas, jornada, pró-labore, MEI e DAS, serviços e compras pela foto da nota) | ✅ Implementado (`docs/bloco-24-issue-e-pr.md`) |
| 25 | Página nova para testes: `/?novo` apaga os dados do app no aparelho e abre do zero; no robô, `/start novo` apaga a conversa anterior (Issue #74) | ✅ Implementado (`docs/issue-74-issue-e-pr.md`) |
| 26 | Robô mais rápido: pouco raciocínio na Gemini (`thinkingLevel: "low"` / `thinkingBudget: 0`), foto de até 1.600 px e "digitando…" contínuo (Issue #76) | ✅ Implementado (`docs/issue-76-issue-e-pr.md`) |
| 27 | Atalhos no cadastro: "Ver o exemplo pronto" sem preencher nada (modo simples, perfil do exemplo), "Você tem CNPJ?" com "Não tenho CNPJ" e "Pular esta parte" no último passo (Issue #78) | ✅ Implementado (`docs/issue-78-issue-e-pr.md`) |
| 28 | `/?novo` pergunta antes de apagar: com dados de um negócio no aparelho, a folha "Começar do zero?" oferece manter, apagar ou baixar uma cópia antes; `/?novo=demo` apaga sem perguntar, para os celulares de demonstração (Issue #80) | ✅ Implementado (`docs/issue-80-issue-e-pr.md`) |
| 29 | Assistente do Telegram nos textos legais (v0.3): Termos item 4, novo item 4 do Aviso (Telegram, Vercel e Google, faixa gratuita), aviso de privacidade obrigatório no primeiro lançamento vindo do robô (Issue #82) | ✅ Implementado (`docs/issue-82-issue-e-pr.md`) |
| 30 | Cartões de serviço: "Paga X% das contas fixas do mês" (`parteContasFixasCoberta`) no lugar do equilíbrio por serviço, que vira "se fosse o único serviço" no detalhe; "Margem/hora" (`margemPorHora`) no lugar de "R$/hora"; equilíbrio do mix em atendimentos no Painel simples (Issues #84 e #89) | ✅ Implementado (`docs/issue-84-89-issue-e-pr.md`) |
| 31 | Exemplo com a equipe (Ana e Bia, 30%, 115 atendimentos), título, descrição e prévia do link (Open Graph, `public/og-preco-justo.jpg`), plural de "profissionais", busca "Buscar serviço", depreciação genérica para quem começa do zero e FAQ em 12 px (Issues #86, #92 e #94) | ✅ Implementado (`docs/issue-86-92-94-issue-e-pr.md`) |
| 32 | Três bases de capacidade: total (tamanho do negócio), prática (total menos o "tempo em que não dá para atender", campo novo `tempoNaoProdutivoPct`, vazio = 0%) como base do custo fixo por hora, e agenda planejada; "custo das horas paradas" (`calcularHorasParadas`) na DRE, no cartão "Agenda e horas paradas" e no modo simples; preço da agenda de hoje (`precoComAgendaDeHoje`) só como alerta na Calculadora (Issue #81) | ✅ Implementado (`docs/issue-81-issue-e-pr.md`) |
| 33 | Acessibilidade ao editar um serviço salvo: rótulo no valor de cada custo variável (`CampoMoeda` com `rotulo`) e no nome do item; rosca "Pra onde vai cada real" fora do leitor de tela e sem parada de foco (a legenda traz os números); teste de acessibilidade cobre a edição (Issue #100) | ✅ Implementado (`docs/issue-100-issue-e-pr.md`) |
| 34 | Teto do MEI por ano com a LC 238/2026 (`TETOS_MEI`, `tetoMei`, `situacaoTetoMei`): aviso no Painel (discreto, amarelo a partir de 80%, vermelho acima do teto) e teto do ano no Negócio (Issue #103); boas-vindas do robô pede para cobrir nome, CPF e endereço na foto da nota e o aviso cita clientes, CPF e comprovantes (Issue #104); `robots.txt` e `sitemap.xml` em `public/` (Issue #108) | ✅ Implementado (`docs/issue-103-104-108-issue-e-pr.md`) |
| 35 | Revenda de produtos pelo Anexo I (`ANEXO_I`, `nd.impostoRevendaPct`) e margem do produto com imposto e taxa média (`calcularProdutoRevenda`) no Estoque (Issue #109); "Vendas por mês (estimativa)" em cada produto e venda prevista na DRE do Painel (`totaisRevenda`, `montarDRE(…, revenda)`), com reflexo no ponto de equilíbrio, nas horas paradas, no teto do MEI, na planilha e no memorial (Issue #111) | ✅ Implementado (`docs/issue-109-111-issue-e-pr.md`) |
| 36 | Segredo do robô fora do endereço: `?configurar` e `?diagnostico` só abrem uma página onde se digita o segredo, que vai por cabeçalho num POST (Issue #90, item 3); cartão "Assistente no Telegram (em teste)" na FAQ, com o link do robô liberado só depois do aviso de privacidade (`LINK_ROBO_TELEGRAM`, `AVISO_ANTES_DO_ROBO`) (Issue #106) | ✅ Implementado (`docs/issue-90-106-issue-e-pr.md`) |
| 37 | Venda de produtos no fechamento do mês (`vendaProdutosNoMes`, campos `*ProdutosSnapshot` e `produtosVendidos`; `montarDREMensal` e `receitaDoSalao` somam os produtos) (Issue #114); margem de segurança amarela quando é menor que a queda de receita do próprio salão (`quedaDeReferencia`: 3+ fechamentos ou a sazonalidade; `nivelMargemSeguranca`) (Issue #85) | ✅ Implementado (`docs/issue-114-85-issue-e-pr.md`) |
| 38 | Teste rápido na Calculadora antes de configurar o Negócio: três perguntas (aluguel, horas de atendimento por semana, retirada) viram um negócio provisório (`negocioTesteRapido`, 52 ÷ 12 semanas por mês, sem regime), com o aviso "Teste rápido, com valores provisórios" (Issue #95) | ✅ Implementado (`docs/issue-95-issue-e-pr.md`) |
| 39 | Limite de mensagens por dia no robô do Telegram (padrão 20, `LIMITE_MENSAGENS_DIA`), contado no Supabase (projeto `preco-justo`, São Paulo; tabela `limite_mensagens` e função `contar_mensagem`, só a chave secreta executa). Guarda só o código HMAC da conversa, o dia de Brasília e o total. **Desligado** até `SUPABASE_URL` e `SUPABASE_SECRET_KEY` existirem na Vercel (Issue #90, item 1) | ✅ Implementado, desligado (`docs/issue-90-item1-issue-e-pr.md`) |
| 40 | `CLAUDE.md` na raiz para o trabalho no Claude Code: regras que não podem falhar, fluxo Issue → PR → CI, comandos de validação, convenções, decisões em vigor (login, Observatório, robô, Sentry) e armadilhas conhecidas; importa este arquivo com `@CONTEXTO.md` (Issue #120) | ✅ Implementado (`docs/issue-120-issue-e-pr.md`) |
| 41 | e2e (Playwright) nas sessões do Claude Code na nuvem: com `CHROME_PATH` definido e fora do CI, `playwright.config.js` usa esse Chrome (`launchOptions.executablePath`); o CI do GitHub segue igual. Antes de cada axe, os testes esperam as animações e transições terminarem (`esperarAnimacoes`, em `tests/e2e/ajuda.js`), no lugar da espera fixa que deixava o contraste reprovar sem motivo (Issue #122) | ✅ Implementado (`docs/issue-122-issue-e-pr.md`) |
| 42 | Alertas de segurança das dependências: `npm audit fix` sem versões grandes, só no `package-lock.json` (22 → 17 alertas; o `cross-spawn`, crítico, corrigido). Os restantes ficam registrados em Pendências (Issue #124) | ✅ Implementado (`docs/issue-124-issue-e-pr.md`) |
| 43 | Playwright 1.56 → 1.66 e `@axe-core/playwright` 4.13 → 4.14 nos testes de navegador, para acompanhar o Chrome das sessões na nuvem; o CI segue baixando o navegador da versão instalada. O axe novo passou a cobrar a WCAG 2.5.3 ("rótulo no nome"): o cartão do serviço salvo (`Biblioteca.jsx`) perdeu o `aria-label` e as etapas do serviço novo (`Calculadora.jsx`) ganharam texto só para leitor de tela, sem mudar nada na tela (Issue #126) | ✅ Implementado (`docs/issue-126-issue-e-pr.md`) |
| 44 | Movimento reduzido completo: com "reduzir movimento" ligado no aparelho, uma regra geral (`transition: none !important`) desliga todas as transições, inclusive as escritas direto no elemento (cor do tema, abas, telas); o anel de carregamento continua girando. Teste e2e confere que, com o pedido ligado, a troca de aba e de tema não deixa nenhuma animação rodando (Issue #128) | ✅ Implementado (`docs/issue-128-issue-e-pr.md`) |
| 45 | `Negocio.jsx` dividido por seções (1.518 → 849 linhas): `DiagnosticoSimples.jsx`, `Profissionais.jsx`, `FormasPagamento.jsx`, `CopiaSeguranca.jsx` e `InsumosCompartilhados.jsx` em `src/telas/negocio/`, com as 8 funções idênticas (conferido por script); nada muda na tela (Issue #130) | ✅ Implementado (`docs/issue-130-issue-e-pr.md`) |

### Esteira de qualidade (Bloco 8) — vale para toda mudança
- **Toda conta nova ou alterada vai para `src/calculos.js`, com teste em `src/calculos.test.js`.** Os valores esperados devem ser conferidos à mão e explicados no teste. Caminhos de dado faltando ou zerado também ganham teste (bloco "casos-limite"). Piso de cobertura de `calculos.js`, `copiaSeguranca.js` e `termos.js` (Bloco 15): **95% das linhas, 90% das funções e 85% dos ramos**; abaixo disso, a verificação falha.
- **Lint e formatação (Biome, Bloco 15):** `biome.json` com o preset recomendado; `npm run lint` (`biome ci`, o mesmo do CI) e `npm run formatar` (corrige e formata). Rode `npm run formatar` antes de cada commit. Exceção a uma regra só com comentário `biome-ignore <regra>: <motivo>` ao lado do código. Todas as regras do preset valem como erro, inclusive `useExhaustiveDependencies` e `noArrayIndexKey` (revisadas no Bloco 17). Prefira corrigir: chave estável (`id`, nome) em listas e gráficos; função fixa fora do componente; ref para callbacks usados em efeitos (padrão do `MapaConcorrencia`). Só use `biome-ignore` quando a omissão for de propósito, como um gatilho de efeito ou um texto fixo. Commits só de formatação entram em `.git-blame-ignore-revs`.
- Testes de navegador em `tests/e2e/` (Playwright, celular 375 px e computador 1280 px): primeiro acesso, acessibilidade (axe), exemplo carregado, valores do Painel, todas as abas sem erro de JavaScript e sem rolagem lateral, Calculadora e Observatório. Fluxo novo importante ganha teste aqui.
- `.github/workflows/qualidade.yml` roda tudo em cada Pull Request para a `main`: `npm ci`, `npm run lint`, `npm run knip`, Commitlint nos commits do PR, `npm run test:cobertura`, os dois builds, `npm run orcamento` e `npm run test:e2e`.
- **Knip (Bloco 19):** `npm run knip` acusa arquivo, exportação ou dependência sem uso. Só exporte de um módulo o que outro arquivo importa.
- **Mensagens de commit (Bloco 19, `commitlint.config.js`):** título "Bloco N: resumo" (como nos PRs de bloco) ou um tipo curto — `feat`, `fix`, `docs`, `test`, `refactor`, `perf`, `chore`, `ci`, `style`, `build`, `revert` — seguido de dois-pontos e do resumo em português; até 120 caracteres. Mensagens criadas pelo GitHub ("Merge pull request…", "Update arquivo") são aceitas.
- **Teste de mutação (Bloco 19, Stryker):** `npm run test:mutacao` (~6 min) altera as fórmulas de `calculos.js` e mede quantas alterações os testes percebem. Mínimo: **80%** (estava em 67,7%; com os testes de fórmula do Bloco 19, 83,9%). Roda no workflow `mutacao.yml` quando `calculos.js` ou seus testes mudam. Conta nova deve vir com teste que confira a fórmula pela definição (ex.: `expect(r.markup).toBeCloseTo(preco / custoTotal, 10)`), não só o resultado final do exemplo. A `main` deve ter a regra de proteção exigindo a verificação **"Testes e build"** antes do merge.
- Rodar localmente: `npm test` (contas), `npm run test:cobertura`, `npm run build && npm run test:e2e` (navegador; na primeira vez, `npx playwright install chromium`; nas sessões do Claude Code na nuvem, o Playwright usa o Chrome de `CHROME_PATH` e não precisa instalar nada, Issue #122).
- Se um teste falhar porque a conta mudou de propósito, atualize o valor esperado **no mesmo PR** e explique a mudança na descrição.

### Onde fica cada coisa (Bloco 21) — vale para todo código novo
- **Não volte a juntar tudo no `App.jsx`.** Código de uma aba vai no arquivo dela, em `src/telas/`. Peça que passa a ser usada por uma segunda tela sobe para `src/componentes/` (procure lá antes de criar uma nova). Contas continuam em `src/calculos.js`; dados fixos, em `src/dados/`.
- Arquivo de tela passou de ~1.500 linhas? Divida pelas seções da tela, como em `telas/painel/`.
- Sem importação circular: tela importa de `componentes/`, `dados/` e da base; `componentes/` não importa de `telas/`.
- Imagem nova em `public/` que não precise funcionar offline (como a prévia do link) fica fora do cache: o `globPatterns` do PWA não inclui `png`/`jpg`.
- Aba nova entra em `CARREGAR_ABA` (sob demanda), a não ser que seja a primeira tela. Biblioteca grande nova só dentro de arquivo carregado sob demanda; o orçamento de 150 KB da primeira tela acusa no CI se escapar.
- `tests/e2e/sob-demanda.spec.js` confere que a primeira tela não baixa gráficos nem as abas não escolhidas.
- A cada bloco, `VERSAO_APP` sobe em `src/versao.js`.

### Assistente do Telegram (Bloco 24)
- `api/telegram.js` é uma função da Vercel (pasta `api/`, fora do app). Recebe o webhook do Telegram, manda áudio, foto ou texto para o Gemini e responde com um resumo e o botão "Lançar no Preço Justo". **Não guarda nada** (nem mensagem, nem arquivo, nem log com conteúdo).
- `src/assistente.js` tem as funções puras usadas pelos dois lados: limpar o JSON da IA (`limparDadosIA`), montar e ler o link (`montarLinkLancamento`, `decodificarLancamento`), o resumo do robô e a prévia/aplicação no app (`previaLancamento`, `montarCompras`). Testes em `src/assistente.test.js` e `src/assistenteTelegram.test.js` (Telegram e Gemini simulados).
- O app lê `#lancar=` ao abrir (e no `hashchange`), limpa o endereço e mostra a `FolhaAssistente` (`componentes/folhas.jsx`). Nada é gravado antes de "Lançar no app". E2E: `tests/e2e/assistente.spec.js`.
- Segredos só nas variáveis de ambiente da Vercel: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `GEMINI_API_KEY` (opcionais: `GEMINI_MODEL`, `APP_URL`, `TELEGRAM_CHATS_PERMITIDOS`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `LIMITE_MENSAGENS_DIA`). Ligar o robô: abrir `/api/telegram?configurar` e digitar o segredo na página; para testar a IA, `/api/telegram?diagnostico`. **O segredo nunca vai no endereço** (Issue #90, item 3): a página manda o segredo e a ação nos cabeçalhos `x-preco-justo-segredo` e `x-preco-justo-acao`, num POST.
- **Privacidade:** na faixa gratuita do Gemini o Google pode ler o conteúdo. Até contratar a faixa paga e revisar os termos com o jurídico, o robô avisa para usar só dados de exemplo. Desde a v0.3 dos textos (Issue #82), o Aviso de Privacidade descreve o assistente no item 4, e o primeiro lançamento vindo do robô pede para marcar o aviso (`CHAVE_AVISO_ASSISTENTE`, com a versão dos termos). Serviço novo do robô ou mudança no que ele envia: atualize o item 4 e suba `VERSAO_TERMOS`.
- **Limite de mensagens (Issue #90, item 1):** o contador no Supabase só liga quando `SUPABASE_URL` e `SUPABASE_SECRET_KEY` estão na Vercel. Sem elas, nada é contado. Se o Supabase falhar, o robô segue respondendo. O Supabase recebe só `codigoConversa` (HMAC-SHA256 do id da conversa com `TELEGRAM_WEBHOOK_SECRET`), o dia de Brasília e o total; linhas de antes de ontem são apagadas a cada contagem. **Decisão do Daniel (03/12/2026):** as variáveis só entram na Vercel depois que o Gemini pago estiver ativo e o Aviso de Privacidade (item 4) for atualizado uma vez só, para a v0.4, citando o Supabase e o Gemini pago.

### Modo simples e modo completo (Bloco 23) — vale para toda tela nova
- `src/modoApp.js` guarda o modo (`preco-justo:modo`, fora do `negocio:config`) e expõe `useModoApp()` → `{ simples, mudarModo }`. Quem nunca escolheu fica no completo.
- **O modo só esconde; nunca muda conta nem apaga dado.** Seção ou aba nova decide se aparece no simples (`{!simples && …}`); as contas continuam em `src/calculos.js`, iguais para os dois.
- Abas do simples: Negócio, Calculadora, Painel e FAQ (`abaVisivel`). Aba nova entra no completo por padrão.
- `tests/e2e/modo-simples.spec.js` confere as abas, o Painel simples, a troca pelo menu, a persistência e que a "Sobra" do simples é o resultado operacional do DRE.

### Acessibilidade (Bloco 20) — vale para toda tela nova
- `tests/e2e/acessibilidade.spec.js` roda o axe-core (WCAG 2.1 A e AA) nas telas principais, nos temas claro e escuro, no celular e no computador. Tela ou estado novo importante entra nessa lista. Chame `esperarAnimacoes(page)` antes de cada `AxeBuilder` (Issue #122). Ficam fora só o logotipo (`data-logotipo`, exceção de logotipo da WCAG 1.4.3) e o mapa do Leaflet.
- **Botão ou selo preenchido com texto por cima usa `t.primaryText` de fundo**, não `t.primary`: branco sobre `#7861FF` dá 4,24:1 (reprova para texto pequeno); sobre `#6247E0`, 6,0:1. `t.primary` fica para gráficos, bordas e áreas sem texto.
- Nada de controle dentro de controle (botão dentro de botão). Em cabeçalho clicável com um "?" dentro, use o padrão do `SecaoColapsavel`: botão cobrindo o cabeçalho, com `aria-label`, e o "?" por cima, como irmão.
- `role="tablist"` só pode ter filhos `role="tab"`; outros botões ficam fora dele.
- **Rótulo no nome (WCAG 2.5.3, cobrada pelo axe desde a Issue #126):** o nome de um botão para leitor de tela e comando de voz precisa conter o texto que aparece nele. Prefira deixar o próprio texto ser o nome e acrescentar o que faltar com `<span className="sr-only">`; use `aria-label` só em botão sem texto (só ícone).
- Área com rolagem própria (como a folha de texto) precisa de `tabIndex={0}`, para dar para rolar pelo teclado.
- **Reduzir movimento (Issue #128):** no `App.jsx`, dentro de `@media (prefers-reduced-motion: reduce)`, a regra `*, *::before, *::after { transition: none !important; }` desliga toda transição, inclusive a escrita em `style`. Transição nova já fica coberta; animação nova com `@keyframes` entra na lista de animações dessa mesma regra (o anel `animate-spin` fica de fora de propósito). O teste "reduzir movimento desliga transições e animações" (`acessibilidade.spec.js`) confere.

### Não perder trabalho (Bloco 9) — vale para todo formulário novo
- **Formulário que salva sozinho:** use `useAutoSalvar`. Ele já salva o que estiver pendente quando o componente sai da tela (troca de aba), quando a página é escondida ou fechada e quando o evento `EVENTO_SALVAR_PENDENTES` é disparado (antes de atualizar o app e de baixar a cópia de segurança).
- **Formulário com botão "Salvar"**: use o hook **`useRascunho(chave, estado, { aoRecuperar })`** (Bloco 13) com uma chave `rascunho:*`. Ele recupera o rascunho ao montar (se a pessoa ainda não começou a digitar), grava a cada mudança e apaga quando o estado volta ao inicial. Salvar e cancelar chamam `descartar()`. Mostre **`AvisoRascunhoRecuperado`**. Se o formulário fica fechado até um clique, o componente pai precisa reabri-lo quando houver rascunho (veja Observatório e Estoque). Todos os formulários com rascunho usam o hook (Bloco 17): serviço novo, fechamento do mês, Observatório (concorrente e preço) e Estoque (produto e movimentação). Opções: `ativo: false` pausa a gravação, como no serviço novo enquanto um serviço salvo está em edição; `dispensarAviso()` esconde o aviso sem apagar o rascunho. Não use o aviso do navegador ao sair como única proteção: ele não cobre a troca de aba.
- **Lembrete de cópia** (Bloco 13): depois de salvar o fechamento do mês aparece `LembreteCopia`, com o texto de `textoUltimaCopia` (em `copiaSeguranca.js`) e o botão que usa `baixarCopiaSeguranca`.
- **Atualização do app:** o PWA está em modo `prompt`. A versão nova é baixada em segundo plano e o componente `AvisoNovaVersao` mostra "Nova versão disponível — Atualizar agora". O app procura versão nova a cada 30 minutos e quando volta para a tela. O build de arquivo único usa uma versão vazia do registro (plugin em `vite.single.config.js`).
- **Cópia de segurança:** `src/copiaSeguranca.js` (funções puras, testadas). O arquivo `.json` leva todas as chaves salvas do app. Chave nova de armazenamento entra na cópia automaticamente, desde que use `salvarComFallback`. Se mudar o formato do arquivo, aumente `FORMATO_COPIA` e mantenha a leitura dos formatos antigos.
- **Testes de navegador:** `tests/e2e/nao-perder-trabalho.spec.js` cobre a troca de aba no Negócio, os rascunhos da Calculadora, do Estoque e do Observatório, o lembrete de cópia depois do fechamento e a cópia de ida e volta. Depois de `page.reload()`, espere 1 s antes de trocar de aba: o app abre a aba inicial sozinho ao terminar de carregar. Os passos comuns ficam em `tests/e2e/ajuda.js`.

### Regras de tipografia e espaçamento (Bloco 7)
- **Alinhamento sempre à esquerda. Não justificar texto:** em colunas estreitas e sem hifenização em português, o justificado abre "rios" de espaço entre as palavras e piora a leitura (WCAG 1.4.8). Decisão tomada com o Daniel.
- Parágrafos, itens de lista e rótulos usam `text-wrap: pretty` (sem palavra sozinha na última linha); títulos, `text-wrap: balance`.
- Parágrafos dentro do conteúdo têm largura máxima de **75 caracteres** (`main p { max-width: 75ch }`). Blocos com `text-center` continuam centralizados.
- Rótulo de campo é **bloco** (`block leading-snug`): em linha, ele herda a altura de linha do texto base e abre um vão ao quebrar.
- Cartões irmãos ficam a **12 px** (`space-y-3`), no Negócio e no Painel. Cartões com borda não levam linha divisória entre si.
- Título de seção pode quebrar linha; quem encurta (`truncate`) é o resumo ao lado.
- `Selo` com mais de 45 caracteres vira automaticamente nota de rodapé (mesma cor e ícone, sem fundo). Pílula só para rótulos curtos.

### Componentes de explicação (reutilize, não recrie)
- **`Ajuda`** — o "?" ao lado de um campo. Aceita `texto` (dica curta) e `faq` (id de uma pergunta de `FAQ_DADOS`, que adiciona o link "Entender melhor"). O balão é renderizado num portal com posição fixa, para não ser cortado por seções com `overflow: hidden` nem sair da tela no celular. `Campo`, `CampoPct` e `SecaoColapsavel` repassam `ajuda` e `faq`.
- **`PainelExplicacao`** — mostra a resposta completa do FAQ por cima da tela (bottom sheet no celular, diálogo centralizado no computador). **Não troque de aba para explicar algo:** trocar de aba descarta o que ainda não foi salvo (rascunho de serviço novo e os últimos segundos digitados no Negócio).
- **`Selo`** — selos de origem do dado: `real`, `calculado`, `aguardando`, `legal`. Todo número exibido deve deixar claro se é dado real, projeção ou exemplo.
- **`CaixaSemaforo`** — caixa 🔴🟡🟢⚪ com título curto e frase com número concreto e próximo passo. Usada no diagnóstico de cada serviço, no enquadramento do Simples (`DiagnosticoSimples`) e na escada de pontos de equilíbrio (`EscadaPontoEquilibrio`). Use-a para qualquer novo diagnóstico em linguagem natural.
- **`PainelFolha`** — a folha base (sobe de baixo no celular, diálogo no computador) com entrada e saída simétricas, foco e Esc. `PainelExplicacao`, `PainelDocumentoLegal` e `TelaAceite` são feitos com ela. **Qualquer novo painel por cima da tela deve usá-la.** `dispensavel={false}` tira o X, o Esc e o clique fora.
- **`useBalaoAncorado`** — posicionamento compartilhado dos balões `Ajuda` e `InfoConceito` (portal, posição fixa, acompanha a rolagem). Qualquer novo balão deve usá-lo.

### Profissionais, comissão e aluguel de cadeira (Bloco 4)
- Cada profissional tem `vinculo`: `comissao` (com `comissaoPct` e `atendimentosMes`), `dono` (só `atendimentosMes`, pesa com 0%) ou `aluguel` (com `aluguelMes`). Cadastros antigos sem o campo são tratados como `comissao`.
- **Comissão média da equipe** (`calcularComissaoEquipe`): média dos comissionados e do dono, ponderada pelos atendimentos de cada um. Só existe com 2+ pessoas e pelo menos 1 comissionado. Sem os atendimentos de alguém, vira média simples e a tela avisa.
- Cada serviço tem `comissaoModo`: `equipe` ou `propria`. **Use sempre `comissaoEfetiva(servico, nd)`** para saber a comissão que entra no preço. Serviços salvos antes do Bloco 4 não têm o campo e mantêm a comissão própria.
- **Aluguel de cadeiras recebido** (`nd.receitaAluguelCadeiras`): é **receita**, em linha própria no DRE ("(+) Aluguel de cadeiras recebido"), nunca custo negativo. Para o preço e os pontos de equilíbrio, use o custo fixo líquido (`nd.custoFixoLiquido`, `dre.custosFixosLiquidos`). Fechamentos guardam `aluguelRecebidoSnapshot`; os antigos não têm o campo (vale 0).
- Quem aluga cadeira não entra na comissão média nem no "número de profissionais" da capacidade produtiva.
- Modelo de operação `locatario` (quem aluga cadeira em outro salão): aluguel fixo vai para "Aluguel do espaço" (custo fixo); aluguel em % por serviço vai no campo de comissão, rotulado "% que fica com o salão".

### Capacidade e horas paradas (Issue #81)
- **Três bases, cada uma com um papel.** Total (`nd.horasTotais` = profissionais × dias × horas): o tamanho do negócio. Prática (`nd.horasPraticas` = total × (1 − `nd.tempoNaoProdutivoPct` ÷ 100)): **a base de `nd.custoFixoPorHora`, ou seja, do preço**. Agenda (soma de horas × atendimentos dos serviços): o que se espera vender.
- `tempoNaoProdutivoPct` é digitado pela dona (intervalos, limpeza, atrasos, faltas). **Não há valor de mercado**: vazio vale 0%, inclusive no exemplo, e os preços só mudam quando ela preenche. Teto de 90% (`TEMPO_NAO_PRODUTIVO_MAX_PCT`).
- **Nunca use a agenda como base do preço.** Preço sobre a agenda quase dobra (escova R$ 50,16 → R$ 88,19), esvazia a agenda e sobe de novo. Ele aparece só como alerta (`precoComAgendaDeHoje`, `AlertaAgendaCard`).
- Custo das horas paradas = (horas práticas − horas da agenda) × custo fixo por hora (`calcularHorasParadas`). Soma do lucro dos serviços − esse custo = resultado da DRE. Na DRE ele é detalhe dos custos fixos ("dos quais…"), sem mudar o formato da DRE de contribuição.
- A trava de jornada da Calculadora confere a capacidade prática, não a total.

### Revenda de produtos (Issues #109 e #111)
- Revenda é comércio: no Simples vai para o **Anexo I** (LC 123/2006, art. 18, § 4º, I), com o mesmo RBT12 dos serviços. A tabela `ANEXO_I` foi conferida no Planalto. No MEI, o imposto está no DAS fixo.
- A margem do produto desconta o imposto do Anexo I e a taxa média de recebimento do Negócio (só quando as formas de pagamento estão completas).
- A DRE do Painel recebe a venda prevista de produtos (`vendasMes` × preço). A receita entra na receita bruta, o imposto nos impostos, e o CMV e a taxa nos custos variáveis. O ponto de equilíbrio em atendimentos soma a margem dos produtos por atendimento (mix constante).
- Os produtos (e as movimentações) são lidos por `src/produtosRevenda.js`, usado pelo Estoque e pelo Painel. No fechamento do mês, a venda real de produtos fica em campos próprios (`receitaProdutosSnapshot`, `cmvProdutosSnapshot`, `impostoProdutosSnapshot`, `taxaProdutosSnapshot`, `produtosVendidos`), somados por `montarDREMensal` e `receitaDoSalao` (#114).
- **Margem de segurança (#85):** amarela quando positiva, mas menor que a queda de referência do próprio salão: com 3 ou mais fechamentos, (média − mês mais fraco) ÷ média; sem isso, 100 − o mês mais baixo da sazonalidade. Sem nenhum dos dois, nada de número de mercado: o app pede os dados.

### Teto do MEI (Issue #103)
- `TETOS_MEI` em `src/calculos.js` segue a LC 123/2006, art. 18-A, §1º, com a LC 238/2026: R$ 81.000 até 2026, R$ 110.000 em 2027, R$ 140.000 a partir de 2028. **Quando a lei mudar, atualize só essa tabela** (e a pergunta `teto-mei` da FAQ).
- O ano vem da data do aparelho. Nos testes de navegador, fixe o relógio com `page.clock.setFixedTime`.
- O Painel compara (receita bruta do mês + aluguel de cadeira) × 12 com o teto do ano. A venda de produtos entra pela previsão de vendas do Estoque (#111).

### Formas de pagamento e taxa média de recebimento (Bloco 5)
- `n.recebimento` guarda, por forma (`FORMAS_PAGAMENTO`: `dinheiro`, `pix`, `debito`, `credito`, `parcelado`), `participacaoPct` (parte das vendas) e `taxaPct`. Dinheiro não tem taxa. **Nenhuma taxa vem preenchida**: cada maquininha e banco cobra diferente; o número vem do extrato do usuário.
- **Taxa média** (`calcularTaxaRecebimento`): média das taxas ponderada pela parte das vendas. Só vale como média do negócio (`nd.taxaRecebimento`) quando as partes somam 100% (tolerância de 0,5 ponto); antes disso, a tela mostra quanto falta.
- Cada serviço tem `taxaModo`: `negocio` ou `propria`. **Use sempre `taxaEfetiva(servico, nd)`** para saber a taxa que entra no preço (motores, pacote, Fechamento, Excel). Serviços salvos antes do Bloco 5 não têm o campo e mantêm a taxa própria.
- Crédito parcelado é uma linha só, com a taxa média já somada à da antecipação, quando houver (decisão com o Daniel). Mensalidade ou aluguel da maquininha é custo fixo, não entra na taxa.
- Seleção "média ou própria" e a caixa "de onde a média saiu" são componentes compartilhados: **`SeletorOrigem`** e **`ComposicaoMedia`**. Use-os para qualquer novo valor médio do negócio que um serviço possa adotar.

### Observatório: mapa e preços da concorrência (Bloco 6)
- **Os preços dos concorrentes são anotados pelo próprio usuário**, sempre com data e "onde viu" (decisão com o Daniel). O app não traz nem estima preço de concorrente. Nada de dados de exemplo no Observatório.
- **Posição no mapa só por toque do usuário.** A coleta de referência (`ESTABELECIMENTOS_REAIS`) não tem coordenadas e não é plotada: cada item tem "marcar no mapa", que cria um concorrente com nome, tipo e bairro já preenchidos. Não foi encontrada fonte confiável para coordenadas de bairros; não invente.
- Cidades: `CIDADES_OBSERVATORIO` (Feira de Santana, Irará — cidade de testes do app — e Salvador). O centro de cada cidade só posiciona a vista inicial (coordenadas da Wikipédia).
- Armazenamento local: `observatorio:concorrentes` (lista de `{ id, cidade, nome, tipo, bairro, lat, lng, precos: [{ id, servicoId, servicoNome, valor, data, fonte }] }`) e `observatorio:meus-locais` (`{ [cidade]: { lat, lng } }`).
- Comparação por serviço: só o **preço mais recente de cada concorrente** (`ultimoPrecoPorConcorrente`), **mediana** em vez de média, faixa mín.–máx. e o **piso** do serviço (`pisoDoServico`: preço com margem 0). Avisos: menos de 3 observações; preços com mais de 180 dias; mediana abaixo do piso.
- **Planilha (Bloco 10):** as linhas vêm de `linhasPlanilhaObservatorio` (`calculos.js`, testada) e a posição de cada serviço de `posicaoNaConcorrencia`, a mesma função usada na tela. Qualquer regra nova da comparação muda nos dois lugares de uma vez.
- Com o local do negócio marcado, o filtro de raio (1, 3 ou 5 km, haversine) vale para o mapa e para a comparação.
- Tiles do OpenStreetMap: atribuição obrigatória (já no mapa) e uso moderado, pela política de uso dos tiles. Sem internet, as ruas não carregam; a lista e a comparação continuam funcionando. Se o uso crescer muito, trocar por um provedor de tiles com plano próprio.
- O mapa fica num contexto de empilhamento próprio (`z-index: 0`) para os painéis do Leaflet não cobrirem a barra de navegação e os balões do app. No tema escuro, os tiles são invertidos por CSS.

### Lei do Salão-Parceiro (Bloco 11)
- Base legal conferida com o Daniel (contador) em 10/10/2026: Lei 12.592/2012, art. 1º-A (§§ 4º, 5º, 7º, 8º, 10) e art. 1º-C, na redação da Lei 13.352/2016; regras do Simples Nacional na Resolução CGSN 140/2018 (exclusão da receita condicionada ao CNPJ do parceiro; salão-parceiro não pode ser MEI). STF confirmou a lei (ADI 5625).
- Profissional com `vinculo: "parceiro"` usa `comissaoPct` como cota-parte e tem `temCnpj` e `contratoHomologado`. **`parceiroValido(p)`** exige os dois; em salão MEI (`nd.parceriaPermitida === false`) nenhum parceiro vale. Parceiro inválido entra nas contas como comissão comum, e a tela diz por quê.
- **`parcelaParceiro(servico, nd)`** dá a parte do preço que é cota-parte: com a média da equipe, `nd.comissaoEquipe.parcelaParceiroPct`; com comissão própria marcada `comissaoEhCotaParte`, a comissão inteira. **Use sempre essa função**.
- Nos motores: imposto sobre o preço = alíquota × (1 − cota); taxa da maquininha = taxa × (1 − cota), porque a taxa é dividida pela cota (decisão do Daniel). A comissão continua inteira no markup. Os motores devolvem `parcelaParceiroPct`, `impostoSobrePrecoPct` e `valorCotaParte` (parte de `valorComissao`).
- DRE (`montarDRE`, `montarDREMensal`): `valorCobrado` − `cotaParteParceiros` = `receitaBruta` do salão; a cota sai dos custos variáveis para não ser descontada duas vezes. Sem parceiros, tudo fica igual. Fechamentos guardam `cotaParteSnapshot`; os antigos não têm o campo (vale 0).
- Pontos de equilíbrio e margem de segurança passam a ser sobre a receita do salão (já sem a cota).
- **Régua única (Bloco 16, opção C, decisão do Daniel em 21/10/2026):** tudo que compara receita com ponto de equilíbrio usa a **receita do salão**: gráfico de Evolução, sazonalidade automática, alerta de anomalia, meses reais da Projeção de caixa e margem líquida do mês. Para fechamentos, use **`receitaDoSalao(f)`** (faturamento − `cotaParteSnapshot`), nunca `f.faturamentoBruto` direto. Com parceiros, o app mostra junto o equivalente em valor cobrado com **`equivalenteEmValorCobrado(valor, dre)`** (= valor × cobrado ÷ (cobrado − cota); devolve null sem parceiros), na escada de pontos de equilíbrio, no memorial e no Excel. No detalhe do mês (tooltip) aparecem o valor cobrado e a cota-parte. O ticket médio continua em valor cobrado, porque é o que o cliente paga. A margem de segurança é igual nas duas réguas (há teste).

### Termos de Uso e Aviso de Privacidade (Bloco 12)
- Canal de contato do titular: `CONTATO_PRIVACIDADE` = dasbarbosairara@gmail.com (definido pelo Daniel em 16/10/2026). O responsável aparece como Daniel Almeida dos Santos Barbosa até haver empresa ou incubadora.
- Textos e regras em `src/termos.js` (testados em `termos.test.js`). Texto-base: documento "Preço Justo — Termos de Uso e Aviso de Privacidade (rascunho)", v0.1 de 16/10/2026. **Versão preliminar, em revisão jurídica**: nenhuma marcação de rascunho ("[a definir]") pode aparecer para o usuário (há teste para isso).
- **Ao mudar qualquer texto que o usuário aceita, suba `VERSAO_TERMOS`**: o app mostra a tela de aceite de novo ("Os termos foram atualizados"). Exceção: correções que não mudam direitos nem obrigações (como dados de contato) não sobem a versão.
- O aceite (`{ versao, aceitoEm }`) fica em `localStorage["preco-justo:aceite-termos"]`, **fora** do prefixo de dados do app: não vai para a cópia de segurança e restaurar uma cópia não apaga o aceite.
- "Apagar todos os dados deste aparelho" (FAQ → Privacidade e termos) remove todas as chaves `preco-justo:` (`chavesDoApp`), inclusive o aceite, e recarrega. Oferece baixar a cópia antes (`baixarCopiaSeguranca`, a mesma função de Negócio → Cópia de segurança).
- O Aviso de Privacidade descreve o que o app faz hoje: nada sai do aparelho; só Vercel e OpenStreetMap recebem dados técnicos de acesso (v0.2: a fonte Poppins fica dentro do app, via `@fontsource/poppins` importado em `src/main.jsx`). **Se uma mudança passar a enviar dados a algum servidor ou adicionar outro serviço externo, o aviso precisa ser atualizado antes (e a versão sobe).** O teste "o código só acessa os serviços declarados" em `termos.test.js` falha se aparecer um endereço `https://` novo no código: não adicione o endereço à lista do teste sem atualizar o aviso.
- O consentimento da futura média de preços já tem texto no documento, mas só entra no app junto com o recurso, depois da revisão jurídica.

### Formatação e leitura de números (padrão brasileiro)
- Exibição: `fmtBRL` (R$ 2.500,00) e `fmtPct` (6,00%), sempre com vírgula decimal.
- Entrada: **todo campo em que o usuário digita valor deve passar por `normalizarValorBR`**. Ele entende "2.500", "2.500,00", "1.234.567" e "2500,50". Ler direto com `Number()` ou trocar só a vírgula por ponto grava "2.500" como R$ 2,50.

### Pendências e achados para virar Issue
- **[Nova função — futuro]** Média anônima de preços entre usuários do app, por bairro. Exige servidor, consentimento, termos de uso e política de privacidade aprovados pelo jurídico (LGPD) e um número mínimo de negócios por grupo para não identificar ninguém. Adiada por decisão do Daniel no Bloco 6.
- **[Dado]** A data exata da coleta dos estabelecimentos do Observatório não foi registrada. A tela mostra "até agosto de 2026" (limite comprovado pelo build de 16/08/2026). Ao refazer a coleta, preencher `COLETA_ESTABELECIMENTOS.data` em `src/App.jsx`.
- **[Jurídico]** Revisão dos termos e do aviso de privacidade (v0.1 preliminar já no app). Pontos em aberto no documento: responsável (pessoa física ou CNPJ), limite de responsabilidade e foro (CDC), regras de cobrança, registros de acesso (Marco Civil, art. 15), transferência internacional, anonimização e concorrência na média de preços.
- **[Segurança]** A biblioteca `xlsx` 0.18.5 tem alertas conhecidos (prototype pollution e ReDoS) que afetam a **leitura** de planilhas. O app hoje só **gera** planilhas (não lê arquivos do usuário), então o risco prático é baixo — reavaliar se um dia o app passar a importar `.xlsx`.
- **[Segurança — dependências de desenvolvimento]** Depois da Issue #124, o `npm audit` mostra 17 alertas (3 críticos, 2 altos, 12 moderados), todos fora do app publicado, exceto o `xlsx` acima. Os críticos (Vitest e `@vitest/coverage-v8`) e os de Vite, esbuild e vite-plugin-pwa só somem com versões grandes novas (Vitest 2 → 5, Vite 5 → 8, vite-plugin-pwa 0.20 → 2), que mudam configuração e pedem um PR próprio. Os do Stryker (`qs`, `typed-rest-client`, `minimatch`) ficam presos às versões que ele exige. O risco é baixo: só afetam quem roda os testes e o servidor de desenvolvimento.
