# Issue #90 (item 3) e Issue #106 — Segredo do robô fora do endereço e link do robô no app

## Issues
- **#90, item 3 (Melhoria):** para ligar o robô ou testar a IA, o segredo ia no endereço (`?configurar=<segredo>`, `?diagnostico=<segredo>`). O endereço fica gravado nos registros da Vercel e no histórico do navegador. Os itens 1 e 2 da #90 (limite de mensagens e Gemini pago) continuam esperando decisão.
- **#106 (Melhoria):** o app não tinha nenhum link para o robô. O Daniel decidiu liberar já, sem esperar a #90.

## PR
- **O que mudou:**
  - `api/telegram.js`:
    - `GET ?configurar` e `GET ?diagnostico` devolvem só uma página com um campo de senha, sem cache e sem indexação;
    - a página manda a ação e o segredo nos cabeçalhos `x-preco-justo-acao` e `x-preco-justo-segredo`, num POST;
    - qualquer valor no endereço é ignorado;
    - segredo errado ou ação desconhecida respondem 404;
    - a chamada do Telegram (cabeçalho próprio) não mudou.
  - **FAQ:**
    - cartão "Assistente no Telegram (em teste)", com o aviso de privacidade antes de abrir o robô (texto `AVISO_ANTES_DO_ROBO`) e o link para o Aviso de Privacidade;
    - o botão "Abrir o assistente no Telegram" só vira link depois de marcar "Entendi…". A marcação usa o mesmo registro do primeiro lançamento, que volta se os termos mudarem;
    - a resposta "Como funciona o assistente no Telegram?" aponta para o cartão.
  - O teste de serviços externos passa a aceitar `t.me` (Telegram, Aviso item 4).
  - Versão v7.39.
- **Validação:**
  - **Unitários do robô:** as ações por cabeçalho funcionam; o segredo no endereço não vale mais (o GET só devolve a página, sem o segredo nela e sem chamar Telegram ou Gemini); ação desconhecida responde 404.
  - **Navegador:** `assistente-link.spec.js` cobre o botão travado até marcar o aviso, o Aviso abrindo e fechando com Esc, o link certo em aba nova e a marcação mantida depois de recarregar. Também há teste de acessibilidade nos dois temas. `assistente.spec.js` continua passando.
- **Riscos e limitações:**
  - Quem tinha o link antigo com o segredo precisa usar a página nova.
  - Até os itens 1 e 2 da #90, quem usar o robô pelo link do app passa pela faixa gratuita do Gemini, e o aviso diz isso antes.
- **Próximos passos:** itens 1 e 2 da #90.
