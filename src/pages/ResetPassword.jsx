import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import FinanceShell from "../components/FinanceShell/FinanceShell";
import { getApiBase } from "../lib/apiBase";
import styles from "./Auth.module.css";
import { translateErrorMessage } from "../lib/errorMessages";


function ResetPassword() {
  const location = useLocation();
  const navigate = useNavigate();
  const params = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const email = params.get("email_client") || "";
  const tokenHash = params.get("token_hash") || "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (password !== confirmPassword) {
      setError("As senhas devem ser iguais.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`${getApiBase()}/api/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email_client: email, token_hash: tokenHash, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(translateErrorMessage(data.error, "Não foi possível redefinir a senha."));
        return;
      }
      setMessage(data.message || "Senha redefinida com sucesso.");
      window.setTimeout(() => navigate("/login", { replace: true }), 900);
    } catch {
      setError("Não foi possível conectar ao servidor. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const invalidLink = !email || !tokenHash;

  return (
    <FinanceShell
      visualMode="login"
      compact
      topActionLabel="Entrar"
      topActionTo="/login"
      topActionIcon="left"
    >
      <div className={styles.formIntro}>
        <p className={styles.formEyebrow}>NOVA SENHA</p>
        <h1 id="reset-password-title" className={styles.title}>Redefina sua senha</h1>
        <p className={styles.description}>Crie uma nova senha para voltar a acessar sua conta com segurança.</p>
      </div>

      {invalidLink ? (
        <>
          <p className={styles.error} role="alert">O link de recuperação está incompleto ou inválido.</p>
          <p className={styles.footer}><Link to="/forgot-password">Solicitar novo link</Link></p>
        </>
      ) : (
        <form onSubmit={handleSubmit} className={styles.form} aria-labelledby="reset-password-title">
          <label className={styles.field}>
            <span>Nova senha</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Crie uma senha segura"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              required
              autoFocus
            />
          </label>
          <label className={styles.field}>
            <span>Confirmar nova senha</span>
            <input
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Repita sua senha"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              required
            />
          </label>

          {error && <p className={styles.error} role="alert">{error}</p>}
          {message && <p className={styles.success} role="status">{message}</p>}

          <button type="submit" className={styles.submit} disabled={isSubmitting}>
            {isSubmitting ? "Salvando..." : "Redefinir senha"}
          </button>
        </form>
      )}
    </FinanceShell>
  );
}

export default ResetPassword;
