# Validação do fluxo do Tour AuraFinance

A landing page local foi reaberta em http://localhost:5173/.

Antes de abrir o tour, o dashboard visual exibe a visão geral com o título `1/3 · Visão geral`, sem renderizar um stepper ou controles de etapas independentes.

Ao acionar `Tour guiado`, o próprio painel do Tour AuraFinance aparece sobre o dashboard e informa `1 / 3`, com os controles `Voltar` e `Próximo`. O conteúdo destacado é a visão geral do dashboard, incluindo seus indicadores e gráficos.

A implementação atual utiliza o índice do tour para controlar a etapa renderizada: quando o tour está fechado, o dashboard retorna à visão geral; quando o tour avança, o mesmo índice alterna para a etapa 2/3 e depois para a etapa 3/3. O botão independente de etapas foi removido da interface do dashboard.

Ao clicar em `Próximo`, o tour atualiza o título do dashboard para `2/3 · Evolução financeira` e remove os cards de resumo, o comparativo de receitas e despesas e as movimentações, mantendo apenas os dois conteúdos solicitados: evolução financeira e despesas por categoria.

Ao avançar novamente, o título muda para `3/3 · Receitas e movimentações`, deixando apenas o gráfico comparativo de receitas x despesas e a lista de movimentações recentes. O botão do tour muda de `Próximo` para `Concluir`, enquanto `Voltar` continua disponível.

Ao clicar em `Concluir`, o painel do tour é fechado e o dashboard retorna automaticamente à `1/3 · Visão geral`, confirmando que o estado das três etapas pertence ao tour e é resetado ao encerrá-lo.
