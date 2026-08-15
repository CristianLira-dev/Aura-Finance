# Correções do Light Mode

A revisão visual inicial no navegador confirmou que o tema claro agora aplica superfícies claras ao dashboard e ao card “Privacidade ativa / Seus dados sob controle”. O card foi movido para dentro do shell do dashboard e está posicionado no canto inferior direito, enquanto o tour usa a região superior do painel, evitando sobreposição.

O dashboard inicia sem rotação 3D e sem depender de hover para ficar nítido; o hover mantém apenas uma elevação vertical sutil. A barra superior, sidebar, cards, gráficos e projeções renderizam com contraste claro e sombras adequadas.

A inspeção computada confirmou no Light Mode: carrossel com fundo branco, dashboard com fundo branco e `transform: none`, card de privacidade branco com z-index 4 e footer verde-claro (`rgb(234, 242, 237)`). O tour permanece ausente quando fechado. O plano recomendado usa fundo claro esverdeado (`rgb(238, 249, 243)`) e mantém o destaque visual.

A comparação final no Dark Mode confirmou preservação da identidade original: dashboard `rgb(13, 17, 19)`, carrossel `rgb(14, 18, 19)`, plano recomendado `rgb(17, 26, 22)` e footer `rgb(8, 10, 11)`. O dashboard permanece com `transform: none` no carregamento, sem depender de hover para nitidez. A preferência ficou persistida como `dark` no dispositivo durante o teste.
