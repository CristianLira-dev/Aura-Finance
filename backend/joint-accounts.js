import { getSupabaseAdmin } from "./supabase.js";

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

export const JOINT_ACCOUNT_ROLES = ["owner", "member"];
export const JOINT_INVITATION_STATUSES = ["pending", "accepted", "rejected", "expired", "cancelled"];
export const JOINT_TRANSACTION_TYPES = ["income", "expense", "investment"];

export function normalizeJointAccountName(value) {
  const name = String(value || "").trim();
  if (!name || name.length > 120) return null;
  return name;
}

export function validateJointTransactionInput(body = {}) {
  const type = String(body.type || "").trim();
  const amount = Number(body.amount);
  const description = String(body.description || "").trim();
  const category = String(body.category || "").trim();
  const notes = String(body.notes || "").trim();
  const date = String(body.date || "").trim();

  if (!JOINT_TRANSACTION_TYPES.includes(type)) return "Tipo de movimentação inválido.";
  if (!Number.isFinite(amount) || amount <= 0) return "Informe um valor válido.";
  if (!description || description.length > 300) return "Informe uma descrição de até 300 caracteres.";
  if (!category || category.length > 100) return "Informe uma categoria de até 100 caracteres.";
  if (notes.length > 500) return "As observações devem ter até 500 caracteres.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return "Informe uma data válida.";

  return null;
}

export function maskEmail(value) {
  const email = String(value || "").trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email)) return "";
  const [localPart, domain] = email.split("@");
  const visibleLocal = localPart.length <= 2 ? localPart.slice(0, 1) : localPart.slice(0, 2);
  return `${visibleLocal}${"*".repeat(Math.max(2, Math.min(5, localPart.length - visibleLocal.length)))}@${domain}`;
}

export function serializeJointTransaction(row, memberMap = new Map()) {
  const creator = memberMap.get(row.created_by);
  const updater = memberMap.get(row.updated_by);
  return {
    id: row.id,
    jointAccountId: row.joint_account_id,
    type: row.type,
    amount: Number(row.amount),
    description: row.description,
    category: row.category,
    notes: row.notes || "",
    date: row.transaction_date,
    createdBy: row.created_by,
    updatedBy: row.updated_by,
    responsible: updater?.name || creator?.name || "Membro",
    responsibleEmail: maskEmail(updater?.email || creator?.email || ""),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function serializeJointMember(row) {
  return {
    id: row.id,
    userId: row.user_id,
    role: row.role,
    status: row.status,
    name: row.user?.user_metadata?.name || row.user?.email || "Membro",
    email: maskEmail(row.user?.email || ""),
    joinedAt: row.joined_at,
  };
}

export function serializeJointInvitation(row) {
  return {
    id: row.id,
    jointAccountId: row.joint_account_id,
    jointAccountName: row.joint_account?.name || "Conta conjunta",
    invitedBy: row.invited_by,
    invitedUserId: row.invited_user_id,
    email: maskEmail(row.email),
    status: row.status,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    acceptedAt: row.accepted_at,
  };
}

export async function getJointAccountMember(jointAccountId, userId) {
  const { data, error } = await getSupabaseAdmin()
    .from("joint_account_members")
    .select("id, joint_account_id, user_id, role, status, joined_at")
    .eq("joint_account_id", jointAccountId)
    .eq("user_id", userId)
    .eq("status", "active")
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function requireJointAccountMember(jointAccountId, userId, role = null) {
  const member = await getJointAccountMember(jointAccountId, userId);
  if (!member || (role && member.role !== role)) {
    const error = new Error(role === "owner" ? "Somente o proprietário pode realizar esta ação." : "Você não participa desta conta conjunta.");
    error.statusCode = role === "owner" ? 403 : 404;
    throw error;
  }
  return member;
}

export async function findUsersForJointSearch(query) {
  const normalizedQuery = String(query || "").trim().toLowerCase();
  if (normalizedQuery.length < 2) return [];

  const admin = getSupabaseAdmin();
  const users = [];
  let page = 1;

  while (page <= 100 && users.length < 1000) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;

    users.push(...(data.users || []));
    if (!data.nextPage || data.nextPage === page) break;
    page = data.nextPage;
  }

  return users
    .filter((user) => {
      const email = String(user.email || "").toLowerCase();
      const name = String(user.user_metadata?.name || "").toLowerCase();
      return email.includes(normalizedQuery) || name.includes(normalizedQuery);
    })
    .slice(0, 8)
    .map((user) => ({
      id: user.id,
      name: user.user_metadata?.name || user.email,
      email: maskEmail(user.email),
    }));
}

export async function getAuthUserById(userId) {
  const { data, error } = await getSupabaseAdmin().auth.admin.getUserById(userId);
  if (error) throw error;
  return data.user;
}
