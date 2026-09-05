import { useState } from "react";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { Link, useLocation, useNavigate } from "react-router-dom";
import FinanceShell from "../components/FinanceShell/FinanceShell";
import { getApiBase } from "../lib/apiBase";
import { inspectJwtAccessToken, storeAuthSession } from "../lib/authToken";
import styles from "./Auth.module.css";
import { translateErrorMessage } from "../lib/errorMessages";

function Register() {
  const navigate = useNavigate();
  const location = useLocation();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("As senhas devem ser iguais.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(getApiBase() + "/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(translateErrorMessage(data.error, "Não foi possível criar sua conta."));
        return;
      }

      if (data.requiresEmailVerification) {
        localStorage.setItem("authEmail", email);
        navigate(`/verify-email?email_client=${encodeURIComponent(email)}&purpose=signup`, { replace: true });
        return;
      }

      const inspection = inspectJwtAccessToken(data.token, { minValiditySeconds: 60 });
      if (!inspection.valid) {
        setError("A conta foi criada, mas a sessão retornada é inválida. Entre pela tela de login.");
        return;
      }

      storeAuthSession({ token: inspection.token, name: data.name, email });
      navigate(location.state?.from?.pathname || "/aura", { replace: true });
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
      topActionLabel="Entrar"
      topActionTo="/login"
      topActionIcon="left"
      showBackAction={false}
      showTopActionIcon={false}
    >
      <div className={styles.formIntro}>
        <p className={styles.formEyebrow}>COMECE COM CLAREZA</p>
        <h1 id="register-title" className={styles.title}>Criar sua conta</h1>
        <p className={styles.description}>Uma base simples para organizar suas escolhas e construir mais tranquilidade financeira.</p>
      </div>

      <form onSubmit={handleSubmit} className={styles.form} aria-labelledby="register-title">
        <label className={styles.field}>
          <span>Nome</span>
          <input
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Como podemos chamar você?"
            autoComplete="name"
            required
          />
        </label>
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
              placeholder="Crie uma senha segura"
              autoComplete="new-password"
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
        <label className={styles.field}>
          <span>Confirmar senha</span>
          <span className={styles.passwordShell}>
            <input
              type={showConfirmPassword ? "text" : "password"}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Repita sua senha"
              autoComplete="new-password"
              required
            />
            <button
              type="button"
              className={styles.passwordToggle}
              onClick={() => setShowConfirmPassword((visible) => !visible)}
              aria-label={showConfirmPassword ? "Ocultar confirmação de senha" : "Mostrar confirmação de senha"}
              title={showConfirmPassword ? "Ocultar confirmação de senha" : "Mostrar confirmação de senha"}
            >
              {showConfirmPassword ? <FaEyeSlash aria-hidden="true" /> : <FaEye aria-hidden="true" />}
            </button>
          </span>
        </label>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <button type="submit" className={styles.submit} disabled={isSubmitting}>
          {isSubmitting ? "Criando conta..." : "Criar conta"}
        </button>
      </form>
      <p className={styles.footer}>Já tem uma conta? <Link to="/login">Entrar</Link></p>
    </FinanceShell>
  );
}

export default Register;
