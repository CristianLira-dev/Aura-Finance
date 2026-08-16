import { useState } from "react";
import { FaArrowLeft } from "react-icons/fa";
import { Link, useLocation, useNavigate } from "react-router-dom";
import styles from "./Auth.module.css";
import { getApiBase } from "../lib/apiBase";

function Register() {
  const navigate = useNavigate();
  const location = useLocation();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("As senhas devem ser iguais.");
      return;
    }

    try {
      const API_BASE = getApiBase();
      const response = await fetch(API_BASE + "/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Erro ao registrar usuário.");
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
      <section className={styles.card} aria-labelledby="register-title">
        <div className={styles.brand}>
          <span className={styles.mark}>A</span>
          Aura Finance
        </div>
        <h1 id="register-title" className={styles.title}>Criar conta</h1>
        <p className={styles.description}>Comece a organizar suas decisões financeiras em um só lugar.</p>
        <form onSubmit={handleSubmit} className={styles.form}>
          <label className={styles.field}>
            Nome
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          </label>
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
          <label className={styles.field}>
            Confirmar senha
            <input
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
            />
          </label>
          {error && <p className={styles.error}>{error}</p>}
          <button type="submit" className={styles.submit}>Criar conta</button>
        </form>
        <p className={styles.footer}>
          Já tem conta? <Link to="/login">Entrar</Link>
        </p>
      </section>
    </main>
  );
}

export default Register;
