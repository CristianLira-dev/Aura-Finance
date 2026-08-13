import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

function Register() {
  const navigate = useNavigate();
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
      const API_BASE = import.meta.env.VITE_API_URL || "";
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
      navigate("/");
    } catch (error) {
      setError("Erro ao conectar com o servidor.");
    }
  };

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "24px" }}>
      <div style={{ width: "100%", maxWidth: "420px", background: "#0b223d", padding: "32px", borderRadius: "24px", boxShadow: "0 20px 50px rgba(0,0,0,0.35)" }}>
        <h1 style={{ margin: 0, marginBottom: "16px", color: "#eaf2ff" }}>Registrar</h1>
        <p style={{ margin: "0 0 24px", color: "#9eb7d6" }}>Crie sua conta Aura Finance.</p>
        <form onSubmit={handleSubmit} style={{ display: "grid", gap: "16px" }}>
          <label style={{ color: "#b9cce3" }}>
            Nome
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              style={{ width: "100%", marginTop: "8px", padding: "12px 14px", borderRadius: "12px", border: "1px solid #28547c", background: "#081b31", color: "#edf7ff" }}
            />
          </label>
          <label style={{ color: "#b9cce3" }}>
            Email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              style={{ width: "100%", marginTop: "8px", padding: "12px 14px", borderRadius: "12px", border: "1px solid #28547c", background: "#081b31", color: "#edf7ff" }}
            />
          </label>
          <label style={{ color: "#b9cce3" }}>
            Senha
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              style={{ width: "100%", marginTop: "8px", padding: "12px 14px", borderRadius: "12px", border: "1px solid #28547c", background: "#081b31", color: "#edf7ff" }}
            />
          </label>
          <label style={{ color: "#b9cce3" }}>
            Confirmar senha
            <input
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
              style={{ width: "100%", marginTop: "8px", padding: "12px 14px", borderRadius: "12px", border: "1px solid #28547c", background: "#081b31", color: "#edf7ff" }}
            />
          </label>
          {error && <p style={{ color: "#ff9dae", margin: 0 }}>{error}</p>}
          <button type="submit" style={{ width: "100%", padding: "14px", border: "none", borderRadius: "12px", background: "#5ce0ff", color: "#041321", fontWeight: 700 }}>Registrar</button>
        </form>
        <p style={{ marginTop: "20px", color: "#9eb7d6" }}>
          Já tem conta? <Link to="/login" style={{ color: "#5ce0ff" }}>Entrar</Link>
        </p>
      </div>
    </main>
  );
}

export default Register;
