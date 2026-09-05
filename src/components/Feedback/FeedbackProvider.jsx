import { useCallback, useEffect, useRef, useState } from "react";
import { FaCheck, FaCircleInfo, FaTriangleExclamation, FaXmark } from "react-icons/fa6";
import styles from "./FeedbackProvider.module.css";
import { FeedbackContext } from "./FeedbackContext";

const toastIcons = {
  success: FaCheck,
  warning: FaTriangleExclamation,
  error: FaTriangleExclamation,
  info: FaCircleInfo,
};

function playNotificationTone(variant) {
  if (typeof window === "undefined") return;

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;

  try {
    const context = new AudioContextClass();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const frequency = variant === "error"
      ? 523
      : variant === "warning"
        ? 659
        : variant === "success"
          ? 988
          : 784;

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(frequency * 1.08, context.currentTime + 0.12);
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.11, context.currentTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.18);

    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.19);
    oscillator.addEventListener("ended", () => context.close());
  } catch {
    // O aviso visual permanece disponível quando o navegador bloqueia o áudio.
  }
}

function ConfirmationModal({ confirmation, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    if (!confirmation) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose(false);
    };

    document.addEventListener("keydown", handleKeyDown);
    dialogRef.current?.focus();
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [confirmation, onClose]);

  if (!confirmation) return null;

  const handleConfirm = () => onClose(true);

  return (
    <div className={styles.modalOverlay} role="presentation" onMouseDown={() => onClose(false)}>
      <section
        ref={dialogRef}
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirmation-title"
        aria-describedby="confirmation-description"
        tabIndex={-1}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className={styles.modalIcon}><FaTriangleExclamation /></div>
        <div>
          <p className={styles.modalEyebrow}>Confirmação necessária</p>
          <h2 id="confirmation-title">{confirmation.title}</h2>
          <p id="confirmation-description">{confirmation.message}</p>
        </div>
        <div className={styles.modalActions}>
          <button type="button" className={styles.secondaryButton} onClick={() => onClose(false)}>
            {confirmation.cancelLabel || "Cancelar"}
          </button>
          <button type="button" className={styles.dangerButton} onClick={handleConfirm} autoFocus>
            {confirmation.confirmLabel || "Confirmar"}
          </button>
        </div>
      </section>
    </div>
  );
}

function ToastViewport({ toasts, onDismiss }) {
  return (
    <div className={styles.toastViewport} aria-live="polite" aria-atomic="true">
      {toasts.map((toast) => {
        const Icon = toastIcons[toast.variant] || FaCircleInfo;
        return (
          <article key={toast.id} className={`${styles.toast} ${styles[toast.variant] || styles.info}`} role="status">
            <span className={styles.toastIcon}><Icon /></span>
            <div className={styles.toastContent}>
              <strong>{toast.title}</strong>
              {toast.message && <p>{toast.message}</p>}
            </div>
            <button type="button" className={styles.dismissButton} onClick={() => onDismiss(toast.id)} aria-label="Fechar aviso">
              <FaXmark />
            </button>
          </article>
        );
      })}
    </div>
  );
}

export function FeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [confirmation, setConfirmation] = useState(null);

  const dismissToast = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const notify = useCallback(({ title, message, variant = "info", duration = 4500, sound = true }) => {
    const id = crypto.randomUUID();
    setToasts((current) => [...current, { id, title, message, variant }]);

    if (sound) playNotificationTone(variant);
    window.setTimeout(() => dismissToast(id), duration);
    return id;
  }, [dismissToast]);

  const confirm = useCallback((options) => new Promise((resolve) => {
    setConfirmation({ ...options, resolve });
  }), []);

  const closeConfirmation = useCallback((approved) => {
    if (!confirmation) return;
    confirmation.resolve(approved);
    setConfirmation(null);
  }, [confirmation]);

  const value = { notify, confirm };

  return (
    <FeedbackContext.Provider value={value}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
      <ConfirmationModal confirmation={confirmation} onClose={closeConfirmation} />
    </FeedbackContext.Provider>
  );
}
