# Dashboard demonstrativo da Landing Page

O mockup da Hero foi reconstruído para seguir a estrutura do dashboard interno: barra superior, navegação lateral com ícones, cabeçalho “Visão financeira / Resumo geral”, cards de resumo, painéis modulares e movimentações recentes.

Os dados são exclusivamente demonstrativos: saldo disponível de R$ 7.842,90, receitas de R$ 4.280,00, despesas de R$ 2.996,40 e economia de R$ 1.283,60. As variações são positivas ou de controle e os totais são coerentes entre si.

A prévia renderizada em ambiente local apresentou quatro indicadores, três gráficos SVG (evolução, distribuição e barras comparativas), três movimentações recentes, largura aproximada de 689px e altura de 532px no viewport desktop. O dashboard permaneceu legível e visualmente integrado à Hero.

## Interatividade simulada

Os controles de período (`Mês`, `3 meses` e `6 meses`) foram adicionados ao cabeçalho do dashboard e alteram o período exibido, os indicadores, as séries SVG, a distribuição de categorias e os rótulos comparativos. A seleção de `6 meses` foi testada visualmente e atualizou as métricas para o acumulado de Mar–Ago 2026.

O filtro `Despesas` foi testado e atualizou o painel de movimentações para Mercado, Transporte e Assinaturas, com estado “Exibindo Despesas”. O DOM confirmou três cards de projeção e três SVGs de projeção no rodapé.
