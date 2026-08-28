import { useState } from "react";
import { Link } from "react-router-dom";
import FinanceShell from "../components/FinanceShell/FinanceShell";
import { getApiBase } from "../lib/apiBase";
import styles from "./Auth.module.css";
import { translateErrorMessage } from "../lib/errorMessages";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setIsSubmitting(true);

    try {
      const response = await fetch(`${getApiBase()}/api/auth/request-password-reset`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(translateErrorMessage(data.error, "Não foi possível solicitar a recuperação."));
        return;
      }
      setMessage(data.message || "Se o e-mail estiver cadastrado, enviaremos as instruções de recuperação.");
    } catch {
      setError("Não foi possível conectar ao servidor. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <FinanceShell
      visualMode="login"
      compact
      topActionLabel="Voltar"
      topActionTo="/login"
      topActionIcon="left"
    >
      <div className={styles.formIntro}>
        <p className={styles.formEyebrow}>RECUPERAÇÃO DE ACESSO</p>
        <h1 id="forgot-password-title" className={styles.title}>Esqueceu sua senha?</h1>
        <p className={styles.description}>Informe seu e-mail e enviaremos um link seguro para criar uma nova senha.</p>
      </div>

      <form onSubmit={handleSubmit} className={styles.form} aria-labelledby="forgot-password-title">
        <label className={styles.field}>
          <span>E-mail</span>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="voce@exemplo.com"
            autoComplete="email"
            required
            autoFocus
          />
        </label>

        {error && <p className={styles.error} role="alert">{error}</p>}
        {message && <p className={styles.success} role="status">{message}</p>}

        <button type="submit" className={styles.submit} disabled={isSubmitting}>
          {isSubmitting ? "Enviando..." : "Enviar link de recuperação"}
        </button>
      </form>

      <p className={styles.footer}><Link to="/login">Voltar para o login</Link></p>
    </FinanceShell>
  );
}

export default ForgotPassword;
