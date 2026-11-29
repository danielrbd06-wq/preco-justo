# Issue #76 — Assistente responde mais rápido a áudio e foto

## Issue (Melhoria)
Nos testes de 28/11, o assistente às vezes demorou para responder a áudios e fotos: os modelos Gemini 3 "pensam" por padrão, a foto ia na maior resolução e o "digitando…" sumia em ~5 s.

## PR
- **O que mudou:** `thinkingLevel: "low"` nos Gemini 3 e `thinkingBudget: 0` nos Gemini 2.5 Flash, repetindo o modelo sem a configuração se ele recusar (400); foto com até 1.600 px no lado maior; "digitando…" repetido a cada 4,5 s enquanto a IA trabalha.
- **Validação:** 3 testes novos no robô (configuração por modelo, recusa da configuração, tamanho da foto); 171 testes unitários, Biome e Knip.
- **Riscos e limitações:** a IA gratuita continua com tempo variável quando o Google está sobrecarregado; menos raciocínio pode errar mais em fotos confusas.
- **Próximos passos:** medir o tempo de resposta no piloto.
