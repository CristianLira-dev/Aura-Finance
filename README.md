# Aura Finance

## Executar localmente

1. Copie `.env.example` para `.env`.
2. Defina `GROQ_API_KEY` com uma chave válida da Groq.
3. Execute `npm run dev`.

O aplicativo estará disponível no endereço mostrado pelo Vite. O comando também inicia a API local, que mantém a chave da Groq fora do navegador.

## Lançamentos com IA

No botão de adicionar transação, selecione **Adicionar com IA** e descreva o lançamento em linguagem natural, por exemplo: `Paguei R$ 120 de internet hoje`. A IA preenche os campos para revisão; ao confirmar, o painel e os gráficos são atualizados imediatamente.

## Banco de dados e API

A aplicação possui uma API Express que persiste usuários, transações, lançamentos agendados, caixinhas de investimento e o histórico de atividades em **PostgreSQL**. As rotas que alteram ou consultam dados financeiros exigem um token JWT e filtram os registros pelo usuário autenticado.

| Item | Finalidade |
| --- | --- |
| `DATABASE_URL` | URL de conexão PostgreSQL, mantida apenas no ambiente de execução. |
| `JWT_SECRET` | Segredo obrigatório para assinar os tokens de sessão. |
| `database/schema.sql` | Esquema versionado das tabelas e índices. |
| `npm run db:migrate` | Aplica o esquema no banco configurado. |
| `npm run dev:api` | Inicia a API na porta `3001` por padrão. |
| `npm run dev:full` | Inicia simultaneamente o cliente Vite e a API. |

Copie `.env.example` para `.env` e preencha os valores de conexão antes de iniciar a API. O arquivo `.env` é ignorado pelo Git e **não deve ser enviado ao repositório**. Para o cliente de desenvolvimento, informe `VITE_API_URL=http://localhost:3001` em `.env.local`.

> Antes do primeiro uso, crie o banco PostgreSQL indicado em `DATABASE_URL` e execute `npm run db:migrate`. Em produção, configure as mesmas variáveis no provedor de hospedagem; mantenha `DATABASE_SSL` habilitado, salvo se o ambiente local exigir `false`.
