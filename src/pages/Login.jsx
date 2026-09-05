import { useState } from "react";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { Link, useLocation, useNavigate } from "react-router-dom";
import FinanceShell from "../components/FinanceShell/FinanceShell";
import { useFeedback } from "../components/Feedback/FeedbackContext";
import { getApiBase } from "../lib/apiBase";
import { translateErrorMessage } from "../lib/errorMessages";
import { processScheduledTransactionsOnLogin } from "../lib/scheduledProcessing";
import styles from "./Auth.module.css";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { notify } = useFeedback();
  const [email, setEmail] = useState(() => localStorage.getItem("authEmail") || "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const apiBase = getApiBase();
      const response = await fetch(apiBase + "/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();

      if (response.status === 428 && data.requiresEmailVerification) {
        try {
          if (data.pendingToken) sessionStorage.setItem("authPendingVerificationToken", data.pendingToken);
          sessionStorage.setItem("authPendingVerificationName", data.name || email);
          sessionStorage.setItem("authPendingVerificationEmail", email);
        } catch {
          // O fluxo continua disponível; o usuário poderá repetir o login se o armazenamento estiver bloqueado.
        }
        localStorage.setItem("authEmail", email);
        navigate(`/verify-email?email_client=${encodeURIComponent(email)}&purpose=periodic&return_to=/aura`, { replace: true });
        return;
      }

      if (!response.ok) {
        setError(translateErrorMessage(data.error, "Não foi possível entrar na sua conta."));
        return;
      }

      let scheduledSummary;
      try {
        scheduledSummary = await processScheduledTransactionsOnLogin({
          apiBase,
          token: data.token,
        });
      } catch (processingError) {
        setError(translateErrorMessage(
          processingError,
          "Seu acesso foi validado, mas não foi possível atualizar os lançamentos programados. Tente entrar novamente.",
        ));
        return;
      }

      localStorage.setItem("authToken", data.token);
      localStorage.setItem("authName", data.name);
      localStorage.setItem("authEmail", email);

      if (scheduledSummary.processed > 0) {
        const movements = [];
        if (scheduledSummary.expenses > 0) movements.push(`${scheduledSummary.expenses} despesa(s)`);
        if (scheduledSummary.incomes > 0) movements.push(`${scheduledSummary.incomes} receita(s)`);
        notify({
          title: "Lançamentos programados atualizados",
          message: `${movements.join(" e ")} foram processadas até a data de hoje.`,
          variant: "success",
        });
      }

      if (scheduledSummary.remindersCreated > 0) {
        notify({
          title: "Lembretes mensais disponíveis",
          message: `${scheduledSummary.remindersCreated} despesa(s) sem data fixa aguardam sua baixa manual e ainda não afetam o saldo.`,
          variant: "info",
        });
      }

      navigate(location.state?.from?.pathname || "/aura", { replace: true });
    } catch {
      setError("Não foi possível conectar ao servidor. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = () => {
    navigate("/forgot-password");
  };

  return (
    <FinanceShell
      visualMode="login"
      compact
      topActionLabel="Criar conta"
      topActionTo="/registrar"
      showBackAction={false}
      showTopActionIcon={false}
    >
      <div className={styles.formIntro}>
        <p className={styles.formEyebrow}>ACESSO SEGURO</p>
        <h1 id="login-title" className={styles.title}>Bem-vindo de volta</h1>
        <p className={styles.description}>Entre para acompanhar suas escolhas financeiras com mais clareza e intenção.</p>
      </div>

      <form onSubmit={handleSubmit} className={styles.form} aria-labelledby="login-title">
        <label className={styles.field}>
          <span>E-mail</span>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="voce@exemplo.com"
            autoComplete="email"
            required
          />
        </label>
        <label className={styles.field}>
          <span>Senha</span>
          <span className={styles.passwordShell}>
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Digite sua senha"
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              className={styles.passwordToggle}
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
              title={showPassword ? "Ocultar senha" : "Mostrar senha"}
            >
              {showPassword ? <FaEyeSlash aria-hidden="true" /> : <FaEye aria-hidden="true" />}
            </button>
          </span>
        </label>
        <div className={styles.formMeta}>
          <span className={styles.secureHint}>Seus dados ficam sob seu controle.</span>
          <button type="button" className={styles.textAction} onClick={handleForgotPassword}>Esqueci minha senha</button>
        </div>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <button type="submit" className={styles.submit} disabled={isSubmitting}>
          {isSubmitting ? "Entrando..." : "Entrar na conta"}
        </button>
      </form>
      <p className={styles.footer}>Ainda não tem uma conta? <Link to="/registrar">Criar conta</Link></p>
    </FinanceShell>
  );
}

export default Login;
