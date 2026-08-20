export const FRIENDLY_MEMBER_ERROR = "Não foi possível carregar os membros. Tente novamente.";

export const asArray = (value) => (Array.isArray(value) ? value.filter(Boolean) : []);

export const safeDisplayName = (value, fallback = "Membro") => String(value || fallback).trim() || fallback;

export function normalizeJointDetails(payload) {
  const source = payload && typeof payload === "object" ? payload : {};
  return {
    account: source.account && typeof source.account === "object" ? source.account : null,
    members: asArray(source.members),
    transactions: asArray(source.transactions),
    activity: asArray(source.activity),
    invitations: asArray(source.invitations),
  };
}
