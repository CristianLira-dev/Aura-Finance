import { useEffect, useMemo, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { FaArrowUp, FaChartLine, FaCheck, FaClock, FaEdit, FaFileAlt, FaPlus, FaShieldAlt, FaTrash } from "react-icons/fa";
import Dashboard from "../components/Dashboard/Dashboard";
import ExpensesChart from "../components/ExpensesChart/ExpensesChart";
import EvolutionChart from "../components/EvolutionChart/EvolutionChart";
import IncomeChart from "../components/IncomeChart/IncomeChart";
import InvestmentBoxes from "../components/InvestmentBoxes/InvestmentBoxes";
import JointAccountPanel from "../components/JointAccount/JointAccountPanel";
import StatementExport from "../components/StatementExport/StatementExport";
import StatementImport from "../components/StatementImport/StatementImport";
import DataSkeleton from "../components/Loading/DataSkeleton";
import { getApiBase } from "../lib/apiBase";
import { countScheduledRealizedTransactions } from "../lib/scheduledDebitCount";
import { getRecordSelectionSummary } from "../lib/recordSelectionSummary";
import { formatReferenceMonth, isFinanciallyEffectiveTransaction, isPendingTransaction, SCHEDULE_MODE } from "../lib/transactions";
import styles from "./auraRoutes.module.css";

const formatCurrency = (value) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(value || 0));
const formatDate = (value) => value ? new Intl.DateTimeFormat("pt-BR").format(new Date(`${value}T00:00:00`)) : "—";

function useAuraContext() {
  return useOutletContext();
}

function RouteHeader({ eyebrow, title, description, action }) {
  return (
    <header className={styles.routeHeader}>
      <div>
        <p className={styles.eyebrow}>{eyebrow}</p>
        <h1>{title}</h1>
        {description ? <p className={styles.description}>{description}</p> : null}
      </div>
      {action}
    </header>
  );
}

export function AuraDashboardPage() {
  const context = useAuraContext();
  return <Dashboard {...context.dashboardProps} />;
}

