[![AuraFinance — O que entrou, o que saiu e quanto sobrou. Resumo no computador e evolução financeira no celular.](docs/readme/capa.png)](https://aura-finance-system.vercel.app/)

<p align="center">
  <strong><a href="https://aura-finance-system.vercel.app/">Abrir AuraFinance</a></strong> &nbsp; · &nbsp;
  <a href="#demonstração">Demonstração</a> &nbsp; · &nbsp;
  <a href="#galeria">Galeria</a> &nbsp; · &nbsp;
  <a href="#instagram">Instagram</a> &nbsp; · &nbsp;
  <a href="#desenvolvimento-local">Desenvolvimento local</a>
</p>

O **AuraFinance** é um app web de finanças pessoais e compartilhadas. Ele reúne lançamentos, contas a pagar e reservas por objetivo. Você pode conferir o saldo disponível hoje, comparar os gastos por categoria e consultar o histórico de uma conta conjunta.

**Explore sem cadastro.** Na [página inicial](https://aura-finance-system.vercel.app/), abra o **Tour guiado** na prévia do painel. Experimente trocar o período e filtrar as movimentações por receitas ou despesas.

## Demonstração

### Quanto sobrou do projeto de design?

Marina recebeu **R$ 1.200** pelo trabalho. Para descobrir quanto sobrou, ela abre **Registros** e seleciona o pagamento, a impressão de R$ 320 e o transporte de R$ 80. A cada clique, o painel recalcula o resultado da seleção. A compra de mercado fica fora da conta.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/registros.png">
  <img src="docs/readme/selecao.gif" width="100%" alt="Marina seleciona o pagamento de R$ 1.200 e duas despesas. O saldo da seleção passa de R$ 1.200 para R$ 880 e termina em R$ 800.">
</picture>

**Sobraram R$ 800.** Esse valor corresponde apenas aos três lançamentos selecionados. [Ver a tela completa de Registros](docs/readme/registros.png).

## Galeria

As capturas e a animação mostram a interface do aplicativo em execução local, com respostas simuladas da API. Todos os nomes, valores e lançamentos são fictícios. Abra qualquer imagem para ver os detalhes.

| Resumo geral | Despesas por categoria |
| :--- | :--- |
| [![Resumo com receitas, investimentos, despesas, saldo disponível e próximos lançamentos](docs/readme/resumo.png)](docs/readme/resumo.png) | [![Gráfico de barras das despesas por categoria no tema claro](docs/readme/despesas.png)](docs/readme/despesas.png) |
| **Caixinhas de investimento** | **Exportação de extrato** |
| [![Reservas para emergências, viagem de férias e casa nova](docs/readme/caixinhas.png)](docs/readme/caixinhas.png) | [![Seleção do período e opções de download em PDF, CSV e OFX](docs/readme/extrato.png)](docs/readme/extrato.png) |

### No celular

<p align="center">
  <a href="docs/readme/celular-ia.png"><img width="32%" src="docs/readme/celular-ia.png" alt="Formulário de lançamento por texto com a frase Gastei R$ 80 com transporte ontem."></a>
  <a href="docs/readme/celular-caixinhas.png"><img width="32%" src="docs/readme/celular-caixinhas.png" alt="Lista de caixinhas e formulário para separar parte do saldo no tema claro."></a>
  <a href="docs/readme/celular-evolucao.png"><img width="32%" src="docs/readme/celular-evolucao.png" alt="Gráfico de evolução com saldo acumulado, receitas e despesas de julho a dezembro."></a>
</p>

O botão **+** abre um novo lançamento. Na barra inferior, **Caixinhas** mostra quanto já foi reservado para cada objetivo e **Relatórios** compara receitas, despesas e saldo acumulado ao longo dos meses.

## Recursos

| Tarefa | Como funciona |
| --- | --- |
| Registrar uma movimentação | Informe tipo, categoria, valor e data ou use **Adicionar com IA** para descrever a transação em uma frase. |
| Programar pagamentos | Defina uma data ou crie um lembrete mensal flexível. A despesa pendente só afeta o saldo quando você a marca como paga. |
| Separar uma reserva | Transfira parte do saldo disponível para uma caixinha. A transferência não conta como despesa. |
| Dividir as contas | Convide membros para uma conta conjunta e acompanhe as movimentações e os investimentos do grupo. |
| Importar um extrato | Envie CSV, OFX ou PDF com texto selecionável de até 2 MB. Revise as categorias e possíveis duplicidades antes de confirmar. |
| Exportar o histórico | Escolha o período e baixe as receitas e despesas em PDF, CSV ou OFX. |
| Ocultar valores | Use **Ocultar valores** no resumo ao consultar o painel em público. |

## Instagram

Conceito de carrossel em três peças para o feed, no formato **4:5** (1080 × 1350 px). A sequência apresenta o painel, retoma o exemplo do projeto de design e mostra como separar o dinheiro por objetivo.

<p align="center">
  <a href="docs/readme/instagram/01-resumo.jpg"><img width="32%" src="docs/readme/instagram/01-resumo.jpg" alt="1 de 3. Para onde vai seu dinheiro? Uma passageira consulta o celular no trem."></a>
  <a href="docs/readme/instagram/02-registros.jpg"><img width="32%" src="docs/readme/instagram/02-registros.jpg" alt="2 de 3. Quanto sobrou do projeto? Um recibo destaca R$ 800 de saldo após R$ 400 em gastos."></a>
  <a href="docs/readme/instagram/03-caixinhas.jpg"><img width="32%" src="docs/readme/instagram/03-caixinhas.jpg" alt="3 de 3. Cada plano, uma caixinha. Uma casa e um avião representam dois objetivos de poupança."></a>
</p>

<p align="center"><a href="docs/readme/instagram/">Ver as três artes em tamanho completo</a></p>

## Arquitetura

A interface em **React 18** usa **React Router** para navegação e **Chart.js** para os gráficos. A API em **Node.js e Express 5** valida as sessões com o **Supabase Auth** e acessa os dados no **PostgreSQL**. O **Ollama** é opcional.

| Parte do projeto | Pontos de entrada |
| --- | --- |
| Interface e rotas | [App.jsx](src/App.jsx) · [Páginas](src/pages/) · [Componentes](src/components/) |
| Estado financeiro e regras de cálculo | [Painel](src/pages/aura.jsx) · [Funções auxiliares](src/lib/) · [Resumo da seleção](src/lib/recordSelectionSummary.js) |
| API | [Inicialização](backend/runtime.js) · [Rotas](backend/server.js) · [Conta conjunta](backend/joint-account-routes.js) |
| Extratos e IA | [Importação](backend/statement-import.js) · [Exportação](backend/statement-export.js) · [Ollama](backend/ollama.js) |
| Dados e autenticação | [Clientes Supabase](backend/supabase.js) · [Migrações SQL](supabase/migrations/) · [Verificação por e-mail](backend/email-auth.js) |

## Desenvolvimento local

Use **Node.js 22** e **npm**, como no [fluxo de integração contínua](.github/workflows/verify.yml).

```bash
git clone https://github.com/CristianLira-dev/Aura-Finance.git
cd Aura-Finance
npm ci
```

### Abrir a interface

Execute `npm run dev:web` e acesse [localhost:5173](http://localhost:5173/). A página inicial e o tour demonstrativo podem ser explorados sem credenciais.

> [!IMPORTANT]
> Sem `VITE_API_URL`, o [cliente HTTP](src/lib/apiBase.js) usa a API publicada mesmo em desenvolvimento. Para testar gravações em ambiente isolado, configure a API local e um projeto Supabase de desenvolvimento antes de entrar na conta. O [proxy do Vite](vite.config.js) também direciona chamadas relativas a `/api/joint-accounts` para o ambiente publicado.

### Executar a interface e a API

Use um projeto Supabase com o esquema base do AuraFinance instalado. As [migrações versionadas](supabase/migrations/) alteram tabelas existentes, como `public.transactions`, e são insuficientes para iniciar um banco vazio.

Crie um arquivo `.env` na raiz e preencha os campos entre `<` e `>` com os dados do ambiente de desenvolvimento.

```dotenv
VITE_API_URL=http://localhost:3001
PUBLIC_APP_URL=http://localhost:5173
PORT=3001
SUPABASE_URL=https://<projeto>.supabase.co
SUPABASE_PUBLISHABLE_KEY=<chave_publicavel>
SUPABASE_SECRET_KEY=<chave_secreta>
```

Mantenha o arquivo fora do Git. Variáveis com prefixo `VITE_` ficam disponíveis no navegador. Guarde as chaves secretas exclusivamente no servidor.

Com a configuração pronta, execute `npm run dev`. A interface abre na porta 5173 e a API escuta na porta 3001. Consulte [GET /api/health](http://localhost:3001/api/health) para verificar a conexão com o Supabase.

<details>
<summary><strong>Configurar cadastro, verificação e recuperação de senha com EmailJS</strong></summary>

O cadastro exige o envio do código de verificação. Configure `EMAILJS_SERVICE_ID` e `EMAILJS_PUBLIC_KEY` no servidor e associe os IDs aos modelos usados por cada fluxo. Se o serviço exigir autenticação privada, configure também `EMAILJS_PRIVATE_KEY`.

| Variável | Modelo |
| --- | --- |
| `EMAILJS_TEMPLATE_VERIFICATION_ID` | [Verificação por código](docs/emailjs-verification-template.html) |
| `EMAILJS_TEMPLATE_RESET_ID` | [Redefinição de senha](docs/emailjs-reset-password-template.html) |
| `EMAILJS_TEMPLATE_WELCOME_ID` | [Boas-vindas](docs/emailjs-welcome-template.html) |

</details>

<details>
<summary><strong>Habilitar o Ollama local ou na nuvem</strong></summary>

Com o modelo instalado no Ollama local, adicione estas variáveis ao ambiente do servidor e reinicie a API.

```dotenv
OLLAMA_ENABLED=true
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=qwen3:4b
```

Para a versão em nuvem, use `OLLAMA_BASE_URL=https://ollama.com`, `OLLAMA_MODEL=gpt-oss:20b` e informe `OLLAMA_API_KEY` apenas no servidor.

- **Lançamento por texto.** Ao clicar em **Interpretar e salvar com IA**, o app tenta salvar automaticamente a transação após a validação. Se a interpretação falhar, você pode preencher o formulário manual.
- **Extratos.** O servidor mascara padrões como CPF, CNPJ e números de conta antes de enviar o texto ao modelo. Outros dados, como descrições e valores, podem seguir para o provedor configurado. Se a IA estiver desativada ou não retornar movimentações válidas, o servidor tenta usar o resultado do processamento local. A importação passa pela prévia editável.

</details>

### Verificar o projeto

```bash
npm run lint
npm test
npm run build
```

O [GitHub Actions](https://github.com/CristianLira-dev/Aura-Finance/actions/workflows/verify.yml) executa essas verificações a cada envio para a branch `main`. Os [testes com Vitest](tests/) cobrem, entre outros fluxos, cálculo de saldo, registros selecionados, agendamentos, extratos e contas conjuntas.

---

Desenvolvido por [Cristian Lira](https://github.com/CristianLira-dev) · [Licença MIT](LICENSE)
