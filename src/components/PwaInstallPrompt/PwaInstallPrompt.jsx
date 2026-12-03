import { useEffect, useState } from "react";
import { FaArrowDown, FaMobileScreen, FaShareNodes, FaXmark } from "react-icons/fa6";
import {
  getPwaInstallState,
  requestPwaInstall,
  subscribePwaInstall,
} from "../../lib/pwaInstall";
import styles from "./PwaInstallPrompt.module.css";

const DISMISS_KEY = "auraFinance.pwaInstallDismissed";

function readDismissedState() {
  if (typeof window === "undefined") return true;
  return sessionStorage.getItem(DISMISS_KEY) === "true";
}

export default function PwaInstallPrompt() {
  const [installState, setInstallState] = useState(getPwaInstallState);
  const [isOpen, setIsOpen] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);
  const [installError, setInstallError] = useState("");

  useEffect(() => {
    const unsubscribe = subscribePwaInstall((nextState) => {
      setInstallState(nextState);
      if (nextState.installed) setIsOpen(false);
    });

    const timeoutId = window.setTimeout(() => {
      const currentState = getPwaInstallState();
      setInstallState(currentState);
      if (!currentState.installed && !readDismissedState()) setIsOpen(true);
    }, 700);

    return () => {
      window.clearTimeout(timeoutId);
      unsubscribe();
    };
  }, []);

  if (!isOpen || installState.installed) return null;

  const dismiss = () => {
    sessionStorage.setItem(DISMISS_KEY, "true");
    setIsOpen(false);
  };

  const handleInstall = async () => {
    if (!installState.canPrompt) {
      dismiss();
      return;
    }

    setIsInstalling(true);
    setInstallError("");

    try {
      const result = await requestPwaInstall();
      if (result?.outcome === "unavailable") {
        setInstallError("A instalação automática não está disponível neste navegador.");
        return;
      }
      sessionStorage.setItem(DISMISS_KEY, "true");
      setIsOpen(false);
    } catch {
      setInstallError("Não foi possível abrir a instalação. Use o menu do navegador para instalar o Aura Finance.");
    } finally {
      setIsInstalling(false);
    }
  };

  const instruction = installState.isIos
    ? "No iPhone ou iPad, toque em Compartilhar e depois em “Adicionar à Tela de Início”."
    : installState.canPrompt
      ? "Instale o Aura Finance para abrir o painel como um aplicativo, direto da sua tela inicial."
      : "Abra o menu do navegador e escolha “Instalar aplicativo” ou “Adicionar à tela inicial”.";

  return (
    <div className={styles.overlay} role="presentation">
      <section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="pwa-install-title">
        <button type="button" className={styles.closeButton} onClick={dismiss} aria-label="Fechar convite de instalação">
          <FaXmark aria-hidden="true" />
        </button>

        <div className={styles.icon} aria-hidden="true">
          <FaMobileScreen />
        </div>

        <p className={styles.eyebrow}>Aura Finance no seu dispositivo</p>
        <h2 id="pwa-install-title">Instale o aplicativo</h2>
        <p className={styles.description}>
          Tenha acesso mais rápido ao Aura Finance e use uma experiência semelhante a um aplicativo instalado.
        </p>

        <div className={styles.instruction}>
          {installState.isIos ? <FaShareNodes aria-hidden="true" /> : <FaArrowDown aria-hidden="true" />}
          <span>{instruction}</span>
        </div>

        {installError ? <p className={styles.error} role="alert">{installError}</p> : null}

        <div className={styles.actions}>
          <button type="button" className={styles.secondaryButton} onClick={dismiss}>
            Agora não
          </button>
          <button type="button" className={styles.primaryButton} onClick={handleInstall} disabled={isInstalling}>
            {isInstalling
              ? "Abrindo instalação..."
              : installState.canPrompt
                ? "Instalar Aura Finance"
                : "Entendi"}
          </button>
        </div>
      </section>
    </div>
  );
}
