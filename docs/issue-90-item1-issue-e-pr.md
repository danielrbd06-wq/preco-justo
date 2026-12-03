# Issue #90, item 1 — Limite de mensagens por dia no robô do Telegram

## Issue (Melhoria)
A #90 pediu três cuidados para o robô sair do teste fechado. O item 3 (segredo fora do endereço) foi entregue no PR #116. Este PR entrega o item 1: um limite de mensagens por dia para cada conversa, para que uma pessoa (ou um robô) não gaste toda a cota do Gemini.

Decisões do Daniel (03/12/2026):
- projeto Supabase novo na organização dele, na região de São Paulo;
- limite de **20 mensagens por dia**;
- o Aviso de Privacidade muda **uma vez só**, quando o Gemini pago estiver ativo. Até lá, o contador fica pronto e **desligado**.

## PR
- **O que mudou:**
  - **Supabase** (projeto `preco-justo`, `sa-east-1`, plano gratuito):
    - tabela `limite_mensagens` (`conversa` com 64 caracteres, `dia`, `total`), com RLS ligado e sem política: ninguém de fora lê ou escreve;
    - função `contar_mensagem(p_conversa, p_dia)`: soma 1 e devolve o total do dia; antes, apaga as linhas de antes de ontem;
    - só a chave secreta (`service_role`) executa a função; `anon` e `authenticated` não têm acesso.
  - **`api/telegram.js`:**
    - variáveis novas, todas opcionais: `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `LIMITE_MENSAGENS_DIA` (padrão 20);
    - `codigoConversa` transforma o id da conversa num HMAC-SHA256 com o `TELEGRAM_WEBHOOK_SECRET`; o Supabase nunca recebe o id do Telegram nem o texto;
    - `diaDeBrasilia` usa o fuso de São Paulo, então o limite zera à meia-noite de Brasília;
    - a contagem acontece depois de `/start` e `/ajuda` (que não contam) e antes de chamar o Gemini;
    - passou do limite: o robô responde "Você chegou ao limite de 20 mensagens por hoje nesta fase de teste…" e não chama a IA;
    - sem as variáveis, o contador fica desligado; se o Supabase falhar ou demorar mais de 4 s, o robô segue respondendo, e o log leva só o código do erro.
  - `CONTEXTO.md`: variáveis novas, linha 39 da tabela de blocos e a regra de só ligar depois do Aviso v0.4.
  - Versão v7.42.
- **Validação:**
  - **Supabase:** a função devolveu 1 e depois 2 para a mesma conversa e dia, e apagou as linhas antigas; as linhas de teste foram removidas. Permissões conferidas: `service_role` executa e grava; `anon` e `authenticated`, não. O verificador de segurança do Supabase só aponta "RLS sem política", que é o desejado.
  - **Unitários** (`src/assistenteTelegram.test.js`, 8 testes novos):
    - sem variáveis, não chama o Supabase;
    - dentro do limite, chama a IA;
    - passou do limite, avisa e não chama a IA;
    - o limite muda pela variável;
    - Supabase com erro 500 ou fora da rede: segue respondendo;
    - chave nova só no `apikey`; chave antiga (JWT) também no `Authorization`;
    - `/start` e `/ajuda` não contam;
    - o código tem 64 caracteres, não contém o id e muda com o segredo; o dia vira à meia-noite de Brasília.
- **Riscos e limitações:**
  - **O contador está desligado.** Ele só liga quando o Daniel puser `SUPABASE_URL` e `SUPABASE_SECRET_KEY` na Vercel, e isso só deve acontecer depois do Aviso v0.4.
  - Se o `TELEGRAM_WEBHOOK_SECRET` mudar, os códigos mudam e as contagens do dia recomeçam.
  - O plano gratuito do Supabase pausa o projeto depois de uma semana sem uso. Se isso acontecer, o robô segue respondendo sem limite até o projeto ser reativado no painel.
  - Figurinha ou outro tipo de mensagem também conta, mesmo sem chamar a IA.
- **Próximos passos:**
  - Daniel ativa o Gemini pago (#90, item 2).
  - Atualizar o Aviso (item 4) para a v0.4, citando o Supabase e o Gemini pago, e o texto de boas-vindas do robô; se o e-mail da #105 estiver pronto, entra junto.
  - Daniel põe `SUPABASE_URL` e `SUPABASE_SECRET_KEY` na Vercel e faz um novo deploy.
