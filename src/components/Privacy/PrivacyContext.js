import { createContext, useContext } from "react";

export const PRIVACY_MASK = "******";
export const PrivacyContext = createContext(null);

export function usePrivacy() {
  const context = useContext(PrivacyContext);
  if (!context) throw new Error("usePrivacy deve ser usado dentro de PrivacyProvider.");
  return context;
}
