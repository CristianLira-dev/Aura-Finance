import { useState } from "react";
import { MdClose } from "react-icons/md";
import styles from "./TransactionModal.module.css";

const getToday = () => new Date().toISOString().split("T")[0];

function TransactionModal({ isOpen, onClose, onAddTransaction }) {
  const [mode, setMode] = useState("manual");
  const [type, setType] = useState("expense");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [date, setDate] = useState(getToday());
  const [aiDescription, setAiDescription] = useState("");
  const [isLoadingAi, setIsLoadingAi] = useState(false);
  const [aiError, setAiError] = useState("");

  const resetForm = () => {
    setType("expense");
    setAmount("");
    setDescription("");
    setCategory("");
    setDate(getToday());
    setAiDescription("");
    setAiError("");
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleAiSubmit = async (event) => {
    event.preventDefault();
    if (!aiDescription.trim()) {
      setAiError("Descreva a transação para a IA.");
      return;
    }

    setIsLoadingAi(true);
    setAiError("");

    try {
      const response = await fetch("/api/transactions/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: aiDescription }),
      });
      const transaction = await response.json();

      if (!response.ok) throw new Error(transaction.error);

      setType(transaction.type);
      setAmount(String(transaction.amount));
      setDescription(transaction.description);
      setCategory(transaction.category);
      setDate(transaction.date);
      setMode("manual");
    } catch (error) {
      setAiError(error.message || "Não foi possível usar a IA agora.");
    } finally {
      setIsLoadingAi(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!amount || !description || !category) {
      alert("Preencha todos os campos!");
      return;
    }

    onAddTransaction({
      id: Date.now(),
      type,
      amount: Number(amount),
      description,
      category,
      date,
    });
    handleClose();
  };

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} role="presentation">
      <div
        className={styles.content}
        role="dialog"
        aria-modal="true"
        aria-labelledby="transaction-title"
      >
        <div className={styles.header}>
          <h3 id="transaction-title">Nova transação</h3>
          <button
            className={styles.closeButton}
            onClick={handleClose}
            aria-label="Fechar"
          >
            <MdClose />
          </button>
        </div>

        <div className={styles.modeSelector}>
          <button
            className={mode === "manual" ? styles.activeMode : ""}
            type="button"
            onClick={() => setMode("manual")}
          >
            Manual
          </button>
          <button
            className={mode === "ai" ? styles.activeMode : ""}
            type="button"
            onClick={() => setMode("ai")}
          >
            ✨ Adicionar com IA
          </button>
        </div>

        {mode === "ai" ? (
          <form onSubmit={handleAiSubmit}>
            <div className={styles.formGroup}>
              <label htmlFor="ai-description">Descreva o lançamento</label>
              <textarea
                id="ai-description"
                value={aiDescription}
                onChange={(event) => setAiDescription(event.target.value)}
                placeholder="Ex.: Recebi R$ 2.500 de salário hoje"
                rows="4"
              />
            </div>
            {aiError && <p className={styles.error}>{aiError}</p>}
            <button
              type="submit"
              className={styles.submitButton}
              disabled={isLoadingAi}
            >
              {isLoadingAi ? "Interpretando..." : "Preencher com IA"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className={styles.formGroup}>
              <label htmlFor="transaction-type">Tipo</label>
              <select
                id="transaction-type"
                value={type}
                onChange={(event) => setType(event.target.value)}
              >
                <option value="expense">Despesa</option>
                <option value="invest">Investimento</option>
                <option value="income">Receita</option>
              </select>
            </div>
            <div className={styles.formGroup}>
              <label htmlFor="transaction-amount">Valor (R$)</label>
              <input
                id="transaction-amount"
                type="number"
                step="0.01"
                min="0"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="0,00"
              />
            </div>
            <div className={styles.formGroup}>
              <label htmlFor="transaction-description">Descrição</label>
              <input
                id="transaction-description"
                type="text"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Ex.: Aluguel"
              />
            </div>
            <div className={styles.formGroup}>
              <label htmlFor="transaction-category">Categoria</label>
              <input
                id="transaction-category"
                type="text"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                placeholder="Ex.: Moradia"
              />
            </div>
            <div className={styles.formGroup}>
              <label htmlFor="transaction-date">Data</label>
              <input
                id="transaction-date"
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
              />
            </div>
            <button type="submit" className={styles.submitButton}>
              Adicionar
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default TransactionModal;
