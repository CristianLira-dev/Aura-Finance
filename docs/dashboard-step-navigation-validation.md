# Validação da navegação do dashboard demonstrativo

A landing page local foi aberta em http://localhost:5173/ após a implementação.

## Resultados observados

- A etapa inicial renderiza os quatro indicadores, evolução financeira, despesas por categoria, receitas x despesas e movimentações recentes, preservando o conteúdo demonstrativo existente.
- O stepper apresenta os indicadores `1/3 Visão geral`, `2/3 Evolução financeira` e `3/3 Receitas e movimentações`.
- Na etapa 2/3, o conteúdo do dashboard fica restrito ao gráfico de evolução financeira e ao gráfico de despesas por categoria.
- Na etapa 3/3, o conteúdo fica restrito ao comparativo de receitas x despesas e à lista de movimentações recentes.
- A navegação muda o conteúdo sem recarregar a página e o botão final retorna para a visão geral.
- O Dark Mode foi ativado e os painéis, indicadores e stepper mantiveram contraste e identidade visual coerentes.
- O lint passou após a alteração.
