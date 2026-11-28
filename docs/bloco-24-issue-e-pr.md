# Bloco 24 — Issue e Pull Request

Issue e PR criados direto pelo Claude no GitHub.

## Issue #66 — [Nova função] Assistente no Telegram que preenche o app por áudio, foto e texto

**Tipo:** Nova função. Sugestão de um especialista em startups no hackathon Cidade do Amanhã (28/11/2026): a empreendedora não deveria precisar preencher nada.

## Pull Request — Bloco 24

Fecha #66.

### O que mudou
- **Robô do Telegram** (`api/telegram.js`, função da Vercel): recebe texto, áudio (voz) ou foto; manda para o Gemini (faixa gratuita, com modelos de reserva se um não estiver disponível); responde com o resumo e o botão "Lançar no Preço Justo". `/start` e `/ajuda` explicam o uso e o aviso de privacidade. Recusa chamadas sem o segredo do webhook; opção de teste fechado por lista de chats.
- **O que ele entende:** contas fixas, dias e horas de trabalho, pró-labore, MEI e DAS, serviços (tempo, materiais, quantos por mês e preço que já cobra) e compras pela foto da nota (item, quantidade e valor unitário). Conta de luz, água ou internet em foto vira conta fixa.
- **Link `#lancar=`:** os dados vão no próprio link (JSON compacto em base64url, até 6.000 caracteres, revalidados no app). Nada fica guardado em servidor.
- **Folha de confirmação no app:** mostra o que vai mudar (conta nova ou "entra em Aluguel do espaço", preço de cada serviço calculado pelo mesmo motor da Calculadora, compras para o Estoque). Só grava depois de "Lançar no app"; depois abre a tela certa.
- **Regras de aplicação:** conta casa com a existente pelo nome ("luz" → "Água, luz e internet"; várias na mesma conta somam); serviço de mesmo nome é atualizado, senão nasce com os padrões da Calculadora; compra soma ao produto de mesmo nome ou cria um novo, com entrada no Estoque. DAS dito sem regime marca MEI.
- FAQ "Como funciona o assistente no Telegram?"; `vercel.json` com 30 s para a função; Knip passa a olhar `api/`; versão v7.29.

### Como foi validado
- 159 testes unitários (25 novos): limpeza do JSON da IA, ida e volta do link, corte de notas grandes, resumo, aplicação no app (contas, MEI/DAS, serviços, compras) e o robô com Telegram e Gemini simulados (segredo, texto, áudio, foto, modelo de reserva, IA fora do ar, nada a lançar, `/start`, teste fechado e link de configuração).
- 6 testes E2E novos (celular e computador): o link abre a folha, lança e preenche Negócio, Calculadora e Estoque; cancelar não muda nada; link quebrado é ignorado; primeira abertura passa pelos termos antes. Acessibilidade (axe) da folha.
- Lint, Knip e orçamento de tamanho (primeira tela 121,0 KB de 150 KB).
- **Não testado daqui:** o Telegram e o Gemini de verdade (a rede deste ambiente não alcança esses serviços). O teste real é feito depois de configurar as variáveis na Vercel.

### Riscos e limitações
- Faixa gratuita do Gemini: o Google pode ler o conteúdo. Usar só com dados de exemplo; para clientes reais, faixa paga e termos revisados pelo jurídico. O Aviso de Privacidade do app ainda não cita o assistente.
- A IA pode ler errado uma foto ruim ou um áudio confuso: por isso a folha de confirmação e a edição depois.
- Compras de insumos também entram no Estoque como produtos (o Estoque de insumos internos tem outro formato); revisar no piloto.
- Nome do modelo do Gemini muda com o tempo: há lista de reserva e a variável `GEMINI_MODEL`.

### Próximos passos
- Configurar e testar com o Telegram de verdade (passo a passo no PR).
- Conversa em várias mensagens (responder ao robô para completar o que faltou).
- Leitura do QR code da NFC-e em vez da foto inteira.
- WhatsApp depois do piloto, se o teste mostrar que vale o custo.
