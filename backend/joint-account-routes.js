import { getSupabaseAdmin } from "./supabase.js";
import {
  findUsersForJointSearch,
  getAuthUserById,
  normalizeJointAccountName,
  requireJointAccountMember,
  serializeJointInvitation,
  serializeJointMember,
  serializeJointTransaction,
  validateJointTransactionInput,
} from "./joint-accounts.js";

function createHttpError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function databaseError(error) {
  const wrapped = new Error(error?.message || "Falha ao acessar os dados da conta conjunta.");
  wrapped.statusCode = 500;
  return wrapped;
}

async function getAccount(accountId) {
  const { data, error } = await getSupabaseAdmin()
    .from("joint_accounts")
    .select("id, name, created_by, created_at, updated_at")
    .eq("id", accountId)
    .maybeSingle();
  if (error) throw databaseError(error);
  if (!data) throw createHttpError("Conta conjunta não encontrada.", 404);
  return data;
}

async function getAccountMemberRows(accountId) {
  const { data, error } = await getSupabaseAdmin()
    .from("joint_account_members")
    .select("id, joint_account_id, user_id, role, status, joined_at")
    .eq("joint_account_id", accountId)
    .eq("status", "active")
    .order("joined_at", { ascending: true });
  if (error) throw databaseError(error);
  return data || [];
}

async function getMembers(accountId) {
  const rows = await getAccountMemberRows(accountId);
  const members = await Promise.all(rows.map(async (row) => {
    const user = await getAuthUserById(row.user_id).catch(() => null);
    return serializeJointMember({ ...row, user });
  }));
  return members;
}

