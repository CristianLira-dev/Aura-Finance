import { useEffect, useMemo, useState } from "react";
import {
  FaArrowTrendUp,
  FaCalendarDays,
  FaCheck,
  FaChevronDown,
  FaCircleInfo,
  FaClock,
  FaMoneyBillTransfer,
  FaPlus,
  FaShieldHalved,
  FaTrash,
  FaUserPlus,
  FaUsers,
  FaXmark,
} from "react-icons/fa6";
import { useFeedback } from "../Feedback/FeedbackContext";
import TransactionModal from "../TransactionModal/TransactionModal";
import styles from "./JointAccountPanel.module.css";

const formatCurrency = (value) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(value || 0));
const formatDate = (value) => value ? new Intl.DateTimeFormat("pt-BR").format(new Date(`${value}T00:00:00`)) : "—";

function StatCard({ label, value, tone = "neutral", icon }) {
  return (
    <article className={`${styles.statCard} ${styles[tone] || ""}`}>
      <span className={styles.statIcon}>{icon}</span>
      <span className={styles.statLabel}>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function EmptyState({ title, message, action }) {
  return (
    <div className={styles.emptyState}>
      <FaUsers aria-hidden="true" />
      <strong>{title}</strong>
      <p>{message}</p>
      {action}
    </div>
  );
}

function JointAccountPanel({ authFetch }) {
  const { confirm, notify } = useFeedback();
  const [accounts, setAccounts] = useState([]);
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [details, setDetails] = useState(null);
  const [invitations, setInvitations] = useState([]);
  const [activeSection, setActiveSection] = useState("overview");
  const [isLoading, setIsLoading] = useState(true);
  const [isDetailsLoading, setIsDetailsLoading] = useState(false);
  const [error, setError] = useState("");
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [isCreateFormOpen, setIsCreateFormOpen] = useState(false);
  const [accountName, setAccountName] = useState("");
  const [isInviteFormOpen, setIsInviteFormOpen] = useState(false);
  const [userQuery, setUserQuery] = useState("");
  const [userResults, setUserResults] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [isSearchingUsers, setIsSearchingUsers] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);

  const selectedAccount = accounts.find((account) => account.id === selectedAccountId) || null;
  const pendingReceivedInvitations = invitations.filter((invitation) => invitation.isRecipient && invitation.status === "pending");
  const pendingSentInvitations = invitations.filter((invitation) => invitation.isSender && invitation.status === "pending");
  const transactions = useMemo(() => details?.transactions || [], [details?.transactions]);
  const members = details?.members || [];
  const activity = details?.activity || [];

  const summary = useMemo(() => {
    const income = transactions.filter((item) => item.type === "income").reduce((total, item) => total + Number(item.amount || 0), 0);
    const expense = transactions.filter((item) => item.type === "expense").reduce((total, item) => total + Number(item.amount || 0), 0);
    const investment = transactions.filter((item) => item.type === "investment").reduce((total, item) => total + Number(item.amount || 0), 0);
    return { income, expense, investment, balance: income - expense - investment };
  }, [transactions]);

  const fetchAccounts = async () => {
    const response = await authFetch("/api/joint-accounts");
    const data = await response.json().catch(() => []);
    if (!response.ok) throw new Error(data.error || "Não foi possível carregar as contas conjuntas.");
    setAccounts(data);
    setSelectedAccountId((current) => data.some((account) => account.id === current) ? current : data[0]?.id || "");
  };

  const fetchInvitations = async () => {
    const response = await authFetch("/api/joint-accounts/invitations");
    const data = await response.json().catch(() => []);
    if (!response.ok) throw new Error(data.error || "Não foi possível carregar os convites.");
    setInvitations(data);
  };

  const fetchDetails = async (accountId) => {
    if (!accountId) {
      setDetails(null);
      return;
    }
    setIsDetailsLoading(true);
    try {
      const response = await authFetch(`/api/joint-accounts/${accountId}`);
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Não foi possível carregar a conta conjunta.");
      setDetails(data);
    } finally {
      setIsDetailsLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    Promise.all([fetchAccounts(), fetchInvitations()])
      .catch((requestError) => {
        if (active) setError(requestError.message || "Não foi possível carregar a Conta Conjunta.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => { active = false; };
    // A carga inicial é intencionalmente executada uma vez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedAccountId) return;
    fetchDetails(selectedAccountId).catch((requestError) => setError(requestError.message || "Não foi possível carregar a conta conjunta."));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedAccountId]);

  useEffect(() => {
    const query = userQuery.trim();
    if (query.length < 2 || !selectedAccountId) {
      setUserResults([]);
      setIsSearchingUsers(false);
      return undefined;
    }

    const timeout = window.setTimeout(async () => {
      setIsSearchingUsers(true);
      try {
        const response = await authFetch(`/api/joint-accounts/search-users?q=${encodeURIComponent(query)}`);
        const data = await response.json().catch(() => []);
        if (response.ok) setUserResults(data);
      } finally {
        setIsSearchingUsers(false);
      }
    }, 320);

    return () => window.clearTimeout(timeout);
    // authFetch is provided by the authenticated shell and intentionally remains stable for this view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userQuery, selectedAccountId]);

  const refreshCurrentAccount = async () => {
    await Promise.all([fetchAccounts(), fetchInvitations(), fetchDetails(selectedAccountId)]);
  };

  const handleCreateAccount = async (event) => {
    event.preventDefault();
    if (!accountName.trim()) return;
    setIsSubmitting(true);
    try {
      const response = await authFetch("/api/joint-accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: accountName }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Não foi possível criar a conta conjunta.");
      setAccountName("");
      setIsCreateFormOpen(false);
      await fetchAccounts();
      setSelectedAccountId(data.id);
      notify({ title: "Conta conjunta criada", message: "O espaço compartilhado já está pronto para receber membros.", variant: "success" });
    } catch (requestError) {
      notify({ title: "Não foi possível criar", message: requestError.message, variant: "error" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInvite = async (event) => {
    event.preventDefault();
    if (!selectedUser || !selectedAccountId) return;
    setIsSubmitting(true);
    try {
      const response = await authFetch(`/api/joint-accounts/${selectedAccountId}/invitations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: selectedUser.id }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Não foi possível enviar o convite.");
      setSelectedUser(null);
      setUserQuery("");
      setUserResults([]);
      setIsInviteFormOpen(false);
      await fetchInvitations();
      notify({ title: "Convite enviado", message: "A pessoa convidada verá o convite ao entrar no AuraFinance.", variant: "success" });
    } catch (requestError) {
      notify({ title: "Não foi possível convidar", message: requestError.message, variant: "error" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInvitation = async (invitation, action) => {
    const response = await authFetch(`/api/joint-invitations/${invitation.id}/${action}`, { method: "POST" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Não foi possível atualizar o convite.");
    await Promise.all([fetchAccounts(), fetchInvitations()]);
    if (action === "accept") setSelectedAccountId(invitation.jointAccountId);
    notify({ title: action === "accept" ? "Convite aceito" : "Convite recusado", message: action === "accept" ? "A conta conjunta já está disponível no seu painel." : "O convite foi recusado.", variant: "success" });
    return data;
  };

  const handleRemoveMember = async (member) => {
    const approved = await confirm({
      title: "Remover membro?",
      message: `${member.name} perderá o acesso a esta conta conjunta, mas o histórico será preservado.`,
      confirmLabel: "Remover membro",
    });
    if (!approved) return;
    try {
      const response = await authFetch(`/api/joint-accounts/${selectedAccountId}/members/${member.userId}`, { method: "DELETE" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Não foi possível remover o membro.");
      await refreshCurrentAccount();
      notify({ title: "Membro removido", message: "O acesso foi encerrado com segurança.", variant: "success" });
    } catch (requestError) {
      notify({ title: "Não foi possível remover", message: requestError.message, variant: "error" });
    }
  };

  const handleAddTransaction = async (transaction) => {
    const response = await authFetch(`/api/joint-accounts/${selectedAccountId}/transactions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(transaction),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Não foi possível salvar a movimentação conjunta.");
    await fetchDetails(selectedAccountId);
    return data;
  };

  const handleUpdateTransaction = async (transactionId, transaction) => {
    const response = await authFetch(`/api/joint-accounts/${selectedAccountId}/transactions/${transactionId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(transaction),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Não foi possível atualizar a movimentação conjunta.");
    await fetchDetails(selectedAccountId);
    return data;
  };

  const handleDeleteTransaction = async (transaction) => {
    const approved = await confirm({
      title: "Excluir movimentação?",
      message: `A movimentação “${transaction.description}” será removida da conta conjunta e registrada na auditoria.`,
      confirmLabel: "Excluir movimentação",
    });
    if (!approved) return;
    try {
      const response = await authFetch(`/api/joint-accounts/${selectedAccountId}/transactions/${transaction.id}`, { method: "DELETE" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Não foi possível excluir a movimentação.");
      await fetchDetails(selectedAccountId);
      notify({ title: "Movimentação excluída", message: "A alteração foi registrada na atividade da conta.", variant: "success" });
    } catch (requestError) {
      notify({ title: "Não foi possível excluir", message: requestError.message, variant: "error" });
    }
  };

  if (isLoading) {
    return <section className={styles.page}><div className={styles.loadingState}>Carregando seus espaços compartilhados…</div></section>;
  }

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>ESPAÇO COMPARTILHADO</p>
          <h1>Conta conjunta</h1>
          <p className={styles.subtitle}>Organize finanças em conjunto com clareza, permissões e histórico de cada alteração.</p>
        </div>
        <div className={styles.headerActions}>
          <div className={styles.accountPicker}>
            <button type="button" className={styles.accountPickerButton} onClick={() => setIsAccountMenuOpen((open) => !open)} aria-expanded={isAccountMenuOpen}>
              <FaUsers aria-hidden="true" />
              <span>{selectedAccount?.name || "Selecionar conta"}</span>
              <FaChevronDown aria-hidden="true" />
            </button>
            {isAccountMenuOpen && (
              <div className={styles.accountMenu} role="listbox" aria-label="Contas conjuntas">
                {accounts.map((account) => (
                  <button key={account.id} type="button" className={account.id === selectedAccountId ? styles.accountMenuActive : ""} onClick={() => { setSelectedAccountId(account.id); setIsAccountMenuOpen(false); }}>
                    <strong>{account.name}</strong>
                    <span>{account.memberCount} membros · {account.role === "owner" ? "Owner" : "Member"}</span>
                  </button>
                ))}
                <button type="button" className={styles.accountMenuCreate} onClick={() => { setIsCreateFormOpen(true); setIsAccountMenuOpen(false); }}><FaPlus /> Criar nova conta conjunta</button>
              </div>
            )}
          </div>
          <button type="button" className={styles.primaryButton} onClick={() => setIsCreateFormOpen(true)}><FaPlus /> Criar conta</button>
        </div>
      </header>

      {pendingReceivedInvitations.length > 0 && (
        <section className={styles.invitationBanner} aria-labelledby="joint-invitations-title">
          <div className={styles.invitationIcon}><FaCircleInfo /></div>
          <div className={styles.invitationCopy}>
            <strong id="joint-invitations-title">Você recebeu {pendingReceivedInvitations.length === 1 ? "um convite" : "convites"} para contas conjuntas</strong>
            {pendingReceivedInvitations.map((invitation) => (
              <div key={invitation.id} className={styles.invitationRow}>
                <span>Entrar em <b>{invitation.jointAccountName}</b> · expira em {formatDate(invitation.expiresAt)}</span>
                <div className={styles.inlineActions}>
                  <button type="button" className={styles.acceptButton} onClick={() => handleInvitation(invitation, "accept")}><FaCheck /> Aceitar</button>
                  <button type="button" className={styles.ghostButton} onClick={() => handleInvitation(invitation, "reject")}><FaXmark /> Recusar</button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {error && <div className={styles.errorBanner} role="alert">{error}</div>}

      {isCreateFormOpen && (
        <form className={styles.createCard} onSubmit={handleCreateAccount}>
          <div><p className={styles.eyebrow}>NOVO ESPAÇO</p><h2>Crie uma conta conjunta</h2><p>Comece com um nome claro, como “Casa” ou “Família”.</p></div>
          <div className={styles.createFormRow}>
            <input value={accountName} onChange={(event) => setAccountName(event.target.value)} placeholder="Nome da conta conjunta" maxLength={120} autoFocus />
            <button type="submit" className={styles.primaryButton} disabled={isSubmitting}><FaCheck /> {isSubmitting ? "Criando…" : "Criar"}</button>
            <button type="button" className={styles.ghostButton} onClick={() => setIsCreateFormOpen(false)}>Cancelar</button>
          </div>
        </form>
      )}

      {!selectedAccount ? (
        <EmptyState title="Seu primeiro espaço compartilhado" message="Crie uma conta conjunta para organizar receitas, despesas e investimentos com outra pessoa." action={!isCreateFormOpen ? <button type="button" className={styles.primaryButton} onClick={() => setIsCreateFormOpen(true)}><FaPlus /> Criar conta conjunta</button> : null} />
      ) : (
        <>
          <section className={styles.accountHero}>
            <div><span className={styles.accountLabel}>CONTA ATIVA</span><h2>{selectedAccount.name}</h2><p>{members.length} {members.length === 1 ? "membro ativo" : "membros ativos"} · você é {selectedAccount.role === "owner" ? "owner" : "member"}</p></div>
            <div className={styles.accountSecurity}><FaShieldHalved /><span>Dados protegidos por RLS</span></div>
          </section>

          <nav className={styles.sectionTabs} aria-label="Seções da conta conjunta">
            {[{ id: "overview", label: "Visão geral" }, { id: "transactions", label: "Movimentações" }, { id: "members", label: "Membros" }, { id: "activity", label: "Atividade" }].map((tab) => <button key={tab.id} type="button" className={activeSection === tab.id ? styles.tabActive : styles.tab} onClick={() => setActiveSection(tab.id)}>{tab.label}</button>)}
          </nav>

          {isDetailsLoading ? <div className={styles.loadingState}>Atualizando conta conjunta…</div> : (
            <>
              {activeSection === "overview" && (
                <div className={styles.contentStack}>
                  <div className={styles.statsGrid}>
                    <StatCard label="Saldo conjunto" value={formatCurrency(summary.balance)} tone="positive" icon={<FaArrowTrendUp />} />
                    <StatCard label="Receitas" value={formatCurrency(summary.income)} tone="income" icon={<FaMoneyBillTransfer />} />
                    <StatCard label="Despesas" value={formatCurrency(summary.expense)} tone="expense" icon={<FaCalendarDays />} />
                    <StatCard label="Investimentos" value={formatCurrency(summary.investment)} tone="investment" icon={<FaShieldHalved />} />
                  </div>
                  <div className={styles.overviewGrid}>
                    <section className={styles.panelCard}><div className={styles.panelHeading}><div><p className={styles.eyebrow}>ÚLTIMAS MOVIMENTAÇÕES</p><h3>Atividade financeira</h3></div><button type="button" className={styles.textButton} onClick={() => setActiveSection("transactions")}>Ver todas</button></div>{transactions.slice(0, 5).length ? <TransactionList transactions={transactions.slice(0, 5)} onEdit={setEditingTransaction} onDelete={handleDeleteTransaction} /> : <EmptyState title="Nenhuma movimentação ainda" message="Adicione o primeiro lançamento compartilhado." />}</section>
                    <section className={styles.panelCard}><div className={styles.panelHeading}><div><p className={styles.eyebrow}>PESSOAS</p><h3>Membros ativos</h3></div><button type="button" className={styles.textButton} onClick={() => setActiveSection("members")}>Gerenciar</button></div><div className={styles.memberPreview}>{members.slice(0, 4).map((member) => <MemberRow key={member.id} member={member} />)}</div></section>
                  </div>
                </div>
              )}

              {activeSection === "transactions" && (
                <section className={styles.panelCard}><div className={styles.panelHeading}><div><p className={styles.eyebrow}>HISTÓRICO COMPARTILHADO</p><h3>Movimentações</h3></div><button type="button" className={styles.primaryButton} onClick={() => { setEditingTransaction(null); setIsTransactionModalOpen(true); }}><FaPlus /> Nova movimentação</button></div>{transactions.length ? <TransactionTable transactions={transactions} onEdit={setEditingTransaction} onDelete={handleDeleteTransaction} /> : <EmptyState title="Nenhuma movimentação" message="Crie receitas, despesas ou investimentos para começar." />}</section>
              )}

              {activeSection === "members" && (
                <div className={styles.contentStack}>
                  <section className={styles.panelCard}><div className={styles.panelHeading}><div><p className={styles.eyebrow}>COLABORAÇÃO</p><h3>Membros da conta</h3></div>{selectedAccount.role === "owner" && <button type="button" className={styles.primaryButton} onClick={() => setIsInviteFormOpen((open) => !open)}><FaUserPlus /> Convidar pessoa</button>}</div>{isInviteFormOpen && selectedAccount.role === "owner" && <form className={styles.inviteForm} onSubmit={handleInvite}><label>Pesquisar por nome ou e-mail<input value={userQuery} onChange={(event) => { setUserQuery(event.target.value); setSelectedUser(null); }} placeholder="Digite pelo menos 2 caracteres" autoFocus /></label>{isSearchingUsers && <span className={styles.searchHint}>Pesquisando…</span>}{userResults.length > 0 && <div className={styles.searchResults}>{userResults.map((user) => <button key={user.id} type="button" className={selectedUser?.id === user.id ? styles.searchResultActive : ""} onClick={() => setSelectedUser(user)}><span className={styles.avatar}>{user.name.slice(0, 2).toUpperCase()}</span><span><strong>{user.name}</strong><small>{user.email}</small></span></button>)}</div>}{selectedUser && <div className={styles.selectedUser}><span>Selecionado: <strong>{selectedUser.name}</strong> · {selectedUser.email}</span><button type="submit" className={styles.acceptButton} disabled={isSubmitting}><FaUserPlus /> Enviar convite</button></div>}</form>}{members.map((member) => <MemberRow key={member.id} member={member} canRemove={selectedAccount.role === "owner" && member.role !== "owner"} onRemove={handleRemoveMember} />)}</section><section className={styles.panelCard}><div className={styles.panelHeading}><div><p className={styles.eyebrow}>CONVITES</p><h3>Acompanhamento</h3></div></div>{pendingSentInvitations.length ? pendingSentInvitations.map((invitation) => <div key={invitation.id} className={styles.sentInvitation}><FaClock /><span>Convite pendente para {invitation.email}</span><small>Expira em {formatDate(invitation.expiresAt)}</small></div>) : <p className={styles.muted}>Nenhum convite pendente enviado.</p>}</section>
                </div>
              )}

              {activeSection === "activity" && <section className={styles.panelCard}><div className={styles.panelHeading}><div><p className={styles.eyebrow}>TRANSPARÊNCIA</p><h3>Atividade da conta</h3></div></div>{activity.length ? <div className={styles.activityList}>{activity.map((entry) => <article key={entry.id} className={styles.activityItem}><span className={styles.activityIcon}><FaCircleInfo /></span><div><strong>{entry.actor}</strong><p>{entry.action} · {entry.entity_type}</p><small>{new Date(entry.created_at).toLocaleString("pt-BR")}</small></div></article>)}</div> : <EmptyState title="Ainda não há alterações" message="As ações de membros e movimentações aparecerão aqui." />}</section>}
            </>
          )}
        </>
      )}

      <TransactionModal isOpen={isTransactionModalOpen || Boolean(editingTransaction)} onClose={() => { setIsTransactionModalOpen(false); setEditingTransaction(null); }} onAddTransaction={handleAddTransaction} onUpdateTransaction={handleUpdateTransaction} transaction={editingTransaction} allowScheduling={false} />
    </section>
  );
}

function MemberRow({ member, canRemove = false, onRemove }) {
  return <div className={styles.memberRow}><span className={styles.avatar}>{member.name.slice(0, 2).toUpperCase()}</span><span className={styles.memberIdentity}><strong>{member.name}</strong><small>{member.email}</small></span><span className={styles.roleBadge}>{member.role === "owner" ? "Owner" : "Member"}</span>{canRemove && <button type="button" className={styles.iconButtonDanger} onClick={() => onRemove(member)} aria-label={`Remover ${member.name}`} title={`Remover ${member.name}`}><FaTrash /></button>}</div>;
}

function TransactionList({ transactions, onEdit, onDelete }) {
  return <div className={styles.transactionList}>{transactions.map((transaction) => <div className={styles.transactionRow} key={transaction.id}><span className={`${styles.typeDot} ${styles[transaction.type]}`} /><span className={styles.transactionIdentity}><strong>{transaction.description}</strong><small>{transaction.category} · {formatDate(transaction.date)}</small></span><span className={styles.transactionAmount}>{transaction.type === "expense" ? "−" : "+"}{formatCurrency(transaction.amount)}</span><button type="button" className={styles.iconButton} onClick={() => onEdit(transaction)} aria-label={`Editar ${transaction.description}`}><FaCircleInfo /></button><button type="button" className={styles.iconButtonDanger} onClick={() => onDelete(transaction)} aria-label={`Excluir ${transaction.description}`}><FaTrash /></button></div>)}</div>;
}

function TransactionTable({ transactions, onEdit, onDelete }) {
  return <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Movimentação</th><th>Tipo</th><th>Data</th><th>Responsável</th><th>Valor</th><th>Ações</th></tr></thead><tbody>{transactions.map((transaction) => <tr key={transaction.id}><td><strong>{transaction.description}</strong><small>{transaction.category}</small></td><td><span className={`${styles.typeBadge} ${styles[transaction.type]}`}>{transaction.type === "income" ? "Receita" : transaction.type === "expense" ? "Despesa" : "Investimento"}</span></td><td>{formatDate(transaction.date)}</td><td>{transaction.responsible}</td><td className={styles.tableAmount}>{transaction.type === "expense" ? "−" : "+"}{formatCurrency(transaction.amount)}</td><td><div className={styles.inlineActions}><button type="button" className={styles.iconButton} onClick={() => onEdit(transaction)} aria-label={`Editar ${transaction.description}`}><FaCircleInfo /></button><button type="button" className={styles.iconButtonDanger} onClick={() => onDelete(transaction)} aria-label={`Excluir ${transaction.description}`}><FaTrash /></button></div></td></tr>)}</tbody></table></div>;
}

export default JointAccountPanel;
