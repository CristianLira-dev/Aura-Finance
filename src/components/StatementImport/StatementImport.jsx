import { useMemo, useRef, useState } from "react";
import {
  FaArrowLeft,
  FaArrowRight,
  FaCheck,
  FaCloudUploadAlt,
  FaFileAlt,
  FaFileCsv,
  FaFilePdf,
  FaRobot,
  FaShieldAlt,
  FaTimes,
} from "react-icons/fa";
import { FaTriangleExclamation } from "react-icons/fa6";
import { useFeedback } from "../Feedback/FeedbackContext";
import CategoryCombobox from "../CategoryCombobox/CategoryCombobox";
import CustomSelect from "../CustomSelect/CustomSelect";
import CurrencyInput from "../CurrencyInput/CurrencyInput";
import DatePicker from "../DatePicker/DatePicker";
import { formatCurrency } from "../../lib/currency";
import styles from "./StatementImport.module.css";

const MAX_FILE_SIZE = 2 * 1024 * 1024;
const TYPE_OPTIONS = [
  { value: "expense", label: "Despesa" },
  { value: "income", label: "Receita" },
  { value: "investment", label: "Investimento" },
];

function getFileFormat(file) {
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (extension === "csv") return "csv";
  if (extension === "ofx" || extension === "qfx") return "ofx";
  if (extension === "pdf") return "pdf";
  return null;
}