export function AuraRecordsPage() {
  const {
    transactions,
    effectiveTransactions,
    scheduledTransactions,
    isDataLoading,
    onEditTransaction,
    onDeleteTransaction,
    onDeleteScheduledTransaction,
    onMarkTransactionPaid,
    openTransactionModal,
  } = useAuraContext();
  const [filter, setFilter] = useState("all");
  const [visibleRecordsCount, setVisibleRecordsCount] = useState(5);
  const [visibleScheduledCount, setVisibleScheduledCount] = useState(5);
  const [payingTransactionId, setPayingTransactionId] = useState(null);
  const [selectedRecordIds, setSelectedRecordIds] = useState([]);
  const settledTransactions = useMemo(
    () => effectiveTransactions || transactions.filter(isFinanciallyEffectiveTransaction),
    [effectiveTransactions, transactions],
  );
  const pendingExpenses = useMemo(
    () => transactions
      .filter((transaction) => transaction.type === "expense" && isPendingTransaction(transaction))
      .sort((first, second) => String(second.referenceMonth || "").localeCompare(String(first.referenceMonth || ""))),
    [transactions],
  );
  const pendingGroups = useMemo(() => {
    const groups = new Map();
    pendingExpenses.forEach((transaction) => {
      const key = transaction.referenceMonth || "sem-mes";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(transaction);
    });
    return [...groups.entries()];
  }, [pendingExpenses]);
  const records = useMemo(
    () => settledTransactions.filter((transaction) => filter === "all" || transaction.type === filter),
    [settledTransactions, filter],
  );
  const visibleRecords = records.slice(0, visibleRecordsCount);
  const selectableVisibleRecords = visibleRecords.filter((transaction) => ["income", "expense"].includes(transaction.type));
  const selectedRecords = settledTransactions.filter((transaction) => selectedRecordIds.includes(String(transaction.id)));
  const selectionSummary = getRecordSelectionSummary(selectedRecords);
  const allVisibleSelectableRecordsSelected = selectableVisibleRecords.length > 0
    && selectableVisibleRecords.every((transaction) => selectedRecordIds.includes(String(transaction.id)));
  const visibleScheduledTransactions = scheduledTransactions.slice(0, visibleScheduledCount);

  useEffect(() => {
    setVisibleRecordsCount(5);
    setVisibleScheduledCount(5);
  }, [filter, scheduledTransactions.length, transactions.length]);

  useEffect(() => {
    const selectableIds = new Set(
      settledTransactions
        .filter((transaction) => ["income", "expense"].includes(transaction.type))
        .map((transaction) => String(transaction.id)),
    );
    setSelectedRecordIds((current) => current.filter((recordId) => selectableIds.has(recordId)));
  }, [settledTransactions]);

  const toggleRecordSelection = (transactionId) => {
    const normalizedId = String(transactionId);
    setSelectedRecordIds((current) => (
      current.includes(normalizedId)
        ? current.filter((recordId) => recordId !== normalizedId)
        : [...current, normalizedId]
    ));
  };

  const toggleVisibleRecordSelection = () => {
    const visibleIds = selectableVisibleRecords.map((transaction) => String(transaction.id));
    setSelectedRecordIds((current) => {
      if (allVisibleSelectableRecordsSelected) {
        return current.filter((recordId) => !visibleIds.includes(recordId));
      }
      return [...new Set([...current, ...visibleIds])];
    });
  };

  const handleMarkPaid = async (transactionId) => {
    if (!onMarkTransactionPaid || payingTransactionId) return;
    setPayingTransactionId(transactionId);
    try {
      await onMarkTransactionPaid(transactionId);
    } finally {
      setPayingTransactionId(null);
    }
  };

  if (isDataLoading) return <DataSkeleton variant="table" />;

  return (
    <section className={styles.routePage}>
      <RouteHeader eyebrow="HISTÓRICO FINANCEIRO" title="Registros" description="Consulte e organize suas movimentações em um espaço dedicado." action={<button type="button" className={styles.primaryButton} onClick={openTransactionModal}><FaPlus /> Novo registro</button>} />

      {pendingExpenses.length ? (
        <section className={styles.scheduledCard} aria-labelledby="pending-expenses-title">
          <div className={styles.cardHeading}>
            <div>
              <p className={styles.eyebrow}>LEMBRETES DO MÊS</p>
              <h2 id="pending-expenses-title">Despesas pendentes</h2>
              <p className={styles.description}>Esses valores ainda não foram descontados do saldo. Dê baixa somente quando o pagamento realmente acontecer.</p>
            </div>
            <span className={styles.counter}>{pendingExpenses.length} pendente(s)</span>
          </div>
          <div className={styles.scheduledList}>
            {pendingGroups.map(([referenceMonth, items]) => (
              <section className={styles.scheduledItem} key={referenceMonth}>
                <div className={styles.scheduledTitle}>
                  <span>Mês de referência</span>
                  <h3><FaClock aria-hidden="true" /> {formatReferenceMonth(referenceMonth)}</h3>
                </div>
                <div className={styles.scheduledList}>
                  {items.map((transaction) => (
                    <article className={styles.scheduledItem} key={transaction.id}>
                      <div className={styles.scheduledItemHeader}>
                        <div className={styles.scheduledTitle}>
                          <span>Despesa aguardando baixa</span>
                          <h3>{transaction.description || "Despesa pendente"}</h3>
                        </div>
                        <span className={`${styles.typeBadge} ${styles.expense}`}>Pendente</span>
                      </div>
                      <div className={styles.scheduledDetails}>
                        <div><span>Valor</span><strong className={styles.amount}>{formatCurrency(transaction.amount)}</strong></div>
                        <div><span>Categoria</span><strong>{transaction.category || "Sem categoria"}</strong></div>
                        <div><span>Data</span><strong>Sem data fixa</strong></div>
                        <div><span>Referência</span><strong>{formatReferenceMonth(transaction.referenceMonth)}</strong></div>
                        <div>
                          <span>Ação</span>
                          <button
                            type="button"
                            className={styles.primaryButton}
                            onClick={() => handleMarkPaid(transaction.id)}
                            disabled={payingTransactionId === transaction.id}
                          >
                            <FaCheck aria-hidden="true" />
                            {payingTransactionId === transaction.id ? "Registrando..." : "Marcar como pago"}
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </section>
      ) : null}

      <div className={styles.filterBar} role="tablist" aria-label="Filtrar registros">
        {[{ id: "all", label: "Todos" }, { id: "income", label: "Receitas" }, { id: "expense", label: "Despesas" }, { id: "investment", label: "Investimentos" }].map((item) => <button key={item.id} type="button" className={filter === item.id ? styles.filterActive : styles.filterButton} onClick={() => setFilter(item.id)}>{item.label}</button>)}
      </div>
      <section className={styles.tableCard}>
        <div className={styles.cardHeading}><div><p className={styles.eyebrow}>MOVIMENTAÇÕES</p><h2>Registros financeiros</h2></div><span className={styles.counter}>{records.length} registros</span></div>

        {selectionSummary.hasSelection ? (
          <section className={styles.selectionSummary} aria-live="polite" aria-label="Resumo dos registros selecionados">
            <div className={styles.selectionSummaryHeader}>
              <div>
                <p className={styles.eyebrow}>SELEÇÃO ATUAL</p>
                <strong>{selectionSummary.selectedCount} registro(s) selecionado(s)</strong>
              </div>
              <button type="button" className={styles.clearSelectionButton} onClick={() => setSelectedRecordIds([])}>
                Limpar seleção
              </button>
            </div>
            <div className={styles.selectionMetrics}>
              {selectionSummary.showIncome ? (
                <article className={styles.selectionIncome}>
                  <span>Receitas</span>
                  <strong>{formatCurrency(selectionSummary.income)}</strong>
                </article>
              ) : null}
              {selectionSummary.showExpense ? (
                <article className={styles.selectionExpense}>
                  <span>Gastos</span>
                  <strong>{formatCurrency(selectionSummary.expense)}</strong>
                </article>
              ) : null}
              {selectionSummary.showBalance ? (
                <article className={styles.selectionBalance}>
                  <span>Saldo</span>
                  <strong>{formatCurrency(selectionSummary.balance)}</strong>
                </article>
              ) : null}
            </div>
          </section>
        ) : null}

        {records.length ? <>
          <div className={styles.tableWrap}>
            <table>
              <thead>
                <tr>
                  <th className={styles.selectionColumn}>
                    <input
                      type="checkbox"
                      className={styles.recordCheckbox}
                      checked={allVisibleSelectableRecordsSelected}
                      onChange={toggleVisibleRecordSelection}
                      disabled={selectableVisibleRecords.length === 0}
                      aria-label="Selecionar receitas e despesas visíveis"
                    />
                  </th>
                  <th>Descrição</th>
                  <th>Categoria</th>
                  <th>Data</th>
                  <th>Tipo</th>
                  <th>Valor</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {visibleRecords.map((transaction) => {
                  const isSelectable = ["income", "expense"].includes(transaction.type);
                  const isSelected = selectedRecordIds.includes(String(transaction.id));
                  return (
                    <tr key={transaction.id} className={isSelected ? styles.selectedRow : undefined}>
                      <td data-label="Selecionar" className={styles.selectionCell}>
                        {isSelectable ? (
                          <input
                            type="checkbox"
                            className={styles.recordCheckbox}
                            checked={isSelected}
                            onChange={() => toggleRecordSelection(transaction.id)}
                            aria-label={`Selecionar ${transaction.description || "movimentação"}`}
                          />
                        ) : <span className={styles.notSelectable} aria-label="Investimentos não entram nesta seleção">—</span>}
                      </td>
                      <td data-label="Descrição"><strong>{transaction.description || "Movimentação"}</strong></td>
                      <td data-label="Categoria">{transaction.category || "Sem categoria"}</td>
                      <td data-label="Data">{formatDate(transaction.date)}</td>
                      <td data-label="Tipo"><span className={`${styles.typeBadge} ${styles[transaction.type]}`}>{transaction.type === "income" ? "Receita" : transaction.type === "expense" ? "Despesa" : "Investimento"}</span></td>
                      <td data-label="Valor" className={styles.amount}>{transaction.type === "expense" ? "−" : "+"}{formatCurrency(transaction.amount)}</td>
                      <td data-label="Ações"><div className={styles.rowActions}><button type="button" className={styles.textAction} onClick={() => onEditTransaction(transaction, "transacao")}>Editar</button><button type="button" className={styles.deleteAction} onClick={() => onDeleteTransaction(transaction.id)}>Excluir</button></div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {visibleRecordsCount < records.length ? <button type="button" className={styles.loadMoreButton} onClick={() => setVisibleRecordsCount((current) => current + 10)}>Ver mais</button> : null}
        </> : <div className={styles.emptyState}><FaFileAlt /><strong>Nenhum registro encontrado</strong><p>Crie seu primeiro lançamento para começar a acompanhar sua vida financeira.</p><button type="button" className={styles.primaryButton} onClick={openTransactionModal}><FaPlus /> Adicionar registro</button></div>}
      </section>
      {scheduledTransactions.length ? (
        <section className={styles.scheduledCard} aria-labelledby="scheduled-records-title">
          <div className={styles.cardHeading}>
            <div>
              <p className={styles.eyebrow}>LANÇAMENTOS PROGRAMADOS</p>
              <h2 id="scheduled-records-title">Detalhes dos agendamentos</h2>
            </div>
            <span className={styles.counter}>{scheduledTransactions.length} itens</span>
          </div>
          <div className={styles.scheduledList}>
            {visibleScheduledTransactions.map((item) => {
              const typeLabel = item.type === "income" ? "Receita" : "Despesa";
              const recurrenceLabel = item.recurrence === "monthly" ? "Mensal" : "Uma vez";
              const isFlexible = item.scheduleMode === SCHEDULE_MODE.FLEXIBLE_MONTH;
              const debitsCount = countScheduledRealizedTransactions(item, transactions);
              return (
                <article className={styles.scheduledItem} key={item.id}>
                  <div className={styles.scheduledItemHeader}>
                    <div className={styles.scheduledTitle}>
                      <span>Nome / descrição</span>
                      <h3>{item.description || "Lançamento programado"}</h3>
                    </div>
                    <div className={styles.scheduledActions}>
                      <span className={`${styles.typeBadge} ${styles[item.type]}`}>{typeLabel}</span>
                      <button type="button" className={styles.scheduledAction} onClick={() => onEditTransaction(item, "agendamento")} aria-label={`Editar agendamento ${item.description || "programado"}`} title="Editar agendamento">
                        <FaEdit aria-hidden="true" />
                      </button>
                      <button type="button" className={`${styles.scheduledAction} ${styles.scheduledDeleteAction}`} onClick={() => onDeleteScheduledTransaction?.(item.id)} aria-label={`Excluir agendamento ${item.description || "programado"}`} title="Excluir agendamento">
                        <FaTrash aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <div className={styles.scheduledDetails}>
                    <div><span>Valor</span><strong className={styles.amount}>{formatCurrency(item.amount)}</strong></div>
                    <div><span>Categoria</span><strong>{item.category || "Sem categoria"}</strong></div>
                    <div><span>{isFlexible ? "Próximo mês" : "Próximo débito"}</span><strong>{isFlexible ? formatReferenceMonth(item.nextReferenceMonth) : formatDate(item.nextDate)}</strong></div>
                    <div><span>Recorrência</span><strong>{recurrenceLabel}</strong></div>
                    <div><span>Modelo</span><strong>{isFlexible ? "Sem data fixa" : "Data fixa"}</strong></div>
                    <div><span>Débitos realizados</span><strong>{debitsCount} vez(es)</strong></div>
                  </div>
                </article>
              );
            })}
          </div>
          {visibleScheduledCount < scheduledTransactions.length ? (
            <button type="button" className={styles.loadMoreButton} onClick={() => setVisibleScheduledCount((current) => current + 10)}>
              Ver mais
            </button>
          ) : null}
        </section>
      ) : null}
    </section>
  );
}

export function AuraIncomePage() { const { effectiveTransactions, isDataLoading } = useAuraContext(); if (isDataLoading) return <DataSkeleton variant="chart" />; return <section className={styles.routePage}><RouteHeader eyebrow="ENTRADAS" title="Receitas" description="Acompanhe suas fontes de renda e a evolução das entradas." /><IncomeChart transactions={effectiveTransactions} /></section>; }
export function AuraExpensesPage() { const { effectiveTransactions, isDataLoading } = useAuraContext(); if (isDataLoading) return <DataSkeleton variant="chart" />; return <section className={styles.routePage}><RouteHeader eyebrow="SAÍDAS" title="Despesas" description="Visualize a distribuição dos seus gastos e identifique oportunidades de organização." /><ExpensesChart transactions={effectiveTransactions} /></section>; }
export function AuraEvolutionPage() { const { effectiveTransactions, isDataLoading } = useAuraContext(); if (isDataLoading) return <DataSkeleton variant="chart" />; return <section className={styles.routePage}><RouteHeader eyebrow="ANÁLISE" title="Evolução financeira" /><EvolutionChart transactions={effectiveTransactions} /></section>; }
export function AuraCategoriesPage() { const { effectiveTransactions, isDataLoading } = useAuraContext(); if (isDataLoading) return <DataSkeleton variant="chart" />; return <section className={styles.routePage}><RouteHeader eyebrow="ANÁLISE" title="Categorias" description="Entenda quais categorias concentram seus gastos." /><ExpensesChart transactions={effectiveTransactions} /></section>; }

export function AuraInvestPage() {
  const { effectiveTransactions, isDataLoading } = useAuraContext();
  if (isDataLoading) return <DataSkeleton variant="chart" />;
  const investments = effectiveTransactions.filter((transaction) => transaction.type === "investment");
  const total = investments.reduce((sum, transaction) => sum + Number(transaction.amount || 0), 0);
  return <section className={styles.routePage}><RouteHeader eyebrow="INVESTIMENTOS" title="Visão de investimentos" description="Acompanhe a evolução das aplicações e o total direcionado para investimentos." /><div className={styles.metricGrid}><article className={styles.metricInvested}><FaChartLine /><span>Total investido</span><strong>{formatCurrency(total)}</strong></article><article className={styles.metricMovements}><FaArrowUp /><span>Movimentações</span><strong>{investments.length}</strong></article><article className={styles.metricStrategy}><FaShieldAlt /><span>Estratégia</span><strong>Diversificação</strong></article></div><EvolutionChart transactions={investments} /></section>;
}

export function AuraBoxInvestPage() {
  const { investmentBoxes, availableBalance, isDataLoading, onCreateBox, onTransfer } = useAuraContext();
  if (isDataLoading) return <DataSkeleton variant="chart" />;
  return <section className={styles.routePage}><RouteHeader eyebrow="CAIXINHAS" title="Caixinhas" /><InvestmentBoxes boxes={investmentBoxes} availableBalance={availableBalance} onCreateBox={onCreateBox} onTransfer={onTransfer} /></section>;
}
export function AuraStatementPage() { const { onExportStatement } = useAuraContext(); return <section className={styles.routePage}><RouteHeader eyebrow="DOCUMENTOS" title="Extrato" description="Exporte seu histórico financeiro em PDF, CSV ou OFX." /><StatementExport onExport={onExportStatement} /></section>; }
export function AuraImportPage() { const { onImportPreview, onImportConfirm } = useAuraContext(); return <section className={styles.routePage}><RouteHeader eyebrow="IMPORTAÇÃO" title="Importar extrato" description="Analise um arquivo bancário, revise os lançamentos e confirme a importação." /><StatementImport onPreview={onImportPreview} onConfirm={onImportConfirm} /></section>; }

export function AuraJointAccountPage({ section = "overview" }) {
  const { authFetch } = useAuraContext();
  const navigate = useNavigate();
  const basePath = "/aura/contaconjunta";
  const sectionPath = section === "overview" ? basePath : `${basePath}/${section === "members" ? "membros" : section === "transactions" ? "movimentacoes" : "investimentos"}`;

  const jointAccountAuthFetch = async (path, options = {}) => {
    const token = String(localStorage.getItem("authToken") || "").trim();
    const method = options.method || "GET";
    console.log("[joint-account] authFetch:start", { path, method, hasToken: Boolean(token) });
    if (!token) {
      console.error("[joint-account] authFetch:missing-token", { path, method });
      throw new Error("Usuário não autenticado.");
    }

    const requestOptions = {
      ...options,
      headers: {
        ...(options.headers || {}),
        Authorization: `Bearer ${token}`,
        "Cache-Control": "no-cache",
        Pragma: "no-cache",
      },
      credentials: "include",
      cache: "no-store",
    };

    let response;
    try {
      response = await authFetch(path, requestOptions);
      console.log("[joint-account] authFetch:response", { path, method, status: response.status, ok: response.ok });
    } catch (requestError) {
      console.error("[joint-account] authFetch:exception", { path, method, message: requestError?.message, stack: requestError?.stack });
      throw requestError;
    }
    if (response.status !== 401) return response;

    console.warn("[joint-account] authFetch:retry-after-401", { path, method });
    const retryToken = String(localStorage.getItem("authToken") || "").trim();
    if (!retryToken) {
      console.error("[joint-account] authFetch:retry-missing-token", { path, method });
      return response;
    }
    const apiBase = getApiBase();
    const url = new URL(apiBase + path, window.location.origin);
    url.searchParams.set("_t", String(Date.now()));
    try {
      const retryResponse = await fetch(url.toString(), {
        ...options,
        headers: {
          ...(options.headers || {}),
          Authorization: `Bearer ${retryToken}`,
          "Cache-Control": "no-cache",
          Pragma: "no-cache",
        },
        credentials: "include",
        cache: "no-store",
      });
      console.log("[joint-account] authFetch:retry-response", { path, method, status: retryResponse.status, ok: retryResponse.ok });
      return retryResponse;
    } catch (requestError) {
      console.error("[joint-account] authFetch:retry-exception", { path, method, message: requestError?.message, stack: requestError?.stack });
      throw requestError;
    }
  };

  return <JointAccountPanel authFetch={jointAccountAuthFetch} initialSection={section} onSectionChange={(nextSection) => navigate(nextSection === "overview" ? basePath : `${basePath}/${nextSection === "members" ? "membros" : nextSection === "transactions" ? "movimentacoes" : "investimentos"}`)} routePath={sectionPath} />;
}