async function getAuditRows(accountId) {
  const { data, error } = await getSupabaseAdmin()
    .from("joint_audit_logs")
    .select("id, joint_account_id, user_id, action, entity_type, entity_id, old_data, new_data, created_at")
    .eq("joint_account_id", accountId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw databaseError(error);

  return Promise.all((data || []).map(async (row) => {
    const user = row.user_id ? await getAuthUserById(row.user_id).catch(() => null) : null;
    return {
      ...row,
      actor: user?.user_metadata?.name || user?.email || "Membro",
      actorEmail: user?.email || "",
    };
  }));
}

async function writeAudit({ jointAccountId, userId, action, entityType, entityId = null, oldData = null, newData = null }) {
  const { error } = await getSupabaseAdmin()
    .from("joint_audit_logs")
    .insert({
      joint_account_id: jointAccountId,
      user_id: userId,
      action,
      entity_type: entityType,
      entity_id: entityId,
      old_data: oldData,
      new_data: newData,
    });
  if (error) throw databaseError(error);
}

async function getJointTransactions(accountId) {
  const { data, error } = await getSupabaseAdmin()
    .from("joint_transactions")
    .select("*")
    .eq("joint_account_id", accountId)
    .order("transaction_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw databaseError(error);

  const memberRows = await getAccountMemberRows(accountId);
  const memberMap = new Map();
  await Promise.all(memberRows.map(async (member) => {
    const user = await getAuthUserById(member.user_id).catch(() => null);
    memberMap.set(member.user_id, {
      name: user?.user_metadata?.name || user?.email || "Membro",
      email: user?.email || "",
    });
  }));

  return (data || []).map((row) => serializeJointTransaction(row, memberMap));
}

async function getInvitationsForUser(userId) {
  const { data, error } = await getSupabaseAdmin()
    .from("joint_account_invitations")
    .select("id, joint_account_id, invited_by, invited_user_id, email, status, created_at, expires_at, accepted_at")
    .or(`invited_user_id.eq.${userId},invited_by.eq.${userId}`)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw databaseError(error);

  const accountIds = [...new Set((data || []).map((row) => row.joint_account_id))];
  const accountMap = new Map();
  if (accountIds.length) {
    const { data: accounts, error: accountsError } = await getSupabaseAdmin()
      .from("joint_accounts")
      .select("id, name")
      .in("id", accountIds);
    if (accountsError) throw databaseError(accountsError);
    (accounts || []).forEach((account) => accountMap.set(account.id, account));
  }

  return (data || []).map((row) => ({
    ...serializeJointInvitation({
      ...row,
      joint_account: accountMap.get(row.joint_account_id),
    }),
    isRecipient: row.invited_user_id === userId,
    isSender: row.invited_by === userId,
  }));
}

async function getInvitationsForAccount(accountId, userId) {
  const { data, error } = await getSupabaseAdmin()
    .from("joint_account_invitations")
    .select("id, joint_account_id, invited_by, invited_user_id, email, status, created_at, expires_at, accepted_at")
    .eq("joint_account_id", accountId)
    .or(`invited_user_id.eq.${userId},invited_by.eq.${userId}`)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw databaseError(error);
  const account = await getAccount(accountId);
  return (data || []).map((row) => ({
    ...serializeJointInvitation({ ...row, joint_account: account }),
    isRecipient: row.invited_user_id === userId,
    isSender: row.invited_by === userId,
  }));
}

export function registerJointAccountRoutes(app, { authenticate, asyncRoute }) {
  app.get("/api/joint-accounts/search-users", authenticate, asyncRoute(async (req, res) => {
    const users = await findUsersForJointSearch(req.query.q);
    res.json(users.filter((user) => user.id !== req.user.id));
  }));

  app.get("/api/joint-accounts", authenticate, asyncRoute(async (req, res) => {
    const { data: memberships, error: membershipError } = await getSupabaseAdmin()
      .from("joint_account_members")
      .select("joint_account_id, role, joined_at")
      .eq("user_id", req.user.id)
      .eq("status", "active")
      .order("joined_at", { ascending: false });
    if (membershipError) throw databaseError(membershipError);

    const accountIds = (memberships || []).map((membership) => membership.joint_account_id);
    if (!accountIds.length) return res.json([]);

    const { data: accounts, error: accountError } = await getSupabaseAdmin()
      .from("joint_accounts")
      .select("id, name, created_by, created_at, updated_at")
      .in("id", accountIds)
      .order("updated_at", { ascending: false });
    if (accountError) throw databaseError(accountError);

    const { data: allMembers, error: allMembersError } = await getSupabaseAdmin()
      .from("joint_account_members")
      .select("joint_account_id")
      .in("joint_account_id", accountIds)
      .eq("status", "active");
    if (allMembersError) throw databaseError(allMembersError);

    const countMap = new Map();
    (allMembers || []).forEach((member) => countMap.set(member.joint_account_id, (countMap.get(member.joint_account_id) || 0) + 1));
    const roleMap = new Map(memberships.map((membership) => [membership.joint_account_id, membership.role]));

    res.json((accounts || []).map((account) => ({
      id: account.id,
      name: account.name,
      createdBy: account.created_by,
      createdAt: account.created_at,
      updatedAt: account.updated_at,
      role: roleMap.get(account.id) || "member",
      memberCount: countMap.get(account.id) || 0,
    })));
  }));

  app.get("/api/joint-accounts/invitations", authenticate, asyncRoute(async (req, res) => {
    res.json(await getInvitationsForUser(req.user.id));
  }));

  app.post("/api/joint-accounts", authenticate, asyncRoute(async (req, res) => {
    const name = normalizeJointAccountName(req.body?.name);
    if (!name) return res.status(400).json({ error: "Informe um nome de até 120 caracteres para a conta conjunta." });

    const admin = getSupabaseAdmin();
    const { data: account, error: accountError } = await admin
      .from("joint_accounts")
      .insert({ name, created_by: req.user.id })
      .select("id, name, created_by, created_at, updated_at")
      .single();
    if (accountError) throw databaseError(accountError);

    const { error: memberError } = await admin
      .from("joint_account_members")
      .insert({ joint_account_id: account.id, user_id: req.user.id, role: "owner", status: "active" });
    if (memberError) {
      await admin.from("joint_accounts").delete().eq("id", account.id);
      throw databaseError(memberError);
    }

    await writeAudit({
      jointAccountId: account.id,
      userId: req.user.id,
      action: "CREATE",
      entityType: "joint_account",
      entityId: account.id,
      newData: { name },
    });

    res.status(201).json({ ...account, role: "owner", memberCount: 1 });
  }));

  app.get("/api/joint-accounts/:id/members", authenticate, asyncRoute(async (req, res) => {
    await requireJointAccountMember(req.params.id, req.user.id);
    const [accountResult, membersResult, invitationsResult] = await Promise.allSettled([
      getAccount(req.params.id),
      getMembers(req.params.id),
      getInvitationsForAccount(req.params.id, req.user.id),
    ]);

    if (accountResult.status === "rejected") throw accountResult.reason;
    if (membersResult.status === "rejected") throw membersResult.reason;

    const invitations = invitationsResult.status === "fulfilled" ? invitationsResult.value : [];
    if (invitationsResult.status === "rejected") {
      console.warn("[joint-account] Convites indisponíveis na rota de membros:", invitationsResult.reason?.message || invitationsResult.reason);
    }

    res.json({
      account: accountResult.value,
      members: membersResult.value,
      invitations,
      invitationsAvailable: invitationsResult.status === "fulfilled",
    });
  }));

  app.get("/api/joint-accounts/:id", authenticate, asyncRoute(async (req, res) => {
    await requireJointAccountMember(req.params.id, req.user.id);
    const [account, members, transactions, activity, invitations] = await Promise.all([
      getAccount(req.params.id),
      getMembers(req.params.id),
      getJointTransactions(req.params.id),
      getAuditRows(req.params.id),
      getInvitationsForUser(req.user.id),
    ]);

    res.json({
      account,
      members,
      transactions,
      activity: activity.filter((entry) => entry.joint_account_id === req.params.id),
      invitations: invitations.filter((entry) => entry.jointAccountId === req.params.id),
    });
  }));

  app.patch("/api/joint-accounts/:id", authenticate, asyncRoute(async (req, res) => {
    await requireJointAccountMember(req.params.id, req.user.id, "owner");
    const name = normalizeJointAccountName(req.body?.name);
    if (!name) return res.status(400).json({ error: "Informe um nome de até 120 caracteres." });
    const account = await getAccount(req.params.id);
    const { data, error } = await getSupabaseAdmin()
      .from("joint_accounts")
      .update({ name })
      .eq("id", req.params.id)
      .select("id, name, created_by, created_at, updated_at")
      .single();
    if (error) throw databaseError(error);
    await writeAudit({
      jointAccountId: req.params.id,
      userId: req.user.id,
      action: "RENAME",
      entityType: "joint_account",
      entityId: req.params.id,
      oldData: { name: account.name },
      newData: { name },
    });
    res.json(data);
  }));

  app.post("/api/joint-accounts/:id/invitations", authenticate, asyncRoute(async (req, res) => {
    await requireJointAccountMember(req.params.id, req.user.id, "owner");
    const invitedUserId = String(req.body?.userId || "").trim();
    if (!invitedUserId || invitedUserId === req.user.id) return res.status(400).json({ error: "Selecione outro usuário para convidar." });

    const invitedUser = await getAuthUserById(invitedUserId).catch(() => null);
    if (!invitedUser?.email) return res.status(404).json({ error: "Usuário não encontrado." });

    const existingMember = await getSupabaseAdmin()
      .from("joint_account_members")
      .select("id, status")
      .eq("joint_account_id", req.params.id)
      .eq("user_id", invitedUserId)
      .maybeSingle();
    if (existingMember.error) throw databaseError(existingMember.error);
    if (existingMember.data?.status === "active") return res.status(409).json({ error: "Esse usuário já participa da conta conjunta." });

    const existingInvitation = await getSupabaseAdmin()
      .from("joint_account_invitations")
      .select("id")
      .eq("joint_account_id", req.params.id)
      .eq("invited_user_id", invitedUserId)
      .eq("status", "pending")
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();
    if (existingInvitation.error) throw databaseError(existingInvitation.error);
    if (existingInvitation.data) return res.status(409).json({ error: "Já existe um convite pendente para esse usuário." });

    const { data, error } = await getSupabaseAdmin()
      .from("joint_account_invitations")
      .insert({
        joint_account_id: req.params.id,
        invited_by: req.user.id,
        invited_user_id: invitedUserId,
        email: String(invitedUser.email).toLowerCase(),
      })
      .select("id, joint_account_id, invited_by, invited_user_id, email, status, created_at, expires_at, accepted_at")
      .single();
    if (error) throw databaseError(error);

    await writeAudit({
      jointAccountId: req.params.id,
      userId: req.user.id,
      action: "INVITE",
      entityType: "invitation",
      entityId: data.id,
      newData: { invitedUserId, email: String(invitedUser.email).toLowerCase() },
    });

    res.status(201).json(serializeJointInvitation({ ...data, joint_account: await getAccount(req.params.id) }));
  }));

  app.post("/api/joint-invitations/:id/accept", authenticate, asyncRoute(async (req, res) => {
    const admin = getSupabaseAdmin();
    const { data: invitation, error } = await admin
      .from("joint_account_invitations")
      .select("id, joint_account_id, invited_by, invited_user_id, email, status, created_at, expires_at, accepted_at")
      .eq("id", req.params.id)
      .eq("invited_user_id", req.user.id)
      .maybeSingle();
    if (error) throw databaseError(error);
    if (!invitation) return res.status(404).json({ error: "Convite não encontrado." });
    if (invitation.status !== "pending") return res.status(409).json({ error: "Este convite não está mais pendente." });
    if (new Date(invitation.expires_at).getTime() < Date.now()) {
      await admin.from("joint_account_invitations").update({ status: "expired" }).eq("id", invitation.id);
      return res.status(410).json({ error: "Este convite expirou." });
    }

    const existingMember = await admin
      .from("joint_account_members")
      .select("id, status")
      .eq("joint_account_id", invitation.joint_account_id)
      .eq("user_id", req.user.id)
      .maybeSingle();
    if (existingMember.error) throw databaseError(existingMember.error);

    if (existingMember.data) {
      const { error: memberUpdateError } = await admin
        .from("joint_account_members")
        .update({ status: "active", role: "member", joined_at: new Date().toISOString() })
        .eq("id", existingMember.data.id);
      if (memberUpdateError) throw databaseError(memberUpdateError);
    } else {
      const { error: memberInsertError } = await admin
        .from("joint_account_members")
        .insert({ joint_account_id: invitation.joint_account_id, user_id: req.user.id, role: "member", status: "active" });
      if (memberInsertError) throw databaseError(memberInsertError);
    }

    const { data: accepted, error: acceptedError } = await admin
      .from("joint_account_invitations")
      .update({ status: "accepted", accepted_at: new Date().toISOString() })
      .eq("id", invitation.id)
      .select("id, joint_account_id, invited_by, invited_user_id, email, status, created_at, expires_at, accepted_at")
      .single();
    if (acceptedError) throw databaseError(acceptedError);

    await writeAudit({
      jointAccountId: invitation.joint_account_id,
      userId: req.user.id,
      action: "ACCEPT",
      entityType: "invitation",
      entityId: invitation.id,
      newData: { status: "accepted" },
    });

    res.json(serializeJointInvitation({ ...accepted, joint_account: await getAccount(invitation.joint_account_id) }));
  }));

  app.post("/api/joint-invitations/:id/reject", authenticate, asyncRoute(async (req, res) => {
    const { data: invitation, error } = await getSupabaseAdmin()
      .from("joint_account_invitations")
      .select("id, joint_account_id, invited_user_id, status")
      .eq("id", req.params.id)
      .eq("invited_user_id", req.user.id)
      .maybeSingle();
    if (error) throw databaseError(error);
    if (!invitation) return res.status(404).json({ error: "Convite não encontrado." });
    if (invitation.status !== "pending") return res.status(409).json({ error: "Este convite não está mais pendente." });

    const { data, error: updateError } = await getSupabaseAdmin()
      .from("joint_account_invitations")
      .update({ status: "rejected" })
      .eq("id", invitation.id)
      .select("id, joint_account_id, invited_by, invited_user_id, email, status, created_at, expires_at, accepted_at")
      .single();
    if (updateError) throw databaseError(updateError);
    await writeAudit({
      jointAccountId: invitation.joint_account_id,
      userId: req.user.id,
      action: "REJECT",
      entityType: "invitation",
      entityId: invitation.id,
      newData: { status: "rejected" },
    });
    res.json(serializeJointInvitation(data));
  }));

  app.delete("/api/joint-accounts/:id/members/:userId", authenticate, asyncRoute(async (req, res) => {
    await requireJointAccountMember(req.params.id, req.user.id, "owner");
    if (req.params.userId === req.user.id) return res.status(400).json({ error: "O proprietário não pode remover a si mesmo." });

    const { data: member, error } = await getSupabaseAdmin()
      .from("joint_account_members")
      .select("id, user_id, role, status")
      .eq("joint_account_id", req.params.id)
      .eq("user_id", req.params.userId)
      .eq("status", "active")
      .maybeSingle();
    if (error) throw databaseError(error);
    if (!member) return res.status(404).json({ error: "Membro não encontrado." });

    const { error: updateError } = await getSupabaseAdmin()
      .from("joint_account_members")
      .update({ status: "removed" })
      .eq("id", member.id);
    if (updateError) throw databaseError(updateError);
    await writeAudit({
      jointAccountId: req.params.id,
      userId: req.user.id,
      action: "REMOVE",
      entityType: "member",
      entityId: member.id,
      oldData: { userId: member.user_id, status: member.status },
      newData: { userId: member.user_id, status: "removed" },
    });
    res.status(204).send();
  }));

  app.post("/api/joint-accounts/:id/transactions", authenticate, asyncRoute(async (req, res) => {
    await requireJointAccountMember(req.params.id, req.user.id);
    const validationError = validateJointTransactionInput(req.body);
    if (validationError) return res.status(400).json({ error: validationError });
    const { type, amount, description, category, notes, date } = req.body;
    const { data, error } = await getSupabaseAdmin()
      .from("joint_transactions")
      .insert({
        joint_account_id: req.params.id,
        type,
        amount: Number(amount),
        description: String(description).trim(),
        category: String(category).trim(),
        notes: String(notes || "").trim() || null,
        transaction_date: date,
        created_by: req.user.id,
        updated_by: req.user.id,
      })
      .select("*")
      .single();
    if (error) throw databaseError(error);
    await writeAudit({
      jointAccountId: req.params.id,
      userId: req.user.id,
      action: "CREATE",
      entityType: "joint_transaction",
      entityId: data.id,
      newData: data,
    });
    res.status(201).json(serializeJointTransaction(data, new Map([[req.user.id, { name: req.user.name, email: req.user.email }]])));
  }));

  app.patch("/api/joint-accounts/:id/transactions/:transactionId", authenticate, asyncRoute(async (req, res) => {
    await requireJointAccountMember(req.params.id, req.user.id);
    const validationError = validateJointTransactionInput(req.body);
    if (validationError) return res.status(400).json({ error: validationError });

    const { data: oldData, error: oldError } = await getSupabaseAdmin()
      .from("joint_transactions")
      .select("*")
      .eq("joint_account_id", req.params.id)
      .eq("id", req.params.transactionId)
      .maybeSingle();
    if (oldError) throw databaseError(oldError);
    if (!oldData) return res.status(404).json({ error: "Movimentação conjunta não encontrada." });

    const { type, amount, description, category, notes, date } = req.body;
    const { data, error } = await getSupabaseAdmin()
      .from("joint_transactions")
      .update({
        type,
        amount: Number(amount),
        description: String(description).trim(),
        category: String(category).trim(),
        notes: String(notes || "").trim() || null,
        transaction_date: date,
        updated_by: req.user.id,
      })
      .eq("joint_account_id", req.params.id)
      .eq("id", req.params.transactionId)
      .select("*")
      .single();
    if (error) throw databaseError(error);
    await writeAudit({
      jointAccountId: req.params.id,
      userId: req.user.id,
      action: "UPDATE",
      entityType: "joint_transaction",
      entityId: data.id,
      oldData,
      newData: data,
    });
    res.json(serializeJointTransaction(data, new Map([[req.user.id, { name: req.user.name, email: req.user.email }]])));
  }));

  app.delete("/api/joint-accounts/:id/transactions/:transactionId", authenticate, asyncRoute(async (req, res) => {
    await requireJointAccountMember(req.params.id, req.user.id);
    const { data: oldData, error: oldError } = await getSupabaseAdmin()
      .from("joint_transactions")
      .select("*")
      .eq("joint_account_id", req.params.id)
      .eq("id", req.params.transactionId)
      .maybeSingle();
    if (oldError) throw databaseError(oldError);
    if (!oldData) return res.status(404).json({ error: "Movimentação conjunta não encontrada." });

    const { error } = await getSupabaseAdmin()
      .from("joint_transactions")
      .delete()
      .eq("joint_account_id", req.params.id)
      .eq("id", req.params.transactionId);
    if (error) throw databaseError(error);
    await writeAudit({
      jointAccountId: req.params.id,
      userId: req.user.id,
      action: "DELETE",
      entityType: "joint_transaction",
      entityId: oldData.id,
      oldData,
    });
    res.status(204).send();
  }));
}
