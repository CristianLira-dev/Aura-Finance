import { useState } from "react";
import { FaPlus, FaPiggyBank } from "react-icons/fa";
import styles from "./InvestmentBoxes.module.css";

const currency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

function InvestmentBoxes({ boxes, availableBalance, onCreateBox, onTransfer }) {
  const [boxName, setBoxName] = useState("");
  const [cdiPercent, setCdiPercent] = useState(100);
  const [selectedBoxId, setSelectedBoxId] = useState("");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");

  const handleCreate = (event) => {
    event.preventDefault();
    const name = boxName.trim();
    if (!name) return;
    if (!Number.isFinite(cdiPercent) || cdiPercent <= 0) {
      setError("Informe uma porcentagem válida do CDI.");
      return;
    }

    onCreateBox({ name, cdiPercent });
    setBoxName("");
    setCdiPercent(100);
    setError("");
  };

  const handleTransfer = (event) => {
    event.preventDefault();
    const value = Number(amount);
    if (!selectedBoxId || !Number.isFinite(value) || value <= 0) {
      setError("Selecione uma caixinha e informe um valor maior que zero.");
      return;
    }

    const result = onTransfer({ boxId: selectedBoxId, amount: value });
    if (result.error) {
      setError(result.error);
      return;
    }

    setAmount("");
    setError("");
  };

  return (
    <section className={styles.content}>
      <div className={styles.heading}>
        <p>Investimentos</p>
        <h1>Caixinhas de investimento</h1>
        <span>
          Organize objetivos e transfira valores diretamente do seu saldo.
        </span>
      </div>

      <div className={styles.topGrid}>
        <div className={styles.balanceCard}>
          <span>Saldo disponível para transferir</span>
          <strong>{currency.format(availableBalance)}</strong>
          <small>Valores em caixinhas não são despesas.</small>
        </div>
        <form className={styles.formCard} onSubmit={handleCreate}>
          <label htmlFor="box-name">Criar nova caixinha</label>
          <input
            id="box-name"
            value={boxName}
            onChange={(event) => setBoxName(event.target.value)}
            placeholder="Ex.: Reserva de emergência"
            maxLength="60"
          />
          <label htmlFor="box-cdi">Porcentagem do CDI</label>
          <select
            id="box-cdi"
            value={cdiPercent}
            onChange={(event) => setCdiPercent(Number(event.target.value))}
          >
            <option value={100}>100% do CDI</option>
            <option value={110}>110% do CDI</option>
            <option value={120}>120% do CDI</option>
            <option value={130}>130% do CDI</option>
          </select>
          {error && <p className={styles.error}>{error}</p>}
          <button type="submit" aria-label="Criar caixinha">
            <FaPlus /> Criar
          </button>
        </form>
      </div>

      <div className={styles.layout}>
        <div className={styles.boxesCard}>
          <h2>Suas caixinhas</h2>
          {boxes.length ? (
            <div className={styles.boxList}>
              {boxes.map((box) => (
                <article className={styles.box} key={box.id}>
                  <span className={styles.icon}><FaPiggyBank /></span>
                  <div>
                    <h3>{box.name}</h3>
                    <p>{box.cdiPercent}% do CDI</p>
                  </div>
                  <strong>{currency.format(box.amount)}</strong>
                </article>
              ))}
            </div>
          ) : (
            <p className={styles.empty}>Crie uma caixinha para começar a investir.</p>
          )}
        </div>

        <form className={styles.transferCard} onSubmit={handleTransfer}>
          <p>Movimentação</p>
          <h2>Transferir para caixinha</h2>
          <label htmlFor="box-select">Destino</label>
          <select
            id="box-select"
            value={selectedBoxId}
            onChange={(event) => setSelectedBoxId(event.target.value)}
            disabled={!boxes.length}
          >
            <option value="">Selecione uma caixinha</option>
            {boxes.map((box) => <option key={box.id} value={box.id}>{box.name}</option>)}
          </select>
          <label htmlFor="transfer-amount">Valor (R$)</label>
          <input
            id="transfer-amount"
            type="number"
            min="0.01"
            step="0.01"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder="0,00"
            disabled={!boxes.length}
          />
          {error && <p className={styles.error}>{error}</p>}
          <button type="submit" disabled={!boxes.length}>Transferir</button>
        </form>
      </div>
    </section>
  );
}

export default InvestmentBoxes;
