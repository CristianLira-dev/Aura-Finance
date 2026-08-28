import { useState } from "react";
import { FaFileAlt, FaFileCsv, FaFilePdf, FaShieldAlt } from "react-icons/fa";
import { useFeedback } from "../Feedback/FeedbackContext";
import styles from "./StatementExport.module.css";
import DatePicker from "../DatePicker/DatePicker";
import { translateErrorMessage } from "../../lib/errorMessages";

function getInitialDateRange() {
  const today = new Date();
  const from = new Date(today.getFullYear(), today.getMonth(), 1);
  const toIso = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  return { from: toIso(from), to: toIso(today) };
}

const formats = [
  {
    id: "pdf",
    label: "PDF",
    description: "Relatório visual com resumo e movimentações por dia.",
    icon: FaFilePdf,
  },
  {
    id: "csv",
    label: "CSV",
    description: "Tabela compatível com Excel, Sheets e outros editores.",
    icon: FaFileCsv,
  },
  {
    id: "ofx",
    label: "OFX",
    description: "Formato para importar movimentações em softwares financeiros.",
    icon: FaFileAlt,
  },
];

function StatementExport({ onExport }) {
  const initialRange = getInitialDateRange();
  const [from, setFrom] = useState(initialRange.from);
  const [to, setTo] = useState(initialRange.to);
  const [downloading, setDownloading] = useState("");
  const { notify } = useFeedback();

  const handleExport = async (format) => {
    if (!from || !to || from > to) {
      notify({
        title: "Período inválido",
        message: "Escolha uma data inicial anterior ou igual à data final.",
        variant: "error",
      });
      return;
    }

    setDownloading(format);
    try {
      await onExport({ format, from, to });
      notify({
        title: `Extrato ${format.toUpperCase()} baixado`,
        message: "O arquivo foi gerado somente com os lançamentos do período selecionado.",
        variant: "success",
      });
    } catch (error) {
      notify({
        title: "Não foi possível exportar",
        message: translateErrorMessage(error, "Tente novamente em instantes."),
        variant: "error",
      });
    } finally {
      setDownloading("");
    }
  };

  return (
    <section className={styles.content}>
      <div className={styles.heading}>
        <p>Documentos financeiros</p>
        <h1>Exportar extrato</h1>
        <span>Selecione um período e baixe seus lançamentos no formato que preferir.</span>
      </div>

      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <div>
            <p className={styles.eyebrow}>Período do extrato</p>
            <h2>Escolha as datas</h2>
          </div>
          <div className={styles.readOnlyBadge}>
            <FaShieldAlt aria-hidden="true" />
            <span>Somente leitura</span>
          </div>
        </div>
        <div className={styles.dateGrid}>
          <label>
            <span id="statement-from-label">Data inicial</span>
            <DatePicker
              id="statement-from"
              value={from}
              max={to || undefined}
              onChange={setFrom}
              ariaLabelledBy="statement-from-label"
            />
          </label>
          <label>
            <span id="statement-to-label">Data final</span>
            <DatePicker
              id="statement-to"
              value={to}
              min={from || undefined}
              onChange={setTo}
              ariaLabelledBy="statement-to-label"
            />
          </label>
        </div>
        <p className={styles.helper}>
          O arquivo será montado apenas com receitas e despesas já registradas no Aura Finance. Nenhum lançamento será criado, editado ou excluído.
        </p>
      </div>

      <div className={styles.formatGrid}>
        {formats.map(({ id, label, description, icon: Icon }) => (
          <article className={styles.formatCard} key={id}>
            <div className={styles.formatIcon} data-format={id}>
              <Icon aria-hidden="true" />
            </div>
            <div className={styles.formatCopy}>
              <h2>{label}</h2>
              <p>{description}</p>
            </div>
            <button type="button" onClick={() => void handleExport(id)} disabled={Boolean(downloading)}>
              {downloading === id ? "Gerando…" : "Baixar"}
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}

export default StatementExport;
