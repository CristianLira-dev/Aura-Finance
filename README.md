<<<<<<< HEAD
# Aura Finance

## Visão geral

O Aura Finance é uma aplicação React com uma API Express. A autenticação e a persistência dos dados financeiros são fornecidas pelo **Supabase**. O backend usa o Supabase Auth para cadastro, login e validação de sessão, enquanto transações, lançamentos agendados, caixinhas e eventos são armazenados no PostgreSQL do projeto.

## Configuração local

Copie `.env.example` para `.env` e preencha as variáveis do Supabase. A chave `SUPABASE_SECRET_KEY` é usada apenas pelo servidor e o arquivo `.env` é ignorado pelo Git.

| Variável | Finalidade |
| --- | --- |
| `SUPABASE_URL` | URL do projeto Supabase. |
| `SUPABASE_PUBLISHABLE_KEY` | Chave pública utilizada pelo backend nos fluxos de autenticação. |
| `SUPABASE_SECRET_KEY` | Chave exclusiva do backend para operações administrativas de dados. Nunca a exponha no navegador. |
| `SUPABASE_JWKS_URL` | Endpoint público de chaves de assinatura do Supabase Auth. |
| `CORS_ORIGIN` | Origem permitida para o cliente web; localmente, use `http://localhost:5173`. |
| `SUPABASE_AUTO_CONFIRM_EMAIL` | Use `true` somente em desenvolvimento/teste para criar contas já confirmadas, sem enviar e-mails. Mantenha `false` em produção. |

Instale as dependências e inicie a aplicação completa:

```bash
npm install
npm run dev
```

O cliente Vite será iniciado na porta padrão e a API ficará disponível em `http://localhost:3001`.

## Banco de dados e segurança

O esquema em `database/schema.sql` contém as tabelas, índices, funções, *triggers* e políticas RLS do projeto. Ele já foi aplicado ao projeto Supabase configurado. Cada tabela financeira referencia `auth.users`, e as políticas de **Row Level Security** limitam o acesso aos registros do próprio usuário autenticado.

> Para novas instâncias Supabase, aplique o conteúdo de `database/schema.sql` pelo SQL Editor ou por uma migração controlada. Não use a chave secreta, nem credenciais de banco, em arquivos versionados.

## Endpoints principais

| Grupo | Operações |
| --- | --- |
| Autenticação | `POST /api/register` e `POST /api/login`. |
| Transações | Listar, criar e excluir em `/api/transactions`. |
| Agendamentos | Listar e criar em `/api/scheduled-transactions`. |
| Caixinhas | Listar, criar e transferir valores em `/api/investment-boxes`. |
| Atividade | Consultar eventos em `/api/activity-logs`. |

Todas as rotas de dados exigem o token de acesso emitido pelo Supabase Auth.

## Lançamentos com IA

No botão de adicionar transação, selecione **Adicionar com IA** e descreva o lançamento em linguagem natural, por exemplo: `Paguei R$ 120 de internet hoje`. A interface está preparada para esse fluxo, mas o endpoint de interpretação ainda requer a configuração de um provedor de IA.
=======
# AuraFinance

> **Clareza para organizar o presente. Confiança para planejar o futuro.**

O **AuraFinance** é uma experiência de gestão financeira pessoal criada para transformar informações dispersas em uma visão mais simples, clara e consciente da vida financeira.

Mais do que registrar receitas e despesas, o produto foi pensado para ajudar cada pessoa a compreender seus hábitos, acompanhar sua evolução e tomar decisões com mais segurança. A proposta é unir organização, contexto e uma experiência visual sofisticada em um único espaço.

## O conceito

Cuidar das finanças não deveria exigir planilhas complexas, múltiplas ferramentas ou conhecimentos técnicos. O AuraFinance nasce para tornar esse processo mais acessível, visual e próximo da rotina real de cada usuário.

A plataforma reúne as principais informações financeiras em uma experiência única, permitindo acompanhar movimentações, identificar padrões, visualizar prioridades e construir uma relação mais equilibrada com o dinheiro.

> **O AuraFinance não olha apenas para números. Ele ajuda a transformar números em decisões.**

## O problema que queremos resolver

Muitas pessoas sabem que precisam organizar a vida financeira, mas encontram dificuldades para manter registros atualizados, interpretar seus próprios hábitos e enxergar a evolução ao longo do tempo.

Despesas ficam espalhadas, receitas não são acompanhadas com precisão e objetivos acabam sendo adiados por falta de clareza. O AuraFinance foi concebido para reduzir essa fricção e oferecer uma leitura mais humana, objetiva e visual das finanças pessoais.

## Nossa proposta de valor

| Pilar | Experiência proporcionada |
| --- | --- |
| **Clareza** | Informações organizadas para facilitar a compreensão da vida financeira. |
| **Controle** | Acompanhamento de receitas, despesas, investimentos e compromissos. |
| **Consciência** | Visualização de hábitos e padrões que influenciam as decisões. |
| **Planejamento** | Apoio para transformar objetivos financeiros em próximos passos. |
| **Privacidade** | Uma experiência pensada para que o usuário mantenha seus dados sob controle. |
| **Simplicidade** | Menos complexidade operacional e mais foco no que realmente importa. |

