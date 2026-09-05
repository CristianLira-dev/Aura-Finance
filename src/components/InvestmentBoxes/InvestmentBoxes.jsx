import { useRef, useState } from "react";
import { FaPlus, FaPiggyBank } from "react-icons/fa";
import styles from "./InvestmentBoxes.module.css";
import CustomSelect from "../CustomSelect/CustomSelect";
import CurrencyInput from "../CurrencyInput/CurrencyInput";
import { usePrivacy } from "../Privacy/PrivacyContext";
import AnimatedNumber from "../AnimatedNumber/AnimatedNumber";
import { createIdempotencyKey } from "../../lib/idempotency";

const currency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const cdiOptions = [
  { value: 100, label: "100% do CDI" },
  { value: 110, label: "110% do CDI" },
  { value: 120, label: "120% do CDI" },
  { value: 130, label: "130% do CDI" },
];

function InvestmentBoxes({ boxes, availableBalance, onCreateBox, onTransfer }) {
  const { isPrivate, privacyMask } = usePrivacy();
  const [boxName, setBoxName] = useState("");
  const [cdiPercent, setCdiPercent] = useState(100);
  const [selectedBoxId, setSelectedBoxId] = useState("");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const mutationLockRef = useRef(false);

  const boxOptions = [
    { value: "", label: "Selecione uma caixinha", disabled: true },
    ...boxes.map((box) => ({ value: box.id, label: box.name })),
  ];

  const handleCreate = async (event) => {
    event.preventDefault();
    if (mutationLockRef.current) return;
    const name = boxName.trim();
    if (!name) return;
    if (!Number.isFinite(cdiPercent) || cdiPercent <= 0) {
      setError("Informe uma porcentagem válida do CDI.");
      return;
    }

    mutationLockRef.current = true;
    setIsSubmitting(true);
    try {
      await onCreateBox({ name, cdiPercent }, { idempotencyKey: createIdempotencyKey("investment-box") });
      setBoxName("");
      setCdiPercent(100);
      setError("");
    } catch (requestError) {
      setError(requestError?.message || "Não foi possível criar a caixinha.");
    } finally {
      mutationLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleTransfer = async (event) => {
    event.preventDefault();
    if (mutationLockRef.current) return;
    const value = Number(amount);
    if (!selectedBoxId || !Number.isFinite(value) || value <= 0) {
      setError("Selecione uma caixinha e informe um valor maior que zero.");
      return;
    }

    mutationLockRef.current = true;
    setIsSubmitting(true);
    try {
      const result = await onTransfer({ boxId: selectedBoxId, amount: value }, { idempotencyKey: createIdempotencyKey("investment-transfer") });
      if (result?.error) {
        setError(result.error);
        return;
      }
      setAmount("");
      setError("");
    } catch (requestError) {
      setError(requestError?.message || "Não foi possível transferir para a caixinha.");
    } finally {
      mutationLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  const animatedCurrency = (value) => (
    <AnimatedNumber value={value} duration={2000} formatter={(current) => currency.format(current)} />
  );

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
          <strong>{isPrivate ? privacyMask : animatedCurrency(availableBalance)}</strong>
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
          <label id="box-cdi-label">Porcentagem do CDI</label>
          <CustomSelect
            id="box-cdi"
            ariaLabelledBy="box-cdi-label"
            value={cdiPercent}
            onChange={(value) => setCdiPercent(Number(value))}
            options={cdiOptions}
          />
          {error && <p className={styles.error}>{error}</p>}
          <button type="submit" aria-label="Criar caixinha" disabled={isSubmitting}>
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
                    <p><AnimatedNumber value={box.cdiPercent} duration={2000} round suffix="% do CDI" /></p>
                  </div>
                  <strong>{isPrivate ? privacyMask : animatedCurrency(box.amount)}</strong>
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
          <label id="box-select-label">Destino</label>
          <CustomSelect
            id="box-select"
            ariaLabelledBy="box-select-label"
            value={selectedBoxId}
            onChange={setSelectedBoxId}
            options={boxOptions}
            disabled={!boxes.length}
          />
          <label htmlFor="transfer-amount">Valor (R$)</label>
          <CurrencyInput
            id="transfer-amount"
            value={amount}
            onValueChange={setAmount}
            placeholder="R$ 0,00"
            disabled={!boxes.length}
          />
          {error && <p className={styles.error}>{error}</p>}
          <button type="submit" disabled={!boxes.length || isSubmitting}>Transferir</button>
        </form>
      </div>
    </section>
  );
}

export default InvestmentBoxes;
