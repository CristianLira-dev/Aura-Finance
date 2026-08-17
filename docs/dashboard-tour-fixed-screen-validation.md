# Validação do tour em tela fixa

A landing page local foi aberta em http://localhost:5173/.

Antes e depois de abrir o Tour AuraFinance, o Dashboard Visual mantém a mesma visão geral completa: indicadores, gráfico de evolução, despesas por categoria, comparativo de receitas x despesas e movimentações recentes continuam presentes simultaneamente.

Ao abrir o tour, somente o tooltip e o contorno de foco dos indicadores são adicionados. O título interno permanece `Resumo geral`, sem troca de slide ou substituição de conteúdo.

Ao avançar para `2/3 · Evolução financeira`, os indicadores, o gráfico de receitas x despesas e as movimentações continuam visíveis. Apenas o contorno de destaque passa para o bloco de evolução e despesas por categoria.

Ao avançar para `3/3 · Receitas e movimentações`, todos os mesmos elementos permanecem renderizados e o contorno passa para o bloco inferior de receitas x despesas e movimentações recentes. O tooltip informa explicitamente que o foco mudou sem sair da tela.
