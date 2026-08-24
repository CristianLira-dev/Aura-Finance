import { getSupabaseAdmin } from "../../../backend/supabase.js";

function normalizeUuid(value) {
  const id = String(value || "").trim();
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id) ? id : null;
}

async function getUser(userId) {
  try {
    const { data, error } = await getSupabaseAdmin().auth.admin.getUserById(userId);
    if (error || !data?.user) return null;
    return data.user;
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Método não permitido." });
  }

  const accountId = normalizeUuid(req.query?.id);
  if (!accountId) return res.status(400).json({ error: "Identificador público da conta conjunta inválido." });

  try {
    const admin = getSupabaseAdmin();
    const { data: account, error: accountError } = await admin
      .from("joint_accounts")
      .select("id, name, created_at, updated_at")
      .eq("id", accountId)
      .maybeSingle();

    if (accountError) throw accountError;
    if (!account) return res.status(404).json({ error: "Conta conjunta não encontrada." });

    const { data: rows, error: membersError } = await admin
      .from("joint_account_members")
      .select("id, user_id, role, status, joined_at")
      .eq("joint_account_id", accountId)
      .eq("status", "active")
      .order("joined_at", { ascending: true });

    if (membersError) throw membersError;

    const members = await Promise.all((rows || []).map(async (row) => {
      const user = await getUser(row.user_id);
      return {
        id: row.id,
        userId: row.user_id,
        name: user?.user_metadata?.name || user?.email || "Membro",
        email: user?.email || "",
        role: row.role,
        status: row.status,
        joinedAt: row.joined_at,
      };
    }));

    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
    return res.status(200).json({ account, members, invitations: [], invitationsAvailable: false });
  } catch (error) {
    console.error("[public-joint-account-members]", error);
    return res.status(500).json({ error: "Não foi possível carregar os membros da conta conjunta." });
  }
}
