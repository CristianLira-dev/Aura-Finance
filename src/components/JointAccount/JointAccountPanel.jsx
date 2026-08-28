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
import { createIdempotencyKey } from "../../lib/idempotency";
import { translateErrorMessage } from "../../lib/errorMessages";

const formatCurrency = (value) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(value || 0));
const formatDate = (value) => {
  if (!value) return "—";
  const stringValue = String(value).trim();
  const date = /^\d{4}-\d{2}-\d{2}$/.test(stringValue)
    ? new Date(`${stringValue}T00:00:00`)
    : new Date(stringValue);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("pt-BR").format(date);
};

const debugJointAccount = (event, details = {}) => {
  console.log(`[joint-account] ${event}`, {
    at: new Date().toISOString(),
    ...details,
  });
};

function StatCard({ label, value, tone = "neutral", icon }) {
  return <article className={`${styles.statCard} ${styles[tone] || ""}`}><span className={styles.statIcon}>{icon}</span><span className={styles.statLabel}>{label}</span><strong>{value}</strong></article>;
}
function EmptyState({ title, message, action }) { return <div className={styles.emptyState}><FaUsers aria-hidden="true" /><strong>{title}</strong><p>{message}</p>{action}</div>; }
function ErrorState({ message = FRIENDLY_MEMBER_ERROR, onRetry }) { return <div className={styles.errorState} role="alert"><FaCircleInfo aria-hidden="true" /><strong>{message}</strong><p>Os dados continuam protegidos. Tente novamente para atualizar esta área.</p><button type="button" className={styles.primaryButton} onClick={onRetry}>Tentar novamente</button></div>; }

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
  const initialDetailsLoadedRef = useRef(false);

  const changeSection = (nextSection) => {
    debugJointAccount("section:change", { from: activeSection, to: nextSection, selectedAccountId: selectedAccountId || null });
    setActiveSectionState(nextSection);
    onSectionChange?.(nextSection);
    const hasFullDetails = Boolean(details && Array.isArray(details.transactions) && Array.isArray(details.activity));
    if (nextSection !== "members" && selectedAccountId && !hasFullDetails) {
      debugJointAccount("section:load-full-details", { nextSection, selectedAccountId });
      fetchDetails(selectedAccountId, nextSection, true).catch((requestError) => {
        debugJointAccount("section:full-details-error", { nextSection, selectedAccountId, message: requestError?.message, stack: requestError?.stack });
      });
    }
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
    const path = "/api/joint-accounts";
    debugJointAccount("accounts:start", { path, selectedAccountId: selectedAccountId || null });
    try {
      const response = await authFetch(path);
      debugJointAccount("accounts:response", { status: response.status, ok: response.ok });
      if (response.status === 304) {
        debugJointAccount("accounts:not-modified");
        return selectedAccountId;
      }
      const data = await response.json().catch((parseError) => {
        debugJointAccount("accounts:json-error", { message: parseError?.message });
        return [];
      });
      if (!response.ok) throw new Error(translateErrorMessage(data.error, "Não foi possível carregar as contas conjuntas."));
      const normalizedAccounts = asArray(data).filter((account) => account.id);
      const nextAccountId = normalizedAccounts.find((account) => account.id === selectedAccountId)?.id || normalizedAccounts[0]?.id || "";
      debugJointAccount("accounts:success", { count: normalizedAccounts.length, nextAccountId: nextAccountId || null });
      // O efeito de selectedAccountId pode executar antes de loadInitialData
      // continuar após o await. Marque a carga explícita antes do setState para
      // evitar uma segunda busca concorrente dos detalhes.
      initialDetailsLoadedRef.current = Boolean(nextAccountId);
      setAccounts(normalizedAccounts);
      setSelectedAccountId(nextAccountId);
      return nextAccountId;
    } catch (requestError) {
      debugJointAccount("accounts:error", { message: requestError?.message, stack: requestError?.stack });
      throw requestError;
    }
  };
  const fetchInvitations = async () => {
    const path = "/api/joint-accounts/invitations";
    debugJointAccount("invitations:start", { path });
    try {
      const response = await authFetch(path);
      debugJointAccount("invitations:response", { status: response.status, ok: response.ok });
      if (response.status === 304) {
        debugJointAccount("invitations:not-modified");
        return;
      }
      const data = await response.json().catch((parseError) => {
        debugJointAccount("invitations:json-error", { message: parseError?.message });
        return [];
      });
      if (!response.ok) throw new Error(translateErrorMessage(data.error, "Não foi possível carregar os convites."));
      const normalizedInvitations = asArray(data);
      debugJointAccount("invitations:success", { count: normalizedInvitations.length });
      setInvitations(normalizedInvitations);
    } catch (requestError) {
      debugJointAccount("invitations:error", { message: requestError?.message, stack: requestError?.stack });
      throw requestError;
    }
  };
  const fetchDetails = async (accountId, section = initialSection, forceRefresh = false) => {
    if (!accountId) {
      debugJointAccount("details:skipped-no-account", { section });
      setDetails(null);
      setDetailsError("");
      return;
    }
    const requestId = detailsRequestRef.current + 1;
    detailsRequestRef.current = requestId;
    const endpoint = section === "members" ? `/api/joint-accounts/${accountId}/members` : `/api/joint-accounts/${accountId}`;
    debugJointAccount("details:start", { requestId, accountId, section, endpoint });
    setIsDetailsLoading(true);
    setDetailsError("");
    try {
      const response = await authFetch(endpoint, { forceRefresh });
      debugJointAccount("details:response", { requestId, accountId, section, status: response.status, ok: response.ok });
      if (response.status === 304) {
        debugJointAccount("details:not-modified", { requestId, accountId, section });
        setDetailsError("");
        return;
      }
      const data = await response.json().catch((parseError) => {
        debugJointAccount("details:json-error", { requestId, accountId, section, message: parseError?.message });
        return {};
      });
      if (!response.ok) {
        console.error("[joint-account] Resposta da API com erro:", response.status, data);
        throw new Error(translateErrorMessage(data.error, FRIENDLY_MEMBER_ERROR));
      }
      debugJointAccount("details:payload", { requestId, accountId, section, hasAccount: Boolean(data?.account), rawMembers: Array.isArray(data?.members) ? data.members.length : null, rawInvitations: Array.isArray(data?.invitations) ? data.invitations.length : null });
      const normalized = normalizeJointDetails(data);
      if (requestId !== detailsRequestRef.current) {
        debugJointAccount("details:stale", { requestId, currentRequestId: detailsRequestRef.current, accountId, section });
        return;
      }
      setDetailsError("");
      debugJointAccount("details:success", { requestId, accountId, section, members: normalized.members.length, invitations: normalized.invitations.length });
      setDetails(normalized);
    } catch (requestError) {
      if (requestId !== detailsRequestRef.current) {
        debugJointAccount("details:error-stale", { requestId, currentRequestId: detailsRequestRef.current, accountId, section, message: requestError?.message });
        return;
      }
      console.error("[joint-account] Falha ao carregar os dados da conta conjunta:", requestError?.message, requestError);
      debugJointAccount("details:error", { requestId, accountId, section, message: requestError?.message, stack: requestError?.stack });
      setDetailsError(FRIENDLY_MEMBER_ERROR);
      throw requestError;
    } finally {
      if (requestId === detailsRequestRef.current) {
        debugJointAccount("details:finally", { requestId, accountId, section });
        setIsDetailsLoading(false);
      }
    }
  };

  const loadInitialData = async () => {
    debugJointAccount("initial:start", { initialSection, selectedAccountId: selectedAccountId || null });
    setIsLoading(true); setError(""); setDetailsError(""); setInvitationsError("");
    const results = await Promise.allSettled([fetchAccounts(), fetchInvitations()]);
    const accountsResult = results[0];
    const invitationsResult = results[1];
    debugJointAccount("initial:promises-settled", {
      accounts: accountsResult.status,
      invitations: invitationsResult.status,
      accountId: accountsResult.status === "fulfilled" ? accountsResult.value || null : null,
    });
    if (accountsResult.status === "rejected") {
      console.error("[joint-account] Falha ao carregar as contas:", accountsResult.reason);
      debugJointAccount("initial:accounts-error", { message: accountsResult.reason?.message, stack: accountsResult.reason?.stack });
      setError("Não foi possível carregar a Conta Conjunta. Tente novamente.");
    }
    if (invitationsResult.status === "rejected") {
      console.error("[joint-account] Falha ao carregar convites:", invitationsResult.reason);
      debugJointAccount("initial:invitations-error", { message: invitationsResult.reason?.message, stack: invitationsResult.reason?.stack });
      setInvitations([]);
      setInvitationsError("Não foi possível carregar os convites. Tente novamente.");
    }
    if (accountsResult.status === "fulfilled" && accountsResult.value) {
      initialDetailsLoadedRef.current = true;
      debugJointAccount("initial:details-start", { accountId: accountsResult.value, section: initialSection });
      await fetchDetails(accountsResult.value, initialSection).catch((requestError) => {
        debugJointAccount("initial:details-error", { accountId: accountsResult.value, section: initialSection, message: requestError?.message, stack: requestError?.stack });
      });
    } else if (accountsResult.status === "fulfilled") {
      debugJointAccount("initial:no-account");
      setDetails(null);
      setDetailsError("");
    }
    setIsLoading(false);
    debugJointAccount("initial:complete", { accountsStatus: accountsResult.status, invitationsStatus: invitationsResult.status });
  };
  useEffect(() => {
    debugJointAccount("section:prop", { initialSection });
    setActiveSectionState(initialSection);
  }, [initialSection]);
  useEffect(() => {
    let active = true;
    debugJointAccount("effect:initial-load", { initialSection });
    loadInitialData().catch((requestError) => {
      if (active) {
        console.error("[joint-account] Falha inesperada no carregamento inicial:", requestError);
        debugJointAccount("initial:unhandled-error", { message: requestError?.message, stack: requestError?.stack });
      }
    });
    return () => { active = false; };
    // A carga inicial é intencionalmente executada uma vez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    debugJointAccount("effect:selected-account", { selectedAccountId: selectedAccountId || null, initialSection, skip: initialDetailsLoadedRef.current });
    if (!selectedAccountId) return;
    if (initialDetailsLoadedRef.current) {
      initialDetailsLoadedRef.current = false;
      debugJointAccount("effect:selected-account-skip-initial-duplicate", { selectedAccountId, initialSection });
      return;
    }
    fetchDetails(selectedAccountId, initialSection).catch((requestError) => {
      debugJointAccount("effect:details-error", { selectedAccountId, initialSection, message: requestError?.message, stack: requestError?.stack });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedAccountId, initialSection]);

  useEffect(() => {
    const query = userQuery.trim();
    if (query.length < 2 || !selectedAccountId) { setUserResults([]); setIsSearchingUsers(false); return undefined; }
    const timeout = window.setTimeout(async () => {
      setIsSearchingUsers(true);
      try {
        const response = await authFetch(`/api/joint-accounts/search-users?q=${encodeURIComponent(query)}`);
        const data = await response.json().catch(() => []);
        if (!response.ok) throw new Error(translateErrorMessage(data.error, "Não foi possível pesquisar usuários."));
        setUserResults(asArray(data));
      } catch (requestError) { console.error("[joint-account] Falha ao pesquisar usuários:", requestError); setUserResults([]); }
      finally { setIsSearchingUsers(false); }
    }, 320);
    return () => window.clearTimeout(timeout);
    // authFetch is provided by the authenticated shell and intentionally remains stable for this view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userQuery, selectedAccountId]);

  const refreshCurrentAccount = async () => { await Promise.all([fetchAccounts(), fetchInvitations(), fetchDetails(selectedAccountId, activeSection, true)]); };
  const handleCreateAccount = async (event) => {
    event.preventDefault(); if (!accountName.trim()) return; setIsSubmitting(true);
    try { const response = await authFetch("/api/joint-accounts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: accountName }) }); const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(translateErrorMessage(data.error, "Não foi possível criar a conta conjunta.")); setAccountName(""); setIsCreateFormOpen(false); await fetchAccounts(); setSelectedAccountId(data.id); notify({ title: "Conta conjunta criada", message: "O espaço compartilhado já está pronto para receber membros.", variant: "success" }); }
    catch (requestError) { notify({ title: "Não foi possível criar", message: requestError.message, variant: "error" }); }
    finally { setIsSubmitting(false); }
  };
  const handleInvite = async (event) => {
    event.preventDefault(); if (!selectedUser || !selectedAccountId) return; setIsSubmitting(true);
    try { const response = await authFetch(`/api/joint-accounts/${selectedAccountId}/invitations`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: selectedUser.id }) }); const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(translateErrorMessage(data.error, "Não foi possível enviar o convite.")); setSelectedUser(null); setUserQuery(""); setUserResults([]); setIsInviteFormOpen(false); try { await fetchInvitations(); setInvitationsError(""); } catch (refreshError) { console.error("[joint-account] Convite enviado, mas a lista não pôde ser atualizada:", refreshError); setInvitationsError("Convite enviado, mas não foi possível atualizar a lista. Tente novamente."); } notify({ title: "Convite enviado", message: "A pessoa convidada verá o convite ao entrar no AuraFinance.", variant: "success" }); }
    catch (requestError) { notify({ title: "Não foi possível convidar", message: requestError.message, variant: "error" }); }
    finally { setIsSubmitting(false); }
  };
  const handleInvitation = async (invitation, action) => {
    try { const response = await authFetch(`/api/joint-invitations/${invitation.id}/${action}`, { method: "POST" }); const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(translateErrorMessage(data.error, "Não foi possível atualizar o convite.")); await Promise.all([fetchAccounts(), fetchInvitations()]); if (action === "accept") setSelectedAccountId(invitation.jointAccountId); notify({ title: action === "accept" ? "Convite aceito" : "Convite recusado", message: action === "accept" ? "A conta conjunta já está disponível no seu painel." : "O convite foi recusado.", variant: "success" }); return data; }
    catch (requestError) { console.error("[joint-account] Falha ao atualizar convite:", requestError); notify({ title: "Não foi possível atualizar o convite", message: "Tente novamente em instantes.", variant: "error" }); return null; }
  };
  const handleRemoveMember = async (member) => {
    const approved = await confirm({ title: "Remover membro?", message: `${member.name} perderá o acesso a esta conta conjunta, mas o histórico será preservado.`, confirmLabel: "Remover membro" });
    if (!approved) return;
    try { const response = await authFetch(`/api/joint-accounts/${selectedAccountId}/members/${member.userId}`, { method: "DELETE" }); const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(translateErrorMessage(data.error, "Não foi possível remover o membro.")); await refreshCurrentAccount(); notify({ title: "Membro removido", message: "O acesso foi encerrado com segurança.", variant: "success" }); }
    catch (requestError) { notify({ title: "Não foi possível remover", message: requestError.message, variant: "error" }); }
  };
  const handleAddTransaction = async (transaction, { idempotencyKey } = {}) => {
    const response = await authFetch(`/api/joint-accounts/${selectedAccountId}/transactions`, { method: "POST", headers: { "Content-Type": "application/json", "Idempotency-Key": idempotencyKey || createIdempotencyKey("joint-transaction") }, body: JSON.stringify(transaction) }); const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(translateErrorMessage(data.error, "Não foi possível salvar a movimentação conjunta.")); await fetchDetails(selectedAccountId, activeSection, true); return data;
  };
  const handleUpdateTransaction = async (transactionId, transaction, { idempotencyKey } = {}) => {
    const response = await authFetch(`/api/joint-accounts/${selectedAccountId}/transactions/${transactionId}`, { method: "PATCH", headers: { "Content-Type": "application/json", ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}) }, body: JSON.stringify(transaction) }); const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(translateErrorMessage(data.error, "Não foi possível atualizar a movimentação conjunta.")); await fetchDetails(selectedAccountId, activeSection, true); return data;
  };
  const handleDeleteTransaction = async (transaction) => {
    const approved = await confirm({ title: "Excluir movimentação?", message: `A movimentação “${transaction.description}” será removida da conta conjunta e registrada na auditoria.`, confirmLabel: "Excluir movimentação" });
    if (!approved) return;
    try { const response = await authFetch(`/api/joint-accounts/${selectedAccountId}/transactions/${transaction.id}`, { method: "DELETE" }); const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(translateErrorMessage(data.error, "Não foi possível excluir a movimentação.")); await fetchDetails(selectedAccountId, activeSection, true); notify({ title: "Movimentação excluída", message: "A alteração foi registrada na atividade da conta.", variant: "success" }); }
    catch (requestError) { notify({ title: "Não foi possível excluir", message: requestError.message, variant: "error" }); }
  };

  if (isLoading) return <section className={styles.page}><div className={styles.loadingState}>Carregando seus espaços compartilhados…</div></section>;
  if (error) return <section className={styles.page}><header className={styles.header}><div><p className={styles.eyebrow}>ESPAÇO COMPARTILHADO</p><h1>Conta conjunta</h1></div></header><ErrorState message="Não foi possível carregar a Conta Conjunta. Tente novamente." onRetry={loadInitialData} /></section>;

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <div><p className={styles.eyebrow}>ESPAÇO COMPARTILHADO</p><h1>Conta conjunta</h1><p className={styles.subtitle}>Organize finanças em conjunto com clareza, permissões e histórico de cada alteração.</p></div>
        <div className={styles.headerActions}>
          <div className={styles.accountPicker}>
            <button type="button" className={styles.accountPickerButton} onClick={() => setIsAccountMenuOpen((open) => !open)} aria-expanded={isAccountMenuOpen}><FaUsers aria-hidden="true" /><span>{selectedAccount?.name || "Selecionar conta"}</span><FaChevronDown aria-hidden="true" /></button>
            {isAccountMenuOpen && <div className={styles.accountMenu} role="listbox" aria-label="Contas conjuntas">{accounts.map((account) => <button key={account.id} type="button" className={account.id === selectedAccountId ? styles.accountMenuActive : ""} onClick={() => { setSelectedAccountId(account.id); setIsAccountMenuOpen(false); }}><strong>{account.name}</strong><span>{account.memberCount} membros · {account.role === "owner" ? "Owner" : "Member"}</span></button>)}<button type="button" className={styles.accountMenuCreate} onClick={() => { setIsCreateFormOpen(true); setIsAccountMenuOpen(false); }}><FaPlus /> Criar nova conta conjunta</button></div>}
          </div>
          <button type="button" className={styles.primaryButton} onClick={() => setIsCreateFormOpen(true)}><FaPlus /> Criar conta</button>
        </div>
      </header>

      {pendingReceivedInvitations.length > 0 && <section className={styles.invitationBanner} aria-labelledby="joint-invitations-title"><div className={styles.invitationIcon}><FaCircleInfo /></div><div className={styles.invitationCopy}><strong id="joint-invitations-title">Você recebeu {pendingReceivedInvitations.length === 1 ? "um convite" : "convites"} para contas conjuntas</strong>{pendingReceivedInvitations.map((invitation) => <div key={invitation.id} className={styles.invitationRow}><span>Entrar em <b>{invitation.jointAccountName}</b> · expira em {formatDate(invitation.expiresAt)}</span><div className={styles.inlineActions}><button type="button" className={styles.acceptButton} onClick={() => handleInvitation(invitation, "accept")}><FaCheck /> Aceitar</button><button type="button" className={styles.ghostButton} onClick={() => handleInvitation(invitation, "reject")}><FaXmark /> Recusar</button></div></div>)}</div></section>}

      {isCreateFormOpen && <form className={styles.createCard} onSubmit={handleCreateAccount}><div><p className={styles.eyebrow}>NOVO ESPAÇO</p><h2>Crie uma conta conjunta</h2><p>Comece com um nome claro, como “Casa” ou “Família”.</p></div><div className={styles.createFormRow}><input value={accountName} onChange={(event) => setAccountName(event.target.value)} placeholder="Nome da conta conjunta" maxLength={120} autoFocus /><button type="submit" className={styles.primaryButton} disabled={isSubmitting}><FaCheck /> {isSubmitting ? "Criando…" : "Criar"}</button><button type="button" className={styles.ghostButton} onClick={() => setIsCreateFormOpen(false)}>Cancelar</button></div></form>}

      {!selectedAccount ? <EmptyState title="Seu primeiro espaço compartilhado" message="Crie uma conta conjunta para organizar receitas, despesas e investimentos com outra pessoa." action={!isCreateFormOpen ? <button type="button" className={styles.primaryButton} onClick={() => setIsCreateFormOpen(true)}><FaPlus /> Criar conta conjunta</button> : null} /> : (
        <>
          <section className={styles.accountHero}><div><span className={styles.accountLabel}>CONTA ATIVA</span><h2>{selectedAccount.name}</h2><p>{members.length} {members.length === 1 ? "membro ativo" : "membros ativos"} · você é {selectedAccount.role === "owner" ? "owner" : "member"}</p></div><div className={styles.accountSecurity}><FaShieldHalved /><span>Dados protegidos por RLS</span></div></section>
          <nav className={styles.sectionTabs} aria-label="Seções da conta conjunta">{[{ id: "overview", label: "Visão geral" }, { id: "transactions", label: "Movimentações" }, { id: "members", label: "Membros" }, { id: "investments", label: "Investimentos" }, { id: "activity", label: "Atividade" }].map((tab) => <button key={tab.id} type="button" className={activeSection === tab.id ? styles.tabActive : styles.tab} onClick={() => changeSection(tab.id)}>{tab.label}</button>)}</nav>
          {detailsError && !details ? <ErrorState onRetry={() => fetchDetails(selectedAccountId, initialSection, true).catch(() => undefined)} /> : isDetailsLoading && !details ? <div className={styles.loadingState}>Atualizando conta conjunta…</div> : (
            <>
              {detailsError && details && <div className={styles.inlineError} role="status"><p>Os dados atuais estão disponíveis, mas a atualização mais recente falhou.</p><button type="button" className={styles.ghostButton} onClick={() => fetchDetails(selectedAccountId, initialSection, true).catch(() => undefined)}>Tentar atualizar</button></div>}
              {activeSection === "overview" && <div className={styles.contentStack}><div className={styles.statsGrid}><StatCard label="Saldo conjunto" value={formatCurrency(summary.balance)} tone="positive" icon={<FaArrowTrendUp />} /><StatCard label="Receitas" value={formatCurrency(summary.income)} tone="income" icon={<FaMoneyBillTransfer />} /><StatCard label="Despesas" value={formatCurrency(summary.expense)} tone="expense" icon={<FaCalendarDays />} /><StatCard label="Investimentos" value={formatCurrency(summary.investment)} tone="investment" icon={<FaShieldHalved />} /></div><div className={styles.overviewGrid}><section className={styles.panelCard}><div className={styles.panelHeading}><div><p className={styles.eyebrow}>ÚLTIMAS MOVIMENTAÇÕES</p><h3>Atividade financeira</h3></div><button type="button" className={styles.textButton} onClick={() => changeSection("transactions")}>Ver todas</button></div>{transactions.slice(0, 5).length ? <TransactionList transactions={transactions.slice(0, 5)} onEdit={setEditingTransaction} onDelete={handleDeleteTransaction} /> : <EmptyState title="Nenhuma movimentação ainda" message="Adicione o primeiro lançamento compartilhado." />}</section><section className={styles.panelCard}><div className={styles.panelHeading}><div><p className={styles.eyebrow}>PESSOAS</p><h3>Membros ativos</h3></div><button type="button" className={styles.textButton} onClick={() => changeSection("members")}>Gerenciar</button></div><div className={styles.memberPreview}>{members.slice(0, 4).map((member) => <MemberRow key={member.id} member={member} />)}</div></section></div></div>}
              {activeSection === "transactions" && <section className={styles.panelCard}><div className={styles.panelHeading}><div><p className={styles.eyebrow}>HISTÓRICO COMPARTILHADO</p><h3>Movimentações</h3></div><button type="button" className={styles.primaryButton} onClick={() => { setEditingTransaction(null); setIsTransactionModalOpen(true); }}><FaPlus /> Nova movimentação</button></div>{transactions.length ? <TransactionTable transactions={transactions} onEdit={setEditingTransaction} onDelete={handleDeleteTransaction} /> : <EmptyState title="Nenhuma movimentação" message="Crie receitas, despesas ou investimentos para começar." />}</section>}
              {activeSection === "members" && <div className={styles.contentStack}><section className={styles.panelCard}><div className={styles.panelHeading}><div><p className={styles.eyebrow}>COLABORAÇÃO</p><h3>Membros da conta</h3></div>{selectedAccount.role === "owner" && <button type="button" className={styles.primaryButton} onClick={() => setIsInviteFormOpen((open) => !open)}><FaUserPlus /> Convidar pessoa</button>}</div>{isInviteFormOpen && selectedAccount.role === "owner" && <form className={styles.inviteForm} onSubmit={handleInvite}><label>Pesquisar por nome ou e-mail<input value={userQuery} onChange={(event) => { setUserQuery(event.target.value); setSelectedUser(null); }} placeholder="Digite pelo menos 2 caracteres" autoFocus /></label>{isSearchingUsers && <span className={styles.searchHint}>Pesquisando…</span>}{userResults.length > 0 && <div className={styles.searchResults}>{userResults.map((user) => <button key={user.id} type="button" className={selectedUser?.id === user.id ? styles.searchResultActive : ""} onClick={() => setSelectedUser(user)}><span className={styles.avatar}>{safeDisplayName(user.name).slice(0, 2).toUpperCase()}</span><span><strong>{user.name}</strong><small>{user.email}</small></span></button>)}</div>}{selectedUser && <div className={styles.selectedUser}><span>Selecionado: <strong>{selectedUser.name}</strong> · {selectedUser.email}</span><button type="submit" className={styles.acceptButton} disabled={isSubmitting}><FaUserPlus /> Enviar convite</button></div>}</form>}{members.map((member) => <MemberRow key={member.id} member={member} canRemove={selectedAccount.role === "owner" && member.role !== "owner"} onRemove={handleRemoveMember} />)}</section><section className={styles.panelCard}><div className={styles.panelHeading}><div><p className={styles.eyebrow}>CONVITES</p><h3>Acompanhamento</h3></div></div>{invitationsError ? <div className={styles.inlineError} role="alert"><p>{invitationsError}</p><button type="button" className={styles.ghostButton} onClick={() => fetchInvitations().then(() => setInvitationsError("")).catch(() => undefined)}>Tentar novamente</button></div> : pendingSentInvitations.length ? pendingSentInvitations.map((invitation) => <div key={invitation.id} className={styles.sentInvitation}><FaClock /><span>Convite pendente para {invitation.email}</span><small>Expira em {formatDate(invitation.expiresAt)}</small></div>) : <p className={styles.muted}>Nenhum convite pendente enviado.</p>}</section></div>}
              {activeSection === "investments" && <section className={styles.panelCard}><div className={styles.panelHeading}><div><p className={styles.eyebrow}>CARTEIRA COMPARTILHADA</p><h3>Investimentos da conta</h3></div><button type="button" className={styles.primaryButton} onClick={() => { setEditingTransaction(null); setIsTransactionModalOpen(true); }}><FaPlus /> Novo investimento</button></div>{transactions.filter((transaction) => transaction.type === "investment").length ? <TransactionTable transactions={transactions.filter((transaction) => transaction.type === "investment")} onEdit={setEditingTransaction} onDelete={handleDeleteTransaction} /> : <EmptyState title="Nenhum investimento compartilhado" message="Adicione o primeiro investimento para acompanhar a carteira conjunta." />}</section>}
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
  return <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Movimentação</th><th>Tipo</th><th>Data</th><th>Responsável</th><th>Valor</th><th>Ações</th></tr></thead><tbody>{transactions.map((transaction) => <tr key={transaction.id}><td data-label="Movimentação"><strong>{transaction.description}</strong><small>{transaction.category}</small></td><td data-label="Tipo"><span className={`${styles.typeBadge} ${styles[transaction.type]}`}>{transaction.type === "income" ? "Receita" : transaction.type === "expense" ? "Despesa" : "Investimento"}</span></td><td data-label="Data">{formatDate(transaction.date)}</td><td data-label="Responsável">{transaction.responsible}</td><td data-label="Valor" className={styles.tableAmount}>{transaction.type === "expense" ? "−" : "+"}{formatCurrency(transaction.amount)}</td><td data-label="Ações"><div className={styles.inlineActions}><button type="button" className={styles.iconButton} onClick={() => onEdit(transaction)} aria-label={`Editar ${transaction.description}`}><FaCircleInfo /></button><button type="button" className={styles.iconButtonDanger} onClick={() => onDelete(transaction)} aria-label={`Excluir ${transaction.description}`}><FaTrash /></button></div></td></tr>)}</tbody></table></div>;
}

class JointAccountErrorBoundary extends Component {
  state = { hasError: false };
  static getDerivedStateFromError() { return { hasError: true }; }
  componentDidCatch(error, errorInfo) { console.error("[joint-account] Erro inesperado na interface:", error, errorInfo); }
  handleRetry = () => { this.setState({ hasError: false }); };
  render() {
    if (this.state.hasError) return <section className={styles.page}><header className={styles.header}><div><p className={styles.eyebrow}>ESPAÇO COMPARTILHADO</p><h1>Conta conjunta</h1></div></header><ErrorState onRetry={this.handleRetry} /></section>;
    return this.props.children;
  }
}
export default function JointAccountPanel(props) { return <JointAccountErrorBoundary><JointAccountPanelContent {...props} /></JointAccountErrorBoundary>; }
