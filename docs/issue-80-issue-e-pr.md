# Issue #80 — /?novo pergunta antes de apagar

## Issue (Correção)
Revisão de 01/12/2026: abrir o app por `/?novo` apagava todos os dados do aparelho sem confirmação, e o cartão com QR code aponta para esse endereço. Uma cliente que já usa o app e escaneia o cartão de novo perderia custos, serviços e fechamentos.

## PR
- **O que mudou:**
  - `prepararSessaoNova` devolve `"nenhuma"`, `"apagou"` ou `"perguntar"`.
  - Com dados de um negócio no aparelho (`temDadosDoNegocio`: negócio, serviços, fechamentos, estoque, observatório, sazonalidade ou rascunhos), nada é apagado, e o app mostra a folha "Começar do zero?" (`FolhaSessaoNova`), com "Manter meus dados", "Apagar e começar do zero" e "Baixar uma cópia de segurança antes".
  - Sem dados, ou com `/?novo=demo`, apaga direto como antes.
  - O `?novo` sai do endereço em todos os casos.
  - Versão v7.31.
- **Validação:** 4 testes unitários novos em `sessaoNova.test.js`; os 3 testes de navegador de `tests/e2e/sessao-nova.spec.js` (manter, apagar e demo, no celular e no computador); suíte completa, Biome e Knip.
- **Riscos e limitações:** os cartões já impressos continuam com `/?novo`, mas agora ficam seguros: quem tem dados vê a pergunta. Nos celulares de demonstração, usar `/?novo=demo` para não precisar tocar em "Apagar" a cada pessoa.
- **Próximos passos:** QR code do piloto com o endereço sem `?novo`; QR dos celulares de teste com `?novo=demo`.
