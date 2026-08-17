# Validação da saudação personalizada

A página autenticada local foi aberta em `/aura` com um estado de demonstração contendo `authName = Cristian Lira`.

O cabeçalho do dashboard renderizou:

- `Boa tarde, Cristian 👋` como saudação principal;
- `Aqui está um resumo da sua vida financeira.` como texto contextual;
- `Visão financeira` como título da seção financeira;
- `Resumo geral` como subtítulo da área de indicadores.

Os cards de receitas, investimentos, despesas, programados e saldo continuaram renderizados abaixo do cabeçalho, assim como o gráfico, próximos lançamentos, registros recentes e o controle de privacidade.

A verificação foi feita em Light Mode, com contraste e espaçamento consistentes com o Design System.

A mesma estrutura foi conferida no Dark Mode. A saudação, o subtítulo contextual, `Visão financeira` e `Resumo geral` permaneceram legíveis, com superfícies, bordas e cores sem alteração indevida dos componentes existentes.
