# Identidade visual compartilhada — AuraFinance

## Revisão visual de autenticação

As telas `/login` e `/registrar` renderizam com o mesmo conceito da Landing Page: fundo carvão, cartão elevado com borda discreta, linha superior esmeralda, marca com monograma verde, títulos Manrope de alta hierarquia, campos escuros sólidos, foco esmeralda e CTA preenchido.

Os links de autenticação apontam para `/registrar` como alias principal e os fluxos pós-login/pós-cadastro apontam para `/aura`, mantendo `/register` e `/aurafinance` como compatibilidade.

## Escopo da aplicação

A mudança utiliza os tokens globais já existentes e propaga a linguagem para o shell autenticado, barra lateral, dashboard, gráficos, caixinhas, modal de transações e dropdown customizado. Nenhuma integração de API, cálculo, privacidade ou persistência foi alterada.

## Validação de rotas

O acesso a `/aura` sem token redireciona para `/login`, confirmando que o painel permanece protegido. A Landing Page voltou a renderizar em `/` com a mesma composição, e seus CTAs passaram a apontar para `/registrar` e `/aura` como caminhos principais.
