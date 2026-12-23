[![AuraFinance — O que entrou, o que saiu e quanto sobrou. Resumo no computador e evolução financeira no celular.](docs/readme/capa.png)](https://aura-finance-system.vercel.app/)

<p align="center">
  <strong><a href="https://aura-finance-system.vercel.app/">Abrir AuraFinance</a></strong> &nbsp; · &nbsp;
  <a href="#demonstração">Demonstração</a> &nbsp; · &nbsp;
  <a href="#galeria">Galeria</a> &nbsp; · &nbsp;
  <a href="#instagram">Instagram</a>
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

As capturas e a animação mostram a interface do aplicativo com respostas simuladas da API. Todos os nomes, valores e lançamentos são fictícios. Abra qualquer imagem para ver os detalhes.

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

---

Desenvolvido por [Cristian Lira](https://github.com/CristianLira-dev) · [Licença MIT](LICENSE)
