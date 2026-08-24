export const FRIENDLY_MEMBER_ERROR = "Não foi possível carregar os membros. Tente novamente.";

export const asArray = (value) => (Array.isArray(value) ? value.filter(Boolean) : []);

export const safeDisplayName = (value, fallback = "Membro") => String(value || fallback).trim() || fallback;

const normalizeDate = (value) => {
  if (!value) return value;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? "" : value.toISOString().slice(0, 10);
  }
  const stringValue = String(value).trim();
  if (!stringValue) return stringValue;
  const datePart = stringValue.split("T")[0].split(" ")[0];
  return datePart.length === 10 ? datePart : value;
};

const normalizeRecordDates = (record, fields) => {
  if (!record || typeof record !== "object") return record;
  const normalized = { ...record };
  fields.forEach((field) => {
    if (field in normalized) normalized[field] = normalizeDate(normalized[field]);
  });
  return normalized;
};

export function normalizeJointDetails(payload) {
  const source = payload && typeof payload === "object" ? payload : {};
  return {
    account: source.account && typeof source.account === "object" ? source.account : null,
    members: asArray(source.members).map((member) => normalizeRecordDates(member, ["joinedAt", "createdAt", "updatedAt"])),
    transactions: asArray(source.transactions).map((transaction) => normalizeRecordDates(transaction, ["date", "transactionDate", "createdAt", "updatedAt"])),
    activity: asArray(source.activity),
    invitations: asArray(source.invitations).map((invitation) => normalizeRecordDates(invitation, ["createdAt", "expiresAt", "acceptedAt", "updatedAt"])),
  };
}
