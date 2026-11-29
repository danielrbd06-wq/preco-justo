# Issue #78 — Atalhos no cadastro

## Issue (Melhoria)
Na rodada de testes de 28/11, ninguém chegou ao preço de um serviço no tempo do teste: o cadastro vem antes de qualquer resultado. Também há quem trave no CNPJ por achar que é obrigatório.

## PR
- **O que mudou:** botão "Ver o exemplo pronto" no cadastro (carrega o exemplo do Salão da Maria no modo simples e abre a Calculadora; o exemplo ganha perfil próprio, `PERFIL_EXEMPLO`); no último passo, "Você tem CNPJ?" com "Tenho CNPJ" (abre o campo) e "Não tenho CNPJ" (esconde o campo); botão "Pular esta parte" (conclui sem cidade nem CNPJ). Versão v7.30.
- **Validação:** 2 testes de navegador novos (`tests/e2e/atalhos-cadastro.spec.js`, celular e computador), suíte completa, unitários, Biome e Knip.
- **Riscos e limitações:** quem pula o cadastro fica com o perfil do exemplo (Salão da Maria, Feira de Santana), editável no Negócio.
- **Próximos passos:** observar no piloto se as pessoas saem do exemplo para os próprios números.
