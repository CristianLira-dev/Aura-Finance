import { Component, useEffect, useMemo, useRef, useState } from "react";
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
import { asArray, FRIENDLY_MEMBER_ERROR, normalizeJointDetails, safeDisplayName } from "./jointAccountUtils";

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

function ErrorState({ message = FRIENDLY_MEMBER_ERROR, onRetry }) {
  return (
    <div className={styles.errorState} role="alert">
      <FaCircleInfo aria-hidden="true" />
      <strong>{message}</strong>
      <p>Os dados continuam protegidos. Tente novamente para atualizar esta área.</p>
      <button type="button" className={styles.primaryButton} onClick={onRetry}>Tentar novamente</button>
    </div>
  );
}

function JointAccountPanelContent({ authFetch, initialSection = "overview", onSectionChange }) {
  const { confirm, notify } = useFeedback();
  const [accounts, setAccounts] = useState([]);
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [details, setDetails] = useState(null);
  const [invitations, setInvitations] = useState([]);
  const [activeSection, setActiveSectionState] = useState(initialSection);
  const [isLoading, setIsLoading] = useState(true);
  const [isDetailsLoading, setIsDetailsLoading] = useState(false);
  const [error, setError] = useState("");
  const [detailsError, setDetailsError] = useState("");
  const [invitationsError, setInvitationsError] = useState("");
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
  const detailsRequestRef = useRef(0);

  const changeSection = (nextSection) => {
    setActiveSectionState(nextSection);
    onSectionChange?.(nextSection);
  };

  const selectedAccount = accounts.find((account) => account.id === selectedAccountId) || null;
  const pendingReceivedInvitations = invitations.filter((invitation) => invitation.isRecipient && invitation.status === "pending");
  const pendingSentInvitations = invitations.filter((invitation) => invitation.isSender && invitation.status === "pending");
  const transactions = useMemo(() => asArray(details?.transactions), [details?.transactions]);
  const members = useMemo(() => asArray(details?.members), [details?.members]);
  const activity = useMemo(() => asArray(details?.activity), [details?.activity]);

  const summary = useMemo(() => {
    const income = transactions.filter((item) => item.type === "income").reduce((total, item) => total + Number(item.amount || 0), 0);
    const expense = transactions.filter((item) => item.type === "expense").reduce((total, item) => total + Number(item.amount || 0), 0);
    const investment = transactions.filter((item) => item.type === "investment").reduce((total, item) => total + Number(item.amount || 0), 0);
    return { income, expense, investment, balance: income - expense - investment };
  }, [transactions]);

  const fetchAccounts = async () => {
    const response = await authFetch("/api/joint-accounts");
    if (response.status === 304) return "";
    const data = await response.json().catch(() => []);
    if (!response.ok) throw new Error(data.error || "Não foi possível carregar as contas conjuntas.");
    const normalizedAccounts = asArray(data).filter((account) => account.id);
    const nextAccountId = normalizedAccounts.find((account) => account.id === selectedAccountId)?.id || normalizedAccounts[0]?.id || "";
    setAccounts(normalizedAccounts);
    setSelectedAccountId(nextAccountId);
    return nextAccountId;
  };

  const fetchInvitations = async () => {
    const response = await authFetch("/api/joint-accounts/invitations");
    if (response.status === 304) return;
    const data = await response.json().catch(() => []);
    if (!response.ok) throw new Error(data.error || "Não foi possível carregar os convites.");
    setInvitations(asArray(data));
  };

  const fetchDetails = async (accountId, section = initialSection) => {
    if (!accountId) {
      setDetails(null);
      setDetailsError("");
      return;
    }
    const requestId = detailsRequestRef.current + 1;
    detailsRequestRef.current = requestId;
    setIsDetailsLoading(true);
    setDetailsError("");
    try {
      const endpoint = section === "members" ? `/api/joint-accounts/${accountId}/members` : `/api/joint-accounts/${accountId}`;
      const response = await authFetch(endpoint);
      if (response.status === 304) {
        setDetailsError("");
        return;
      }
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        console.error("[joint-account] Resposta da API com erro:", response.status, data);
        throw new Error(data.error || FRIENDLY_MEMBER_ERROR);
      }
      const normalized = normalizeJointDetails(data);
      if (requestId !== detailsRequestRef.current) return;
      setDetailsError("");
      console.log("[joint-account] Dados carregados com sucesso:", { section, members: normalized.members.length, invitations: normalized.invitations.length });
      setDetails(normalized);
    } catch (requestError) {
      if (requestId !== detailsRequestRef.current) return;
      console.error("[joint-account] Falha ao carregar os dados da conta conjunta:", requestError.message, requestError);
      setDetailsError(FRIENDLY_MEMBER_ERROR);
      throw requestError;
    } finally {
      if (requestId === detailsRequestRef.current) setIsDetailsLoading(false);
    }
  };

  const loadInitialData = async () => {
    const hadSelectedAccount = Boolean(selectedAccountId);
    setIsLoading(true);
    setError("");
    setDetailsError("");
    setInvitationsError("");
    const results = await Promise.allSettled([fetchAccounts(), fetchInvitations()]);
    const accountsResult = results[0];
    const invitationsResult = results[1];
    if (accountsResult.status === "rejected") {
      console.error("[joint-account] Falha ao carregar as contas:", accountsResult.reason);
      setError("Não foi possível carregar a Conta Conjunta. Tente novamente.");
    }
    if (invitationsResult.status === "rejected") {
      console.error("[joint-account] Falha ao carregar convites:", invitationsResult.reason);
      setInvitations([]);
      setInvitationsError("Não foi possível carregar os convites. Tente novamente.");
    }
    // Na primeira carga, fetchAccounts altera selectedAccountId e o efeito abaixo
    // dispara uma única busca de detalhes. Em uma tentativa posterior, quando
    // o ID já existe, buscamos explicitamente para permitir o retry.
    if (hadSelectedAccount && accountsResult.status === "fulfilled" && accountsResult.value) {
      await fetchDetails(accountsResult.value, initialSection).catch((requestError) => {
        console.error("[joint-account] Falha ao carregar detalhes após selecionar a conta:", requestError);
      });
    }
    setIsLoading(false);
  };

  useEffect(() => {
    setActiveSectionState(initialSection);
  }, [initialSection]);

  useEffect(() => {
    let active = true;
    loadInitialData().catch((requestError) => {
      if (active) console.error("[joint-account] Falha inesperada no carregamento inicial:", requestError);
    });
    return () => { active = false; };
    // A carga inicial é intencionalmente executada uma vez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedAccountId) return;
    fetchDetails(selectedAccountId, initialSection).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedAccountId, initialSection]);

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
        if (!response.ok) throw new Error(data.error || "Não foi possível pesquisar usuários.");
        setUserResults(asArray(data));
      } catch (requestError) {
        console.error("[joint-account] Falha ao pesquisar usuários:", requestError);
        setUserResults([]);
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
      try {
        await fetchInvitations();
        setInvitationsError("");
      } catch (refreshError) {
        console.error("[joint-account] Convite enviado, mas a lista não pôde ser atualizada:", refreshError);
        setInvitationsError("Convite enviado, mas não foi possível atualizar a lista. Tente novamente.");
      }
      notify({ title: "Convite enviado", message: "A pessoa convidada verá o convite ao entrar no AuraFinance.", variant: "success" });
    } catch (requestError) {
      notify({ title: "Não foi possível convidar", message: requestError.message, variant: "error" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInvitation = async (invitation, action) => {
    try {
      const response = await authFetch(`/api/joint-invitations/${invitation.id}/${action}`, { method: "POST" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Não foi possível atualizar o convite.");
      await Promise.all([fetchAccounts(), fetchInvitations()]);
      if (action === "accept") setSelectedAccountId(invitation.jointAccountId);
      notify({ title: action === "accept" ? "Convite aceito" : "Convite recusado", message: action === "accept" ? "A conta conjunta já está disponível no seu painel." : "O convite foi recusado.", variant: "success" });
      return data;
    } catch (requestError) {
      console.error("[joint-account] Falha ao atualizar convite:", requestError);
      notify({ title: "Não foi possível atualizar o convite", message: "Tente novamente em instantes.", variant: "error" });
      return null;
    }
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

  if (error) {
    return (
      <section className={styles.page}>
        <header className={styles.header}>
          <div><p className={styles.eyebrow}>ESPAÇO COMPARTILHADO</p><h1>Conta conjunta</h1></div>
        </header>
        <ErrorState message="Não foi possível carregar a Conta Conjunta. Tente novamente." onRetry={loadInitialData} />
      </section>
    );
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
            {[{ id: "overview", label: "Visão geral" }, { id: "transactions", label: "Movimentações" }, { id: "members", label: "Membros" }, { id: "investments", label: "Investimentos" }, { id: "activity", label: "Atividade" }].map((tab) => <button key={tab.id} type="button" className={activeSection === tab.id ? styles.tabActive : styles.tab} onClick={() => changeSection(tab.id)}>{tab.label}</button>)}
          </nav>

          {detailsError && !details ? <ErrorState onRetry={() => fetchDetails(selectedAccountId).catch(() => undefined)} /> : isDetailsLoading && !details ? <div className={styles.loadingState}>Atualizando conta conjunta…</div> : (
            <>
              {detailsError && details && <div className={styles.inlineError} role="status"><p>Os dados atuais estão disponíveis, mas a atualização mais recente falhou.</p><button type="button" className={styles.ghostButton} onClick={() => fetchDetails(selectedAccountId).catch(() => undefined)}>Tentar atualizar</button></div>}
              {activeSection === "overview" && (
                <div className={styles.contentStack}>
                  <div className={styles.statsGrid}>
                    <StatCard label="Saldo conjunto" value={formatCurrency(summary.balance)} tone="positive" icon={<FaArrowTrendUp />} />
                    <StatCard label="Receitas" value={formatCurrency(summary.income)} tone="income" icon={<FaMoneyBillTransfer />} />
                    <StatCard label="Despesas" value={formatCurrency(summary.expense)} tone="expense" icon={<FaCalendarDays />} />
                    <StatCard label="Investimentos" value={formatCurrency(summary.investment)} tone="investment" icon={<FaShieldHalved />} />
                  </div>
                  <div className={styles.overviewGrid}>
                    <section className={styles.panelCard}><div className={styles.panelHeading}><div><p className={styles.eyebrow}>ÚLTIMAS MOVIMENTAÇÕES</p><h3>Atividade financeira</h3></div><button type="button" className={styles.textButton} onClick={() => changeSection("transactions")}>Ver todas</button></div>{transactions.slice(0, 5).length ? <TransactionList transactions={transactions.slice(0, 5)} onEdit={setEditingTransaction} onDelete={handleDeleteTransaction} /> : <EmptyState title="Nenhuma movimentação ainda" message="Adicione o primeiro lançamento compartilhado." />}</section>
                    <section className={styles.panelCard}><div className={styles.panelHeading}><div><p className={styles.eyebrow}>PESSOAS</p><h3>Membros ativos</h3></div><button type="button" className={styles.textButton} onClick={() => changeSection("members")}>Gerenciar</button></div><div className={styles.memberPreview}>{members.slice(0, 4).map((member) => <MemberRow key={member.id} member={member} />)}</div></section>
                  </div>
                </div>
              )}

              {activeSection === "transactions" && (
                <section className={styles.panelCard}><div className={styles.panelHeading}><div><p className={styles.eyebrow}>HISTÓRICO COMPARTILHADO</p><h3>Movimentações</h3></div><button type="button" className={styles.primaryButton} onClick={() => { setEditingTransaction(null); setIsTransactionModalOpen(true); }}><FaPlus /> Nova movimentação</button></div>{transactions.length ? <TransactionTable transactions={transactions} onEdit={setEditingTransaction} onDelete={handleDeleteTransaction} /> : <EmptyState title="Nenhuma movimentação" message="Crie receitas, despesas ou investimentos para começar." />}</section>
              )}

              {activeSection === "members" && (
                <div className={styles.contentStack}>
                  <section className={styles.panelCard}><div className={styles.panelHeading}><div><p className={styles.eyebrow}>COLABORAÇÃO</p><h3>Membros da conta</h3></div>{selectedAccount.role === "owner" && <button type="button" className={styles.primaryButton} onClick={() => setIsInviteFormOpen((open) => !open)}><FaUserPlus /> Convidar pessoa</button>}</div>{isInviteFormOpen && selectedAccount.role === "owner" && <form className={styles.inviteForm} onSubmit={handleInvite}><label>Pesquisar por nome ou e-mail<input value={userQuery} onChange={(event) => { setUserQuery(event.target.value); setSelectedUser(null); }} placeholder="Digite pelo menos 2 caracteres" autoFocus /></label>{isSearchingUsers && <span className={styles.searchHint}>Pesquisando…</span>}{userResults.length > 0 && <div className={styles.searchResults}>{userResults.map((user) => <button key={user.id} type="button" className={selectedUser?.id === user.id ? styles.searchResultActive : ""} onClick={() => setSelectedUser(user)}><span className={styles.avatar}>{safeDisplayName(user.name).slice(0, 2).toUpperCase()}</span><span><strong>{user.name}</strong><small>{user.email}</small></span></button>)}</div>}{selectedUser && <div className={styles.selectedUser}><span>Selecionado: <strong>{selectedUser.name}</strong> · {selectedUser.email}</span><button type="submit" className={styles.acceptButton} disabled={isSubmitting}><FaUserPlus /> Enviar convite</button></div>}</form>}{members.map((member) => <MemberRow key={member.id} member={member} canRemove={selectedAccount.role === "owner" && member.role !== "owner"} onRemove={handleRemoveMember} />)}</section><section className={styles.panelCard}><div className={styles.panelHeading}><div><p className={styles.eyebrow}>CONVITES</p><h3>Acompanhamento</h3></div></div>{invitationsError ? <div className={styles.inlineError} role="alert"><p>{invitationsError}</p><button type="button" className={styles.ghostButton} onClick={() => fetchInvitations().then(() => setInvitationsError("")).catch(() => undefined)}>Tentar novamente</button></div> : pendingSentInvitations.length ? pendingSentInvitations.map((invitation) => <div key={invitation.id} className={styles.sentInvitation}><FaClock /><span>Convite pendente para {invitation.email}</span><small>Expira em {formatDate(invitation.expiresAt)}</small></div>) : <p className={styles.muted}>Nenhum convite pendente enviado.</p>}</section>
                </div>
              )}

              {activeSection === "investments" && (
                <section className={styles.panelCard}>
                  <div className={styles.panelHeading}><div><p className={styles.eyebrow}>CARTEIRA COMPARTILHADA</p><h3>Investimentos da conta</h3></div><button type="button" className={styles.primaryButton} onClick={() => { setEditingTransaction(null); setIsTransactionModalOpen(true); }}><FaPlus /> Novo investimento</button></div>
                  {transactions.filter((transaction) => transaction.type === "investment").length ? <TransactionTable transactions={transactions.filter((transaction) => transaction.type === "investment")} onEdit={setEditingTransaction} onDelete={handleDeleteTransaction} /> : <EmptyState title="Nenhum investimento compartilhado" message="Adicione o primeiro investimento para acompanhar a carteira conjunta." />}
                </section>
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

function MemberRow({ member = {}, canRemove = false, onRemove }) {
  const name = safeDisplayName(member.name);
  return <div className={styles.memberRow}><span className={styles.avatar}>{name.slice(0, 2).toUpperCase()}</span><span className={styles.memberIdentity}><strong>{name}</strong><small>{member.email || "E-mail protegido"}</small></span><span className={styles.roleBadge}>{member.role === "owner" ? "Owner" : "Member"}</span>{canRemove && <button type="button" className={styles.iconButtonDanger} onClick={() => onRemove?.(member)} aria-label={`Remover ${name}`} title={`Remover ${name}`}><FaTrash /></button>}</div>;
}

function TransactionList({ transactions, onEdit, onDelete }) {
  return <div className={styles.transactionList}>{transactions.map((transaction) => <div className={styles.transactionRow} key={transaction.id}><span className={`${styles.typeDot} ${styles[transaction.type]}`} /><span className={styles.transactionIdentity}><strong>{transaction.description}</strong><small>{transaction.category} · {formatDate(transaction.date)}</small></span><span className={styles.transactionAmount}>{transaction.type === "expense" ? "−" : "+"}{formatCurrency(transaction.amount)}</span><button type="button" className={styles.iconButton} onClick={() => onEdit(transaction)} aria-label={`Editar ${transaction.description}`}><FaCircleInfo /></button><button type="button" className={styles.iconButtonDanger} onClick={() => onDelete(transaction)} aria-label={`Excluir ${transaction.description}`}><FaTrash /></button></div>)}</div>;
}

function TransactionTable({ transactions, onEdit, onDelete }) {
  return <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Movimentação</th><th>Tipo</th><th>Data</th><th>Responsável</th><th>Valor</th><th>Ações</th></tr></thead><tbody>{transactions.map((transaction) => <tr key={transaction.id}><td><strong>{transaction.description}</strong><small>{transaction.category}</small></td><td><span className={`${styles.typeBadge} ${styles[transaction.type]}`}>{transaction.type === "income" ? "Receita" : transaction.type === "expense" ? "Despesa" : "Investimento"}</span></td><td>{formatDate(transaction.date)}</td><td>{transaction.responsible}</td><td className={styles.tableAmount}>{transaction.type === "expense" ? "−" : "+"}{formatCurrency(transaction.amount)}</td><td><div className={styles.inlineActions}><button type="button" className={styles.iconButton} onClick={() => onEdit(transaction)} aria-label={`Editar ${transaction.description}`}><FaCircleInfo /></button><button type="button" className={styles.iconButtonDanger} onClick={() => onDelete(transaction)} aria-label={`Excluir ${transaction.description}`}><FaTrash /></button></div></td></tr>)}</tbody></table></div>;
}

class JointAccountErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error("[joint-account] Erro inesperado na interface:", error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <section className={styles.page}>
          <header className={styles.header}>
            <div><p className={styles.eyebrow}>ESPAÇO COMPARTILHADO</p><h1>Conta conjunta</h1></div>
          </header>
          <ErrorState onRetry={this.handleRetry} />
        </section>
      );
    }
    return this.props.children;
  }
}

export default function JointAccountPanel(props) {
  return <JointAccountErrorBoundary><JointAccountPanelContent {...props} /></JointAccountErrorBoundary>;
}
