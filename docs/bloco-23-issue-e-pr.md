# Bloco 23 — Issues e Pull Request

Issues e PR criados direto pelo Claude no GitHub.

## Issue #63 — [Nova função] Modo simples, sem perder a versão completa

**Tipo:** Nova função. Pedido nas conversas do hackathon Cidade do Amanhã (28/11/2026): parte das profissionais quer só o preço de cada serviço e quanto sobra no mês.

## Issue #64 — [Melhoria] Exemplo com progressiva, coloração e escova nos preços das entrevistas

**Tipo:** Melhoria. O exemplo passa a mostrar progressiva (~R$ 200), coloração (~R$ 120) e escova (~R$ 50).

## Pull Request — Bloco 23

Fecha #63 e #64. Depende do #61 (Bloco 22).

### O que mudou
- **Escolha do modo:** novo passo "Modo" no cadastro (Simples ou Completo) e a seção "Modo do app" no menu do topo (o botão do tema). A escolha fica guardada no aparelho (`preco-justo:modo`). Quem já usava o app continua no completo.
- **Modo simples:**
  - abas Negócio, Calculadora, Painel e FAQ;
  - Painel com "Seu mês em três números" (entra, sai, sobra), "Para não ter prejuízo" (por mês e por semana), serviços em prejuízo, fechamento mensal e cartões dos serviços; botões Imprimir e Compartilhar;
  - Negócio sem insumos compartilhados, referência salarial sindical e ponto de equilíbrio econômico;
  - Calculadora sem o simulador de sensibilidade (o montador de pacote continua);
  - aviso discreto no fim das telas, com o botão "Ver o modo completo".
- **Mesmas contas:** o simples só esconde telas. "Entra − Sai = Sobra" é o resultado operacional do mesmo DRE; o mínimo é o ponto de equilíbrio contábil.
- **FAQ:** categoria "Usando o app", com a diferença entre os modos.
- **Exemplo:** Progressiva R$ 199,09 (15/mês), Coloração R$ 118,99 (30/mês) e Escova R$ 50,16 (70/mês), em vez de Corte Masculino, Escova e Coloração. Receita R$ 10.067,31, resultado R$ 326,06, ponto de equilíbrio R$ 9.222,62.
- Versão do app: v7.28.

### Como foi validado
- Preços do exemplo calculados com o motor do app e conferidos pela fórmula: Progressiva (R$ 46,00 + 3 h × R$ 8,5577) ÷ (1 − 30% − 3% − 6% − 25%) = R$ 199,09; com cota-parte, ÷ (1 − 30% − 3% × 70% − 6% × 70% − 25%) = R$ 185,20; piso (sem lucro) ÷ 0,61 = R$ 117,50.
- 134 testes unitários (4 novos em `src/modoApp.test.js`).
- 58 testes E2E (celular e computador), 10 novos em `tests/e2e/modo-simples.spec.js`, incluindo acessibilidade (axe) nos temas claro e escuro.
- Testes E2E antigos ajustados aos valores novos do exemplo e ao passo novo do cadastro.
- Lint (Biome), Knip e orçamento de tamanho (primeira tela 116,9 KB de 150 KB).
- Revisão visual no celular (375 px).

### Riscos e limitações
- No modo simples, valores já preenchidos em seções escondidas (ex.: insumos compartilhados) continuam no cálculo sem aparecer na tela. É de propósito (mesmas contas), mas pode surpreender quem trocou de modo.
- O cadastro ganhou um passo (5 em vez de 4).
- Os números do exemplo mudaram; quem apresenta com o exemplo deve usar os valores novos.

### Próximos passos
- Ouvir usuárias reais nos dois modos (piloto).
- Avaliar se o simples deve ser o padrão para quem escolhe "Autônomo(a), sozinho(a)".
