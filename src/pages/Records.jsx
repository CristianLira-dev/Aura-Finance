import { useState } from "react";
import { useNavigate } from "react-router-dom";
import FinanceShell from "../components/FinanceShell/FinanceShell";
import { useFeedback } from "../components/Feedback/FeedbackContext";
import CategoryCombobox from "../components/CategoryCombobox/CategoryCombobox";
import CurrencyInput from "../components/CurrencyInput/CurrencyInput";
import DatePicker from "../components/DatePicker/DatePicker";
import { getApiBase } from "../lib/apiBase";
import styles from "./Auth.module.css";
import { translateErrorMessage } from "../lib/errorMessages";

const getToday = () => new Date().toISOString().split("T")[0];

const typeOptions = [
  { value: "income", label: "Receita" },
  { value: "expense", label: "Despesa" },
  { value: "investment", label: "Investimento" },
];

function Records() {
  const navigate = useNavigate();
  const { notify } = useFeedback();
  const [type, setType] = useState("expense");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [date, setDate] = useState(getToday());
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleTypeChange = (nextType) => {
    setType(nextType);
    setCategory("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!description.trim() || !amount || !category.trim() || !date) {
      setError("Preencha descrição, valor, categoria e data para salvar o registro.");
      return;
    }

    const token = localStorage.getItem("authToken");
    if (!token) {
      navigate("/login", { replace: true, state: { from: { pathname: "/registros" } } });
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(getApiBase() + "/api/transactions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          type,
          amount: Number(amount),
          description: description.trim(),
          category: category.trim(),
          date,
          notes: notes.trim() || null,
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(translateErrorMessage(data.error, "Não foi possível salvar o registro."));
        return;
      }

      notify({
        title: "Registro salvo",
        message: "A movimentação foi adicionada ao seu histórico.",
        variant: "success",
      });
      navigate("/aura", { replace: true });
    } catch {
      setError("Não foi possível conectar ao servidor. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <FinanceShell
      visualMode="records"
      topActionLabel="Cancelar"
      topActionTo="/aura"
      topActionIcon="left"
    >
      <div className={styles.formIntro}>
        <p className={styles.formEyebrow}>REGISTRO MANUAL</p>
        <h1 id="records-title" className={styles.title}>Novo registro</h1>
        <p className={styles.description}>Dê contexto à sua movimentação e mantenha seu plano financeiro atualizado.</p>
      </div>

      <form onSubmit={handleSubmit} className={`${styles.form} ${styles.recordForm}`} aria-labelledby="records-title">
        <div className={styles.typeToggle} role="tablist" aria-label="Tipo do registro">
          {typeOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={type === option.value}
              className={type === option.value ? styles.typeButtonActive : styles.typeButton}
              onClick={() => handleTypeChange(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>

        <label className={styles.field}>
          <span>Descrição</span>
          <input
            type="text"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Ex.: Mercado do mês"
            maxLength={300}
            required
          />
        </label>

        <div className={styles.formGrid}>
          <div className={styles.field}>
            <label htmlFor="record-amount">Valor</label>
            <CurrencyInput
              id="record-amount"
              value={amount}
              onValueChange={setAmount}
              placeholder="R$ 0,00"
            />
          </div>
          <div className={styles.field}>
            <label id="record-date-label" htmlFor="record-date">Data</label>
            <DatePicker
              id="record-date"
              value={date}
              onChange={setDate}
              ariaLabelledBy="record-date-label"
            />
          </div>
        </div>

        <div className={styles.field}>
          <label id="record-category-label" htmlFor="record-category">Categoria</label>
          <CategoryCombobox
            id="record-category"
            ariaLabelledBy="record-category-label"
            type={type}
            value={category}
            onChange={setCategory}
          />
        </div>

        <label className={styles.field}>
          <span>Observações <em>(opcional)</em></span>
          <textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Adicione um contexto para lembrar depois"
            maxLength={500}
            rows={3}
          />
        </label>

        {error && <p className={styles.error} role="alert">{error}</p>}
        <button type="submit" className={styles.submit} disabled={isSubmitting}>
          {isSubmitting ? "Salvando..." : "Salvar registro"}
        </button>
      </form>
    </FinanceShell>
  );
}

export default Records;