async function readStatementFile(file, format) {
  if (format !== "pdf") return file.text();

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

function getInitialRows(transactions = []) {
  return transactions.map((transaction, index) => ({
    ...transaction,
    importId: transaction.importId || `import-${index + 1}`,
    selected: transaction.selected !== false,
  }));
}

function getSelectedRows(rows) {
  return rows.filter((row) => row.selected);
}

function summarizeRows(rows) {
  return rows.reduce((summary, row) => {
    if (row.type === "income") {
      summary.income += Number(row.amount) || 0;
      summary.incomeCount += 1;
    } else if (row.type === "investment") {
      summary.investment += Number(row.amount) || 0;
      summary.investmentCount += 1;
    } else {
      summary.expense += Number(row.amount) || 0;
      summary.expenseCount += 1;
    }
    return summary;
  }, { income: 0, expense: 0, investment: 0, incomeCount: 0, expenseCount: 0, investmentCount: 0 });
}

function StatementImport({ onPreview, onConfirm }) {
  const inputRef = useRef(null);
  const [stage, setStage] = useState("upload");
  const [file, setFile] = useState(null);
  const [rows, setRows] = useState([]);
  const [warnings, setWarnings] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [importedCount, setImportedCount] = useState(0);
  const { notify } = useFeedback();

  const selectedRows = useMemo(() => getSelectedRows(rows), [rows]);
  const summary = useMemo(() => summarizeRows(selectedRows), [selectedRows]);
  const duplicateCount = selectedRows.filter((row) => row.isDuplicate).length;
  const invalidSelectedCount = selectedRows.filter((row) => (
    !row.date || !row.description?.trim() || !row.category?.trim() || !(Number(row.amount) > 0)
  )).length;

  const reset = () => {
    setStage("upload");
    setFile(null);
    setRows([]);
    setWarnings([]);
    setAnalysis(null);
    setError("");
    setImportedCount(0);
    setConfirming(false);
    if (inputRef.current) inputRef.current.value = "";
  };

  const updateRow = (importId, field, value) => {
    setRows((currentRows) => currentRows.map((row) => (
      row.importId === importId ? { ...row, [field]: value } : row
    )));
  };

  const handleFile = async (selectedFile) => {
    if (!selectedFile) return;
    const format = getFileFormat(selectedFile);
    if (!format) {
      setError("Formato não suportado. Escolha um arquivo CSV, OFX ou PDF.");
      return;
    }
    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("O arquivo excede o limite de 2 MB. Exporte um período menor e tente novamente.");
      return;
    }

    setProcessing(true);
    setError("");
    try {
      const content = await readStatementFile(selectedFile, format);
      const preview = await onPreview({ content, format, fileName: selectedFile.name });
      setFile({ name: selectedFile.name, format, size: selectedFile.size });
      setRows(getInitialRows(preview.transactions));
      setWarnings(preview.warnings || []);
      setAnalysis(preview.analysis || null);
      setStage("review");
    } catch (requestError) {
      setError(requestError.message || "Não foi possível processar o extrato.");
    } finally {
      setProcessing(false);
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    void handleFile(event.dataTransfer.files?.[0]);
  };

  const handleContinue = () => {
    if (selectedRows.length === 0) {
      setError("Selecione ao menos uma transação para continuar.");
      return;
    }
    if (invalidSelectedCount > 0) {
      setError("Revise os campos destacados antes de continuar.");
      return;
    }
    setError("");
    setStage("confirmation");
  };

  const handleConfirm = async () => {
    if (selectedRows.length === 0 || invalidSelectedCount > 0) return;
    setConfirming(true);
    setError("");
    try {
      const result = await onConfirm({
        transactions: selectedRows.map((transaction) => Object.fromEntries(
          Object.entries(transaction).filter(([key]) => !["importId", "selected", "isDuplicate", "duplicateOf", "externalId"].includes(key)),
        )),
      });
      setImportedCount(result.imported ?? selectedRows.length);
      setStage("success");
      notify({
        title: "Extrato importado",
        message: `${result.imported ?? selectedRows.length} registro(s) foram adicionados ao Aura Finance.`,
        variant: "success",
      });
    } catch (requestError) {
      setError(requestError.message || "Não foi possível confirmar a importação.");
    } finally {
      setConfirming(false);
    }
  };

  const renderUpload = () => (
    <>
      <div className={styles.heading}>
        <p>Automação financeira</p>
        <h1>Importar extrato</h1>
        <span>Transforme um arquivo do seu banco em registros no Aura Finance, com revisão completa antes de salvar.</span>
      </div>

      <div className={styles.uploadCard}>
        <div className={styles.cardHeader}>
          <div>
            <p className={styles.eyebrow}>Entrada segura</p>
            <h2>Envie seu arquivo</h2>
          </div>
          <span className={styles.secureBadge}><FaShieldAlt aria-hidden="true" /> Processamento temporário</span>
        </div>

        <button
          type="button"
          className={`${styles.dropzone} ${dragging ? styles.dropzoneActive : ""}`}
          onClick={() => inputRef.current?.click()}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          disabled={processing}
        >
          <span className={styles.uploadIcon}><FaCloudUploadAlt aria-hidden="true" /></span>
          <strong>{processing ? "Analisando extrato…" : "Arraste e solte seu extrato aqui"}</strong>
          <span>ou clique para selecionar um arquivo CSV, OFX ou PDF</span>
          <small>Até 2 MB. O arquivo original não é armazenado.</small>
        </button>
        <input
          ref={inputRef}
          className={styles.fileInput}
          type="file"
          accept=".csv,.ofx,.qfx,.pdf,text/csv,application/x-ofx,application/ofx,application/pdf"
          onChange={(event) => void handleFile(event.target.files?.[0])}
        />

        <div className={styles.formatHints}>
          <span><FaFileCsv aria-hidden="true" /> CSV do Nubank e similares</span>
          <span><FaFileAlt aria-hidden="true" /> OFX e QFX bancário</span>
          <span><FaFilePdf aria-hidden="true" /> PDF com texto selecionável</span>
        </div>
        <p className={styles.helper}>A análise identifica data, valor, descrição, tipo e sugere categorias automaticamente. PDFs precisam ter texto selecionável; arquivos digitalizados sem camada de texto precisarão de OCR antes do envio. Você poderá corrigir tudo na próxima etapa.</p>
      </div>
    </>
  );

  const renderSummary = (isConfirmation = false) => (
    <div className={styles.summaryGrid}>
      <div className={styles.summaryItem}>
        <span>{isConfirmation ? "Selecionadas" : "Encontradas"}</span>
        <strong>{isConfirmation ? selectedRows.length : rows.length}</strong>
      </div>
      <div className={`${styles.summaryItem} ${styles.summaryIncome}`}>
        <span>Receitas</span>
        <strong>{formatCurrency(summary.income)}</strong>
        <small>{summary.incomeCount} lançamento(s)</small>
      </div>
      <div className={`${styles.summaryItem} ${styles.summaryExpense}`}>
        <span>Despesas</span>
        <strong>{formatCurrency(summary.expense)}</strong>
        <small>{summary.expenseCount} lançamento(s)</small>
      </div>
      <div className={styles.summaryItem}>
        <span>Investimentos</span>
        <strong>{formatCurrency(summary.investment)}</strong>
        <small>{summary.investmentCount} lançamento(s)</small>
      </div>
      <div className={styles.summaryItem}>
        <span>Resultado líquido</span>
        <strong>{formatCurrency(summary.income - summary.expense)}</strong>
        <small>{duplicateCount ? `${duplicateCount} possível(is) duplicata(s)` : "Nenhuma duplicidade marcada"}</small>
      </div>
    </div>
  );

  const renderReview = () => (
    <>
      <div className={styles.heading}>
        <p>Etapa 2 de 3 · Revisão</p>
        <h1>Revise os lançamentos</h1>
        <span>Confira os dados encontrados, edite o que precisar e escolha quais registros devem entrar no seu painel.</span>
      </div>

      <div className={styles.fileBar}>
        <div className={styles.fileIdentity}>
          <span className={styles.fileIcon}><FaFileAlt aria-hidden="true" /></span>
          <div><strong>{file?.name}</strong><span>{file?.format?.toUpperCase()} · {rows.length} transação(ões) encontrada(s)</span></div>
        </div>
        <button type="button" className={styles.linkButton} onClick={reset}><FaTimes aria-hidden="true" /> Cancelar</button>
      </div>

      {renderSummary()}
      {analysis?.enabled && !analysis?.fallback ? (
        <div className={styles.aiNotice} role="status">
          <FaRobot aria-hidden="true" />
          <div><strong>Análise Ollama aplicada</strong><span>{analysis.model} · {analysis.needsReviewCount || 0} registro(s) marcado(s) para revisão.</span></div>
        </div>
      ) : (
        <div className={`${styles.aiNotice} ${styles.aiNoticeFallback}`} role="status">
          <FaRobot aria-hidden="true" />
          <div><strong>Análise automática local</strong><span>{analysis?.enabled ? "O Ollama não conseguiu extrair as movimentações; os dados locais foram usados para a prévia." : "A Ollama não está configurada; as categorias determinísticas continuam disponíveis."}</span></div>
        </div>
      )}
      {warnings.length > 0 && (
        <div className={styles.warningBox} role="status">
          <FaTriangleExclamation aria-hidden="true" />
          <div><strong>Algumas linhas não entraram na prévia.</strong><span>{warnings.slice(0, 3).join(" ")}{warnings.length > 3 ? ` E mais ${warnings.length - 3}.` : ""}</span></div>
        </div>
      )}
      {duplicateCount > 0 && (
        <div className={styles.duplicateNotice} role="status">
          <FaTriangleExclamation aria-hidden="true" /> <span><strong>{duplicateCount} possível(is) duplicata(s)</strong> foram destacadas. Você decide se deseja mantê-las selecionadas.</span>
        </div>
      )}

      <div className={styles.tableCard}>
        <div className={styles.tableHeader}>
          <div><p className={styles.eyebrow}>Prévia editável</p><h2>Transações do arquivo</h2></div>
          <label className={styles.selectAll}><input type="checkbox" checked={selectedRows.length === rows.length && rows.length > 0} onChange={(event) => setRows((currentRows) => currentRows.map((row) => ({ ...row, selected: event.target.checked })))} /> Selecionar todas</label>
        </div>
        <div className={styles.tableScroll}>
          <table>
            <thead><tr><th aria-label="Importar" /><th>Data</th><th>Descrição</th><th>Categoria</th><th>Tipo</th><th>Valor</th><th>Status</th></tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.importId} className={`${!row.selected ? styles.rowDisabled : ""} ${row.isDuplicate ? styles.rowDuplicate : ""}`}>
                  <td data-label="Importar"><input type="checkbox" aria-label={`Importar ${row.description}`} checked={row.selected} onChange={(event) => updateRow(row.importId, "selected", event.target.checked)} /></td>
                  <td data-label="Data"><DatePicker id={`import-date-${row.importId}`} value={row.date} onChange={(value) => updateRow(row.importId, "date", value)} /></td>
                  <td data-label="Descrição"><input className={styles.cellInput} type="text" value={row.description} maxLength={300} onChange={(event) => updateRow(row.importId, "description", event.target.value)} /></td>
                  <td data-label="Categoria"><CategoryCombobox id={`import-category-${row.importId}`} type={row.type} value={row.category} onChange={(value) => updateRow(row.importId, "category", value)} /></td>
                  <td data-label="Tipo"><CustomSelect id={`import-type-${row.importId}`} value={row.type} options={TYPE_OPTIONS} onChange={(value) => updateRow(row.importId, "type", value)} ariaLabelledBy={`import-type-label-${row.importId}`} /></td>
                  <td data-label="Valor"><CurrencyInput className={styles.currencyInput} value={row.amount} onValueChange={(value) => updateRow(row.importId, "amount", value)} aria-label={`Valor de ${row.description}`} /></td>
                  <td data-label="Status">{row.isDuplicate ? <span className={styles.duplicateBadge}><FaTriangleExclamation aria-hidden="true" /> Duplicata?</span> : row.aiNeedsReview ? <span className={styles.reviewBadge}><FaTriangleExclamation aria-hidden="true" /> Revisar IA</span> : <span className={styles.newBadge}><FaCheck aria-hidden="true" /> Novo</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {error && <p className={styles.errorMessage} role="alert">{error}</p>}
      <div className={styles.actionBar}>
        <button type="button" className={styles.secondaryButton} onClick={reset}><FaArrowLeft aria-hidden="true" /> Cancelar</button>
        <button type="button" className={styles.primaryButton} onClick={handleContinue} disabled={selectedRows.length === 0}><span>Continuar para confirmação</span><FaArrowRight aria-hidden="true" /></button>
      </div>
    </>
  );

  const renderConfirmation = () => (
    <>
      <div className={styles.heading}>
        <p>Etapa 3 de 3 · Confirmação</p>
        <h1>Pronto para importar?</h1>
        <span>Esta ação criará os registros selecionados na sua conta. O arquivo original continuará sem ser armazenado.</span>
      </div>
      <div className={styles.confirmCard}>
        <div className={styles.confirmIcon}><FaShieldAlt aria-hidden="true" /></div>
        <div><p className={styles.eyebrow}>Confirmação explícita</p><h2>{selectedRows.length} registro(s) serão adicionados</h2><p>As possíveis duplicidades permanecem sob sua decisão. Nenhuma linha desmarcada será criada.</p></div>
      </div>
      {renderSummary(true)}
      {duplicateCount > 0 && <div className={styles.duplicateNotice}><FaTriangleExclamation aria-hidden="true" /><span>Você optou por importar {duplicateCount} possível(is) duplicata(s). Confirme somente se isso for intencional.</span></div>}
      {error && <p className={styles.errorMessage} role="alert">{error}</p>}
      <div className={styles.actionBar}>
        <button type="button" className={styles.secondaryButton} onClick={() => setStage("review")} disabled={confirming}><FaArrowLeft aria-hidden="true" /> Voltar para revisão</button>
        <button type="button" className={styles.primaryButton} onClick={() => void handleConfirm()} disabled={confirming}><FaCheck aria-hidden="true" /> {confirming ? "Importando…" : "Confirmar importação"}</button>
      </div>
    </>
  );

  const renderSuccess = () => (
    <div className={styles.successCard}>
      <span className={styles.successIcon}><FaCheck aria-hidden="true" /></span>
      <p className={styles.eyebrow}>Importação concluída</p>
      <h1>{importedCount} registro(s) adicionado(s)</h1>
      <p>Os lançamentos já estão disponíveis no resumo, nos gráficos e no histórico do Aura Finance.</p>
      <button type="button" className={styles.primaryButton} onClick={reset}>Importar outro extrato</button>
    </div>
  );

  return (
    <section className={styles.content}>
      <div className={styles.stepper} aria-label="Etapas da importação">
        {["upload", "review", "confirmation"].map((step, index) => {
          const labels = ["Upload", "Revisão", "Confirmação"];
          const active = stage === step || (stage === "success" && step === "confirmation");
          const complete = ["review", "confirmation", "success"].includes(stage) && index === 0
            || ["confirmation", "success"].includes(stage) && index === 1
            || stage === "success" && index === 2;
          return <div className={`${styles.step} ${active ? styles.stepActive : ""} ${complete ? styles.stepComplete : ""}`} key={step}><span>{complete ? <FaCheck aria-hidden="true" /> : index + 1}</span><strong>{labels[index]}</strong></div>;
        })}
      </div>
      {stage === "upload" && renderUpload()}
      {stage === "review" && renderReview()}
      {stage === "confirmation" && renderConfirmation()}
      {stage === "success" && renderSuccess()}
    </section>
  );
}

export default StatementImport;
