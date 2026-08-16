import { useState } from "react";
import { FaArrowLeft } from "react-icons/fa";
import { Link, useLocation, useNavigate } from "react-router-dom";
import styles from "./Auth.module.css";
import { getApiBase } from "../lib/apiBase";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    try {
      const API_BASE = getApiBase();
      const response = await fetch(API_BASE + "/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Erro ao fazer login.");
        return;
      }

      localStorage.setItem("authToken", data.token);
      localStorage.setItem("authName", data.name);
      localStorage.setItem("authEmail", email);
      navigate(location.state?.from?.pathname || "/aura", { replace: true });
    } catch {
      setError("Erro ao conectar com o servidor.");
    }
  };

  return (
    <main className={styles.page}>
      <div className={styles.contentBackLink}>
        <Link to="/" className={styles.backLink}>
          <FaArrowLeft aria-hidden="true" />
          Voltar
        </Link>
      </div>
      <section className={styles.card} aria-labelledby="login-title">
        <div className={styles.brand}>
          <span className={styles.mark}>A</span>
          Aura Finance
        </div>
        <h1 id="login-title" className={styles.title}>Entrar</h1>
        <p className={styles.description}>Acesse sua conta e acompanhe sua vida financeira com clareza.</p>
        <form onSubmit={handleSubmit} className={styles.form}>
          <label className={styles.field}>
            E-mail
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label className={styles.field}>
            Senha
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          {error && <p className={styles.error}>{error}</p>}
          <button type="submit" className={styles.submit}>Entrar</button>
        </form>
        <p className={styles.footer}>
          Não tem uma conta? <Link to="/registrar">Criar conta</Link>
        </p>
      </section>
    </main>
  );
}

export default Login;
