import { useCallback, useEffect, useMemo, useState } from "react";
import { PRIVACY_MASK, PrivacyContext } from "./PrivacyContext";

const STORAGE_KEY = "auraFinance.hideValues";

function readInitialPrivacyState() {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(STORAGE_KEY) === "true";
}

export function PrivacyProvider({ children }) {
  const [isPrivate, setIsPrivate] = useState(readInitialPrivacyState);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, String(isPrivate));
  }, [isPrivate]);

  const togglePrivacy = useCallback(() => {
    setIsPrivate((current) => !current);
  }, []);

  const value = useMemo(() => ({
    isPrivate,
    privacyMask: PRIVACY_MASK,
    togglePrivacy,
  }), [isPrivate, togglePrivacy]);

  return <PrivacyContext.Provider value={value}>{children}</PrivacyContext.Provider>;
}
