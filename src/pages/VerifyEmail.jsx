import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import FinanceShell from "../components/FinanceShell/FinanceShell";
import { getApiBase } from "../lib/apiBase";
import { getStoredAuthInspection, inspectJwtAccessToken, storeAuthSession } from "../lib/authToken";
import styles from "./Auth.module.css";
import { translateErrorMessage } from "../lib/errorMessages";

function VerifyEmail() {
  const location = useLocation();
  const navigate = useNavigate();
  const params = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const email = params.get("email_client") || "";
  const purpose = params.get("purpose") === "periodic" ? "periodic" : "signup";
  const returnTo = params.get("return_to") || "/login";
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);

  const clearPendingSession = () => {
    sessionStorage.removeItem("authPendingVerificationToken");
    sessionStorage.removeItem("authPendingVerificationName");
    sessionStorage.removeItem("authPendingVerificationEmail");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setIsSubmitting(true);

    try {
      const response = await fetch(`${getApiBase()}/api/auth/verify-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(translateErrorMessage(data.error, "Não foi possível verificar o código."));
        return;
      }

      setMessage(data.message || "E-mail verificado com sucesso.");

      let destination = returnTo;
      if (purpose === "periodic") {
        try {
          const pendingToken = sessionStorage.getItem("authPendingVerificationToken");
          const pendingName = sessionStorage.getItem("authPendingVerificationName");
          const pendingEmail = sessionStorage.getItem("authPendingVerificationEmail") || email;
          const inspection = inspectJwtAccessToken(pendingToken, { minValiditySeconds: 15 });

          if (!inspection.valid) {
            clearPendingSession();
            setMessage("E-mail verificado com sucesso, mas sua sessão temporária expirou. Entre novamente.");
            destination = "/login";
          } else {
            storeAuthSession({
              token: inspection.token,
              name: pendingName || pendingEmail,
              email: pendingEmail,
            });
            clearPendingSession();
            destination = "/aura";
          }
        } catch {
          clearPendingSession();
          setMessage("E-mail verificado com sucesso, mas não foi possível restaurar a sessão neste navegador.");
          destination = "/login";
        }
      } else if (getStoredAuthInspection(localStorage, { clockToleranceSeconds: 0 }).valid) {
        destination = "/aura";
      }

      window.setTimeout(() => navigate(destination, { replace: true }), 700);
    } catch {
      setError("Não foi possível conectar ao servidor. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResend = async () => {
    setError("");
    setMessage("");
    setIsResending(true);

    try {
      const response = await fetch(`${getApiBase()}/api/auth/resend-verification`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, purpose }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(translateErrorMessage(data.error, "Não foi possível reenviar o código."));
        return;
      }
      setMessage(data.message || "Se necessário, um novo código será enviado.");
    } catch {
      setError("Não foi possível conectar ao servidor. Tente novamente.");
    } finally {
      setIsResending(false);
    }
  };

  return (
    <FinanceShell
      visualMode="login"
      compact
      topActionLabel="Entrar"
      topActionTo="/login"
      topActionIcon="left"
    >
      <div className={styles.formIntro}>
        <p className={styles.formEyebrow}>VERIFICAÇÃO DE E-MAIL</p>
        <h1 id="verify-email-title" className={styles.title}>Confirme seu e-mail</h1>
        <p className={styles.description}>Digite o código de 5 dígitos enviado para <strong>{email || "seu e-mail"}</strong>.</p>
      </div>

      <form onSubmit={handleSubmit} className={styles.form} aria-labelledby="verify-email-title">
        <label className={`${styles.field} ${styles.codeField}`}>
          <span>Código de verificação</span>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 5))}
            placeholder="00000"
            maxLength={5}
            pattern="[0-9]{5}"
            required
            autoFocus
          />
        </label>

        {error && <p className={styles.error} role="alert">{error}</p>}
        {message && <p className={styles.success} role="status">{message}</p>}

        <button type="submit" className={styles.submit} disabled={isSubmitting || code.length !== 5}>
          {isSubmitting ? "Verificando..." : "Confirmar e-mail"}
        </button>
        <button type="button" className={styles.secondarySubmit} onClick={handleResend} disabled={isResending}>
          {isResending ? "Enviando..." : "Reenviar código"}
        </button>
      </form>

      <p className={styles.footer}>E-mail incorreto? <Link to="/registrar">Refazer cadastro</Link></p>
    </FinanceShell>
  );
}

export default VerifyEmail;
