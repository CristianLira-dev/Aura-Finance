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

  const changeSection = (nextSection) => { setActiveSectionState(nextSection); onSectionChange?.(nextSection); };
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
    if (!accountId) { setDetails(null); setDetailsError(""); return; }
    const requestId = detailsRequestRef.current + 1;
    detailsRequestRef.current = requestId;
    setIsDetailsLoading(true);
    setDetailsError("");
    try {
      const endpoint = section === "members" ? `/api/joint-accounts/${accountId}/members` : `/api/joint-accounts/${accountId}`;
      const response = await authFetch(endpoint);
      if (response.status === 304) { setDetailsError(""); return; }
      const data = await response.json().catch(() => ({}));
      if (!response.ok) { console.error("[joint-account] Resposta da API com erro:", response.status, data); throw new Error(data.error || FRIENDLY_MEMBER_ERROR); }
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
    } finally { if (requestId === detailsRequestRef.current) setIsDetailsLoading(false); }
  };

  const loadInitialData = async () => {
    setIsLoading(true); setError(""); setDetailsError(""); setInvitationsError("");
    const results = await Promise.allSettled([fetchAccounts(), fetchInvitations()]);
    const accountsResult = results[0];
    const invitationsResult = results[1];
    if (accountsResult.status === "rejected") { console.error("[joint-account] Falha ao carregar as contas:", accountsResult.reason); setError("Não foi possível carregar a Conta Conjunta. Tente novamente."); }
    if (invitationsResult.status === "rejected") { console.error("[joint-account] Falha ao carregar convites:", invitationsResult.reason); setInvitations([]); setInvitationsError("Não foi possível carregar os convites. Tente novamente."); }
    // A seleção da conta é atualizada por fetchAccounts. O efeito de selectedAccountId
    // é o único responsável por buscar os detalhes, evitando duas requisições simultâneas
    // para /members e evitando que uma resposta tardia substitua uma resposta válida.
    setIsLoading(false);
  };
  useEffect(() => { setActiveSectionState(initialSection); }, [initialSection]);
  useEffect(() => {
    let active = true;
    loadInitialData().catch((requestError) => { if (active) console.error("[joint-account] Falha inesperada no carregamento inicial:", requestError); });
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
    if (query.length < 2 || !selectedAccountId) { setUserResults([]); setIsSearchingUsers(false); return undefined; }
    const timeout = window.setTimeout(async () => {
      setIsSearchingUsers(true);
      try {
        const response = await authFetch(`/api/joint-accounts/search-users?q=${encodeURIComponent(query)}`);
        const data = await response.json().catch(() => []);
        if (!response.ok) throw new Error(data.error || "Não foi possível pesquisar usuários.");
        setUserResults(asArray(data));
      } catch (requestError) { console.error("[joint-account] Falha ao pesquisar usuários:", requestError); setUserResults([]); }
      finally { setIsSearchingUsers(false); }
    }, 320);
    return () => window.clearTimeout(timeout);
    // authFetch is provided by the authenticated shell and intentionally remains stable for this view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userQuery, selectedAccountId]);

  const refreshCurrentAccount = async () => { await Promise.all([fetchAccounts(), fetchInvitations(), fetchDetails(selectedAccountId)]); };
  const handleCreateAccount = async (event) => {
    event.preventDefault(); if (!accountName.trim()) return; setIsSubmitting(true);
    try { const response = await authFetch("/api/joint-accounts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: accountName }) }); const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.error || "Não foi possível criar a conta conjunta."); setAccountName(""); setIsCreateFormOpen(false); await fetchAccounts(); setSelectedAccountId(data.id); notify({ title: "Conta conjunta criada", message: "O espaço compartilhado já está pronto para receber membros.", variant: "success" }); }
    catch (requestError) { notify({ title: "Não foi possível criar", message: requestError.message, variant: "error" }); }
    finally { setIsSubmitting(false); }
  };
  const handleInvite = async (event) => {
    event.preventDefault(); if (!selectedUser || !selectedAccountId) return; setIsSubmitting(true);
    try { const response = await authFetch(`/api/joint-accounts/${selectedAccountId}/invitations`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: selectedUser.id }) }); const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.error || "Não foi possível enviar o convite."); setSelectedUser(null); setUserQuery(""); setUserResults([]); setIsInviteFormOpen(false); try { await fetchInvitations(); setInvitationsError(""); } catch (refreshError) { console.error("[joint-account] Convite enviado, mas a lista não pôde ser atualizada:", refreshError); setInvitationsError("Convite enviado, mas não foi possível atualizar a lista. Tente novamente."); } notify({ title: "Convite enviado", message: "A pessoa convidada verá o convite ao entrar no AuraFinance.", variant: "success" }); }
    catch (requestError) { notify({ title: "Não foi possível convidar", message: requestError.message, variant: "error" }); }
    finally { setIsSubmitting(false); }
  };
  const handleInvitation = async (invitation, action) => {
    try { const response = await authFetch(`/api/joint-invitations/${invitation.id}/${action}`, { method: "POST" }); const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.error || "Não foi possível atualizar o convite."); await Promise.all([fetchAccounts(), fetchInvitations()]); if (action === "accept") setSelectedAccountId(invitation.jointAccountId); notify({ title: action === "accept" ? "Convite aceito" : "Convite recusado", message: action === "accept" ? "A conta conjunta já está disponível no seu painel." : "O convite foi recusado.", variant: "success" }); return data; }
    catch (requestError) { console.error("[joint-account] Falha ao atualizar convite:", requestError); notify({ title: "Não foi possível atualizar o convite", message: "Tente novamente em instantes.", variant: "error" }); return null; }
  };
  const handleRemoveMember = async (member) => {
    const approved = await confirm({ title: "Remover membro?", message: `${member.name} perderá o acesso a esta conta conjunta, mas o histórico será preservado.`, confirmLabel: "Remover membro" });
    if (!approved) return;
    try { const response = await authFetch(`/api/joint-accounts/${selectedAccountId}/members/${member.userId}`, { method: "DELETE" }); const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.error || "Não foi possível remover o membro."); await refreshCurrentAccount(); notify({ title: "Membro removido", message: "O acesso foi encerrado com segurança.", variant: "success" }); }
    catch (requestError) { notify({ title: "Não foi possível remover", message: requestError.message, variant: "error" }); }
  };
  const handleAddTransaction = async (transaction) => {
    const response = await authFetch(`/api/joint-accounts/${selectedAccountId}/transactions`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(transaction) }); const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.error || "Não foi possível salvar a movimentação conjunta."); await fetchDetails(selectedAccountId); return data;
  };
  const handleUpdateTransaction = async (transactionId, transaction) => {
    const response = await authFetch(`/api/joint-accounts/${selectedAccountId}/transactions/${transactionId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(transaction) }); const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.error || "Não foi possível atualizar a movimentação conjunta."); await fetchDetails(selectedAccountId); return data;
  };
  const handleDeleteTransaction = async (transactionId) => {
    const approved = await confirm({ title: "Excluir movimentação?", message: "Esta ação remove a movimentação da conta conjunta.", confirmLabel: "Excluir movimentação" });
    if (!approved) return;
    try { const response = await authFetch(`/api/joint-accounts/${selectedAccountId}/transactions/${transactionId}`, { method: "DELETE" }); const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.error || "Não foi possível excluir a movimentação conjunta."); await fetchDetails(selectedAccountId); notify({ title: "Movimentação excluída", message: "O registro foi removido.", variant: "success" }); }
    catch (requestError) { notify({ title: "Não foi possível excluir", message: requestError.message, variant: "error" }); }
  };

  // O restante da renderização e dos handlers permanece igual.
