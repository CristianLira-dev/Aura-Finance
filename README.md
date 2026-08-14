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
