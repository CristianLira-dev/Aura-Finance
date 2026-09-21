import { useCallback, useEffect, useRef, useState } from "react";
import { MdClose } from "react-icons/md";
import styles from "./TransactionModal.module.css";
import { useFeedback } from "../Feedback/FeedbackContext";
import CustomSelect from "../CustomSelect/CustomSelect";
import CurrencyInput from "../CurrencyInput/CurrencyInput";
import CategoryCombobox from "../CategoryCombobox/CategoryCombobox";
import { getApiBase } from "../../lib/apiBase";
import { createIdempotencyKey } from "../../lib/idempotency";
import DatePicker from "../DatePicker/DatePicker";
import { translateErrorMessage } from "../../lib/errorMessages";
import { SCHEDULE_MODE } from "../../lib/transactions";

const padDatePart = (value) => String(value).padStart(2, "0");
const getToday = () => {
  const now = new Date();
  return `${now.getFullYear()}-${padDatePart(now.getMonth() + 1)}-${padDatePart(now.getDate())}`;
};
const getCurrentMonth = () => getToday().slice(0, 7);

const addMonthsToDate = (value, amount = 1) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return value;
  const [year, month, day] = value.split("-").map(Number);
  const firstDay = new Date(year, month - 1 + amount, 1);
  const lastDay = new Date(firstDay.getFullYear(), firstDay.getMonth() + 1, 0).getDate();
  return `${firstDay.getFullYear()}-${padDatePart(firstDay.getMonth() + 1)}-${padDatePart(Math.min(day, lastDay))}`;
};

const formatDatePtBr = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return value || "—";
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
};

const formatReferenceMonthPtBr = (value) => {
  if (!/^\d{4}-\d{2}$/.test(value || "")) return value || "—";
  const [year, month] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(Date.UTC(year, month - 1, 1)));
};

const transactionTypeOptions = [
  { value: "expense", label: "Despesa" },
  { value: "income", label: "Receita" },
  { value: "investment", label: "Investimento" },
];

const scheduleTypeOptions = [
  { value: "none", label: "Registrar agora" },
  { value: "scheduled", label: "Programar lançamento" },
];

const recurrenceOptions = [
  { value: "one-time", label: "Uma vez" },
  { value: "monthly", label: "Mensal" },
];