## Uma visão completa da vida financeira

O AuraFinance oferece uma experiência integrada para acompanhar diferentes dimensões do cotidiano financeiro. Cada recurso foi desenhado para funcionar de maneira intuitiva e contribuir para uma visão mais ampla do momento atual e das possibilidades futuras.

### Dashboard financeiro

Uma visão geral com os principais indicadores da vida financeira, incluindo saldo disponível, receitas, despesas, economia e evolução ao longo do tempo.

O dashboard foi pensado para apresentar contexto, não apenas valores isolados. Indicadores, gráficos e movimentações recentes trabalham juntos para mostrar o que está acontecendo e quais sinais merecem atenção.

### Registros de movimentações

Receitas, despesas e investimentos podem ser organizados em um histórico centralizado, com informações de descrição, categoria, data, valor e observações.

A experiência permite corrigir, revisar e atualizar registros sem perder a consistência da visão financeira do usuário.

### Categorias personalizadas

As movimentações podem ser organizadas por categorias que refletem a realidade de cada pessoa. Sugestões comuns tornam o início mais rápido, enquanto categorias personalizadas permitem adaptar a experiência a diferentes estilos de vida.

### Evolução financeira

Gráficos de linha e indicadores visuais ajudam a acompanhar a evolução do saldo, o comportamento das receitas e o controle das despesas ao longo do tempo.

A intenção é tornar perceptível aquilo que muitas vezes passa despercebido em uma lista de números: progresso, mudanças de comportamento e oportunidades de melhoria.

### Importação de extratos

O AuraFinance foi pensado para reduzir o trabalho manual de organização. Extratos podem ser analisados, convertidos em movimentações e apresentados para revisão antes da confirmação.

A pessoa mantém o controle sobre o que será salvo, podendo revisar categorias, datas, valores e possíveis duplicidades antes de concluir a operação.

### Exportação e portabilidade

As informações financeiras podem ser utilizadas em diferentes contextos, permitindo que o usuário tenha mais liberdade para consultar, transportar e analisar seu histórico quando necessário.

### Planejamento e objetivos

A organização financeira ganha mais significado quando está conectada a objetivos. O AuraFinance cria espaço para acompanhar prioridades, estruturar planos e visualizar a relação entre escolhas do presente e possibilidades futuras.

## Uma experiência que acompanha o usuário

A interface do AuraFinance foi construída para ser acolhedora, objetiva e consistente. A navegação prioriza hierarquia visual, linguagem clara e interações que ajudam o usuário a concluir suas tarefas sem distrações desnecessárias.

A experiência visual combina superfícies sólidas, contraste equilibrado, tipografia legível e detalhes esmeralda que reforçam a sensação de confiança, progresso e organização.

O produto também contempla diferentes necessidades de uso, com modo claro e escuro, adaptação para dispositivos móveis, foco em acessibilidade e recursos de privacidade para ocultar valores quando necessário.

## Privacidade como parte da experiência

Informações financeiras são pessoais e devem ser tratadas com responsabilidade. Por isso, a privacidade não é apresentada como um recurso adicional, mas como parte fundamental da experiência do AuraFinance.

O usuário pode controlar a exposição visual dos valores, revisar suas preferências e utilizar o produto com mais tranquilidade em diferentes ambientes e situações do dia a dia.

## Para quem é o AuraFinance

O AuraFinance foi pensado para pessoas que desejam entender melhor sua relação com o dinheiro, independentemente do nível de experiência com organização financeira.

Ele pode apoiar quem está começando a registrar as próprias movimentações, quem busca mais disciplina no acompanhamento mensal e quem deseja enxergar com mais clareza o caminho entre a situação atual e seus objetivos.

## O que torna o AuraFinance diferente

A proposta do AuraFinance não é transformar a vida financeira em uma obrigação burocrática. O objetivo é criar uma experiência que incentive melhores decisões por meio de informação organizada, visualização clara e uma relação mais natural com o planejamento.

O diferencial está na combinação entre simplicidade e profundidade: simples o suficiente para fazer parte da rotina, completo o suficiente para acompanhar diferentes momentos da vida financeira.

## Visão de futuro

O AuraFinance está sendo desenvolvido como um espaço cada vez mais inteligente, pessoal e útil para decisões financeiras.

A visão é evoluir de um organizador de movimentações para um companheiro de planejamento: uma experiência capaz de ajudar o usuário a perceber padrões, antecipar necessidades, acompanhar conquistas e construir uma relação mais consciente com seus recursos.

## Identidade

| Elemento | Direção do AuraFinance |
| --- | --- |
| **Personalidade** | Claro, confiável, sofisticado e próximo. |
| **Estética** | Minimalista, tecnológica e funcional. |
| **Linguagem** | Direta, acolhedora e orientada à ação. |
| **Sensação** | Controle, tranquilidade e evolução. |
| **Princípio** | A tecnologia deve simplificar decisões, não complicá-las. |

## AuraFinance

**Uma forma mais clara de olhar para o seu dinheiro.**

Organize escolhas. Acompanhe o que importa. Planeje o próximo passo.
>>>>>>> 1b27d00360ce5c3006f9c2fc3b9da3246550c7da
