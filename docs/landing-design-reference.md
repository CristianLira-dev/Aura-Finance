# Referência visual da Landing Page AuraFinance

Fontes oficiais consultadas:

- https://supabase.com/design-system
- https://supabase.com/design-system/docs/typography

## Diretrizes absorvidas

O Design System do Supabase organiza a experiência em recursos de cores, ícones, temas, padrões de UI e componentes reutilizáveis. A página de referência usa navegação lateral, blocos com bordas discretas, bastante espaço em branco, títulos de alta hierarquia e cards modulares.

A documentação de tipografia trata estilos como variáveis/shorthands reutilizáveis, em vez de estilos isolados por componente. A adaptação para o AuraFinance seguirá esse princípio com tokens CSS locais e uma escala tipográfica consistente.

A Landing Page do AuraFinance não usará logotipo, nome, ícones ou ativos proprietários do Supabase. A referência será traduzida para uma identidade própria: fundo escuro próximo de preto, verde-esmeralda como acento tecnológico, superfícies sólidas, linhas finas, cards com bordas discretas, tipografia Inter/Manrope já presente no projeto e azul do AuraFinance usado de maneira secundária para preservar continuidade com o produto.

## Decisões de composição

A página será estruturada com navegação sticky, hero em grid assimétrico, painel visual abstrato do dashboard construído em CSS/HTML, seções de funcionalidades e benefícios, carrossel acessível com indicadores, planos, depoimentos, CTA final e footer. As animações serão discretas, limitadas a transform e opacity, com suporte a prefers-reduced-motion.

## Revisão visual desktop

A página renderizou corretamente em `http://localhost:5173/`. O hero apresenta boa hierarquia entre o título, CTA e painel visual do dashboard, com contraste forte entre preto, branco e verde-esmeralda. O painel do produto foi construído com HTML/CSS e não depende de imagens externas. A navegação está visível, os cards usam bordas discretas e o conteúdo abaixo do hero permanece acessível por rolagem.

## Validação de rotas

A rota `/` abriu a Landing Page pública corretamente. Ao acessar `/aurafinance` sem token, o guard redirecionou para `/login`, confirmando que o sistema existente continua protegido. A navegação de retorno para `/` preservou o conteúdo da Landing Page e os indicadores do carrossel.

## Validação do carrossel

Os indicadores do carrossel foram identificados como controles acessíveis. A seleção do segundo indicador alterou o destaque para a visualização de despesas por categoria, com donut, legenda, percentuais demonstrativos e valores. A seção mantém a hierarquia e a composição visual em viewport desktop.
