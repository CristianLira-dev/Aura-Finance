# Tema e tour guiado

A Landing Page abriu com o tema claro aplicado, alternador no cabeçalho e botão “Tour guiado” no dashboard demonstrativo. O tour abriu com a etapa “Resumo em um olhar”, destacou os quatro cards de métricas com borda esmeralda e exibiu o diálogo com contador 1/3, ações Voltar, Próximo e Fechar.

A validação seguinte deve confirmar a troca de etapa e o encerramento do tour.

O clique automatizado no botão `Próximo` foi confirmado pelo DOM. O controle usa um botão real com o texto “Próximo” e callback React associado; a navegação deve ser revisada na próxima captura para confirmar a atualização visual após o evento.

O tour avançou corretamente para a etapa 2/3, com destaque na barra de período/filtros e texto explicativo correspondente. A alternância do cabeçalho também foi testada: o tema claro retornou ao escuro e o rótulo do botão mudou para “Ativar tema claro”.
