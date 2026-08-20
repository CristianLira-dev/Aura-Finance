import { useState } from "react";
import { FaCookieBite } from "react-icons/fa6";
import styles from "./CookieConsent.module.css";

export const COOKIE_CONSENT_STORAGE_KEY = "auraFinance.cookiesAccepted";

function readConsent() {
  try {
    return window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function CookieConsent() {
  const [isVisible, setIsVisible] = useState(() => !readConsent());

  const handleAccept = () => {
    try {
      window.localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, "true");
    } catch {
      // O aviso ainda pode ser fechado quando o armazenamento estiver indisponível.
    }

    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <aside className={styles.toast} role="status" aria-live="polite" aria-label="Aviso de cookies">
      <span className={styles.icon} aria-hidden="true"><FaCookieBite /></span>
      <div className={styles.content}>
        <strong>Cookies e preferências</strong>
        <p>Usamos cookies e armazenamento local para manter sua sessão e lembrar suas preferências no AuraFinance.</p>
      </div>
      <button type="button" className={styles.acceptButton} onClick={handleAccept}>
        Aceitar
      </button>
    </aside>
  );
}

export default CookieConsent;