function TransactionModal({
  isOpen,
  onClose,
  onAddTransaction,
  onAddScheduledTransaction,
  onUpdateTransaction,
  onUpdateScheduledTransaction,
  transaction = null,
  allowScheduling = true,
  initialType = "expense",
}) {
  const { notify } = useFeedback();
  const [mode, setMode] = useState("manual");
  const [type, setType] = useState("expense");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [notes, setNotes] = useState("");
  const [date, setDate] = useState(getToday());
  const [scheduleType, setScheduleType] = useState("none");
  const [nextDate, setNextDate] = useState(getToday());
  const [recurrence, setRecurrence] = useState("one-time");
  const [noFixedDate, setNoFixedDate] = useState(false);
  const [referenceMonth, setReferenceMonth] = useState(getCurrentMonth());
  const [aiDescription, setAiDescription] = useState("");
  const [isLoadingAi, setIsLoadingAi] = useState(false);
  const [aiError, setAiError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submissionLockRef = useRef(false);
  const recurringSubmissionKeyRef = useRef("");

  const isEditing = Boolean(transaction);
  const isEditingScheduled = isEditing && Boolean(
    transaction?.nextDate
    || transaction?.nextReferenceMonth
    || transaction?.scheduleMode,
  );

  const resetForm = useCallback((nextType = initialType) => {
    setType(nextType);
    setAmount("");
    setDescription("");
    setCategory("");
    setNotes("");
    setDate(getToday());
    setScheduleType("none");
    setNextDate(getToday());
    setRecurrence("one-time");
    setNoFixedDate(false);
    setReferenceMonth(getCurrentMonth());
    setAiDescription("");
    setAiError("");
    recurringSubmissionKeyRef.current = "";
  }, [initialType]);

  useEffect(() => {
    if (!isOpen) return;

    if (transaction) {
      const flexibleSchedule = transaction.scheduleMode === SCHEDULE_MODE.FLEXIBLE_MONTH;
      setType(transaction.type || "expense");
      setAmount(transaction.amount ?? "");
      setDescription(transaction.description || "");
      setCategory(transaction.category || "");
      setNotes(transaction.notes || "");
      setDate(transaction.date || transaction.nextDate || getToday());
      setScheduleType(isEditingScheduled ? "scheduled" : "none");
      setNextDate(transaction.nextDate || getToday());
      setRecurrence(transaction.recurrence || "one-time");
      setNoFixedDate(flexibleSchedule);
      setReferenceMonth(transaction.nextReferenceMonth || transaction.referenceMonth || getCurrentMonth());
      setMode("manual");
      recurringSubmissionKeyRef.current = "";
      return;
    }

    resetForm(initialType);
  }, [initialType, isEditingScheduled, isOpen, resetForm, transaction]);

  useEffect(() => {
    if (type === "investment") setScheduleType("none");
    if (type !== "expense") setNoFixedDate(false);
  }, [type]);

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleAiSubmit = async (event) => {
    event.preventDefault();
    if (submissionLockRef.current) return;
    if (!aiDescription.trim()) {
      setAiError("Descreva a transação para a IA.");
      return;
    }

    submissionLockRef.current = true;
    setIsLoadingAi(true);
    setIsSubmitting(true);
    setAiError("");
    let parsedWithAi = false;

    try {
      const API_BASE = getApiBase();
      const token = localStorage.getItem("authToken");
      const response = await fetch(API_BASE + "/api/transactions/parse", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ description: aiDescription.trim() }),
      });
      const parsed = await response.json().catch(() => ({}));

      if (!response.ok) throw new Error(translateErrorMessage(parsed.error, "Não foi possível interpretar o lançamento."));
      if (typeof onAddTransaction !== "function") throw new Error("O salvamento automático não está disponível neste contexto.");

      const aiTransaction = {
        type: parsed.type,
        amount: Number(parsed.amount),
        description: parsed.description,
        category: parsed.category,
        notes: "",
        date: parsed.date,
      };
      parsedWithAi = true;
      setType(aiTransaction.type);
      setAmount(aiTransaction.amount);
      setDescription(aiTransaction.description);
      setCategory(aiTransaction.category);
      setDate(aiTransaction.date);
      setMode("manual");

      await onAddTransaction(aiTransaction, {
        idempotencyKey: createIdempotencyKey(`ai-transaction-${aiTransaction.type}`),
      });
      notify({
        title: "Registro salvo com IA",
        message: "A transação foi interpretada e registrada automaticamente.",
        variant: "success",
      });
      handleClose();
    } catch (error) {
      const title = parsedWithAi ? "A IA interpretou, mas não salvou" : "Não foi possível usar a IA";
      const fallback = parsedWithAi
        ? "Revise os dados e tente novamente."
        : "Não foi possível interpretar o lançamento.";
      const message = translateErrorMessage(error, fallback);
      handleClose();
      notify({ title, message, variant: "error" });
    } finally {
      submissionLockRef.current = false;
      setIsLoadingAi(false);
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submissionLockRef.current) return;
    if (!amount || !category) {
      notify({
        title: "Campos obrigatórios",
        message: "Informe o valor e a categoria para continuar.",
        variant: "warning",
      });
      return;
    }

    const today = getToday();
    const currentMonth = getCurrentMonth();
    const isScheduledFlow = isEditingScheduled || scheduleType !== "none";
    const isFlexibleScheduled = isScheduledFlow && type === "expense" && noFixedDate;

    if (isFlexibleScheduled && !referenceMonth) {
      notify({
        title: "Mês necessário",
        message: "Escolha o mês em que esse lembrete deve começar.",
        variant: "warning",
      });
      return;
    }

    if (isFlexibleScheduled && referenceMonth < currentMonth) {
      notify({
        title: "Mês não permitido",
        message: "Lembretes sem data fixa não podem começar em um mês que já passou.",
        variant: "warning",
      });
      return;
    }

    if (isScheduledFlow && !isFlexibleScheduled && !nextDate) {
      notify({
        title: "Data necessária",
        message: "Escolha uma data para o agendamento.",
        variant: "warning",
      });
      return;
    }

    if (isScheduledFlow && !isFlexibleScheduled && nextDate < today) {
      notify({
        title: "Data não permitida",
        message: "Contas programadas ou recorrentes não podem começar em uma data passada.",
        variant: "warning",
      });
      return;
    }

    const normalizedDescription = description.trim();
    const effectiveDescription = normalizedDescription || category || (type === "expense" ? "Despesa" : type === "investment" ? "Investimento" : "Receita");
    const isRecurringToday = isScheduledFlow
      && !isFlexibleScheduled
      && recurrence === "monthly"
      && nextDate === today;
    const scheduledNextDate = isRecurringToday ? addMonthsToDate(nextDate, 1) : nextDate;
    const idempotencyKey = isRecurringToday
      ? (recurringSubmissionKeyRef.current || (recurringSubmissionKeyRef.current = createIdempotencyKey(`recurring-${type}`)))
      : createIdempotencyKey(`transaction-${type}`);
    const scheduledPayload = isFlexibleScheduled
      ? {
          type: "expense",
          amount: Number(amount),
          description: effectiveDescription,
          category,
          nextDate: null,
          nextReferenceMonth: referenceMonth,
          scheduleMode: SCHEDULE_MODE.FLEXIBLE_MONTH,
          recurrence,
        }
      : {
          type,
          amount: Number(amount),
          description: effectiveDescription,
          category,
          nextDate: scheduledNextDate,
          nextReferenceMonth: null,
          scheduleMode: SCHEDULE_MODE.FIXED_DATE,
          recurrence,
        };

    submissionLockRef.current = true;
    setIsSubmitting(true);

    try {
      if (isEditing) {
        if (isEditingScheduled) {
          if (isRecurringToday) {
            await onAddTransaction?.({
              type,
              amount: Number(amount),
              description: effectiveDescription,
              category,
              notes: "Lançamento gerado automaticamente a partir de uma conta recorrente.",
              date: today,
            }, { idempotencyKey });
          }

          await onUpdateScheduledTransaction?.(transaction.id, scheduledPayload, { idempotencyKey });

          notify({
            title: isRecurringToday ? "Lançamento realizado" : "Agendamento atualizado",
            message: isFlexibleScheduled
              ? `O lembrete foi salvo sem data fixa. O próximo mês de referência é ${formatReferenceMonthPtBr(referenceMonth)}.`
              : isRecurringToday
                ? `O lançamento de hoje foi registrado. A próxima cobrança será em ${formatDatePtBr(scheduledNextDate)}.`
                : "O pagamento programado foi salvo com sucesso.",
            variant: "success",
          });
        } else {
          await onUpdateTransaction?.(transaction.id, {
            type,
            amount: Number(amount),
            description: effectiveDescription,
            category,
            notes,
            date,
          }, { idempotencyKey });
          notify({
            title: "Transação atualizada",
            message: "As alterações foram salvas com sucesso.",
            variant: "success",
          });
        }
        recurringSubmissionKeyRef.current = "";
        handleClose();
        return;
      }

      if (scheduleType === "none") {
        await onAddTransaction({
          type,
          amount: Number(amount),
          description: effectiveDescription,
          category,
          notes,
          date,
        }, { idempotencyKey });
        notify({
          title: "Transação salva",
          message: "O lançamento foi adicionado à sua lista.",
          variant: "success",
        });
        handleClose();
        return;
      }

      if (isRecurringToday) {
        await onAddTransaction?.({
          type,
          amount: Number(amount),
          description: effectiveDescription,
          category,
          notes: "Lançamento gerado automaticamente a partir de uma conta recorrente.",
          date: today,
        }, { idempotencyKey });
      }

      await onAddScheduledTransaction?.(scheduledPayload, { idempotencyKey });

      notify({
        title: isFlexibleScheduled
          ? "Lembrete criado"
          : isRecurringToday
            ? "Lançamento realizado e recorrência criada"
            : "Agendamento salvo",
        message: isFlexibleScheduled
          ? `A despesa de ${formatReferenceMonthPtBr(referenceMonth)} ficará pendente até você marcar como paga e não afeta o saldo antes disso.`
          : isRecurringToday
            ? `O lançamento de hoje foi registrado imediatamente. A próxima cobrança será em ${formatDatePtBr(scheduledNextDate)}.`
            : "O lançamento recorrente foi adicionado à sua agenda.",
        variant: "success",
      });
      recurringSubmissionKeyRef.current = "";
      handleClose();
    } catch (error) {
      const title = isEditing
        ? "Não foi possível atualizar"
        : scheduleType === "none"
          ? "Não foi possível salvar"
          : "Não foi possível agendar";
      const fallback = isEditing
        ? "Tente atualizar novamente."
        : scheduleType === "none"
          ? "Tente adicionar a transação novamente."
          : "Tente salvar o agendamento novamente.";
      const message = translateErrorMessage(error, fallback);
      handleClose();
      notify({ title, message, variant: "error" });
    } finally {
      submissionLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const scheduledFieldsVisible = allowScheduling && (isEditingScheduled || (!isEditing && scheduleType === "scheduled"));

  return (
    <div className={styles.overlay} role="presentation">
      <div
        className={styles.content}
        role="dialog"
        aria-modal="true"
        aria-labelledby="transaction-title"
      >
        <div className={styles.header}>
          <h3 id="transaction-title">{isEditing ? "Editar transação" : "Nova transação"}</h3>
          <button
            className={styles.closeButton}
            onClick={handleClose}
            aria-label="Fechar"
          >
            <MdClose />
          </button>
        </div>

        {!isEditing && (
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
              Adicionar com IA
            </button>
          </div>
        )}

        {mode === "ai" && !isEditing ? (
          <form onSubmit={handleAiSubmit}>
            <div className={styles.formGroup}>
              <label htmlFor="ai-description">Descreva o lançamento</label>
              <textarea
                id="ai-description"
                value={aiDescription}
                onChange={(event) => setAiDescription(event.target.value)}
                placeholder="Ex.: Recebi R$ 2.500 de salário hoje"
                maxLength={500}
                rows="4"
              />
              <p className={styles.aiHint}>A IA interpretará e salvará automaticamente após uma resposta válida.</p>
            </div>
            {aiError && <p className={styles.error}>{aiError}</p>}
            <button
              type="submit"
              className={styles.submitButton}
              disabled={isLoadingAi}
            >
              {isLoadingAi ? "Interpretando e salvando..." : "Interpretar e salvar com IA"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className={styles.formGroup}>
              <label id="transaction-type-label">Tipo</label>
              <CustomSelect
                id="transaction-type"
                ariaLabelledBy="transaction-type-label"
                value={type}
                onChange={setType}
                options={transactionTypeOptions}
              />
            </div>
            <div className={styles.formGroup}>
              <label htmlFor="transaction-amount">Valor (R$)</label>
              <CurrencyInput
                id="transaction-amount"
                value={amount}
                onValueChange={setAmount}
                placeholder="R$ 0,00"
              />
            </div>
            <div className={styles.formGroup}>
              <label id="transaction-category-label" htmlFor="transaction-category">Categoria</label>
              <CategoryCombobox
                id="transaction-category"
                ariaLabelledBy="transaction-category-label"
                type={type}
                value={category}
                onChange={setCategory}
              />
            </div>
            <div className={styles.formGroup}>
              <label htmlFor="transaction-description">Descrição (opcional)</label>
              <input
                id="transaction-description"
                type="text"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Ex.: Corte de cabelo, mensalidade da academia..."
                maxLength={300}
                autoComplete="off"
              />
            </div>
            {!isEditing && allowScheduling && (
              <div className={styles.formGroup}>
                <label id="transaction-schedule-label">Agendamento</label>
                <CustomSelect
                  id="transaction-schedule"
                  ariaLabelledBy="transaction-schedule-label"
                  value={scheduleType}
                  onChange={setScheduleType}
                  options={type === "investment" ? [scheduleTypeOptions[0]] : scheduleTypeOptions}
                />
              </div>
            )}
            {scheduledFieldsVisible ? (
              <>
                {type === "expense" ? (
                  <label className={styles.flexibleToggle} htmlFor="transaction-no-fixed-date">
                    <input
                      id="transaction-no-fixed-date"
                      type="checkbox"
                      checked={noFixedDate}
                      onChange={(event) => setNoFixedDate(event.target.checked)}
                    />
                    <span>
                      <strong>Sem data fixa no mês</strong>
                      <small>Cria um lembrete mensal pendente e só desconta do saldo quando você marcar como pago.</small>
                    </span>
                  </label>
                ) : null}

                {type === "expense" && noFixedDate ? (
                  <div className={styles.formGroup}>
                    <label id="transaction-reference-month-label" htmlFor="transaction-reference-month">Mês de início</label>
                    <DatePicker
                      id="transaction-reference-month"
                      value={referenceMonth}
                      onChange={setReferenceMonth}
                      min={getCurrentMonth()}
                      selectionMode="month"
                      placeholder="MM/AAAA"
                      ariaLabelledBy="transaction-reference-month-label"
                    />
                  </div>
                ) : (
                  <div className={styles.formGroup}>
                    <label id="transaction-next-date-label" htmlFor="transaction-next-date">Próxima data</label>
                    <DatePicker
                      id="transaction-next-date"
                      value={nextDate}
                      onChange={setNextDate}
                      min={getToday()}
                      ariaLabelledBy="transaction-next-date-label"
                    />
                  </div>
                )}
                <div className={styles.formGroup}>
                  <label id="transaction-recurrence-label">Recorrência</label>
                  <CustomSelect
                    id="transaction-recurrence"
                    ariaLabelledBy="transaction-recurrence-label"
                    value={recurrence}
                    onChange={setRecurrence}
                    options={recurrenceOptions}
                  />
                </div>
              </>
            ) : (
              <div className={styles.formGroup}>
                <label id="transaction-date-label" htmlFor="transaction-date">Data</label>
                <DatePicker
                  id="transaction-date"
                  value={date}
                  onChange={setDate}
                  ariaLabelledBy="transaction-date-label"
                />
              </div>
            )}
            <div className={styles.formGroup}>
              <label htmlFor="transaction-notes">Observações (opcional)</label>
              <textarea
                id="transaction-notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Adicione um contexto para lembrar depois"
                maxLength={500}
                rows="3"
              />
            </div>
            <button type="submit" className={styles.submitButton} disabled={isSubmitting}>
              {isSubmitting ? "Salvando..." : isEditing ? "Salvar alterações" : "Adicionar"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default TransactionModal;