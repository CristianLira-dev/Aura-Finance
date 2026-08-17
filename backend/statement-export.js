import PDFDocument from "pdfkit";

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatCurrency(value) {
  return currencyFormatter.format(Number(value) || 0);
}

function formatCsvNumber(value) {
  return (Number(value) || 0).toFixed(2).replace(".", ",");
}

function formatDate(value) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00.000Z`));
}

function formatOfxDate(value) {
  return `${value.replaceAll("-", "")}000000[-03:GMT-3]`;
}

function escapeCsvCell(value) {
  const text = String(value ?? "");
  const safeText = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safeText.replaceAll('"', '""')}"`;
}

function escapeXml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function movementAmount(transaction) {
  const amount = Math.abs(Number(transaction.amount) || 0);
  return transaction.type === "income" ? amount : -amount;
}

function normalizeTransactions(transactions) {
  return [...transactions]
    .map((transaction) => ({
      id: transaction.id,
      type: transaction.type === "income" ? "income" : transaction.type === "investment" ? "investment" : "expense",
      amount: Math.abs(Number(transaction.amount) || 0),
      description: String(transaction.description || "Sem descrição").trim(),
      category: String(transaction.category || "Sem categoria").trim(),
      date: transaction.date,
    }))
    .sort((first, second) => {
      const dateOrder = String(first.date).localeCompare(String(second.date));
      return dateOrder || String(first.id).localeCompare(String(second.id));
    });
}

function summarizeTransactions(transactions) {
  return transactions.reduce((summary, transaction) => {
    const movement = movementAmount(transaction);
    if (movement >= 0) summary.income += movement;
    else summary.expense += Math.abs(movement);
    summary.net += movement;
    return summary;
  }, { income: 0, expense: 0, net: 0 });
}

function groupByDate(transactions) {
  return transactions.reduce((groups, transaction) => {
    if (!groups.has(transaction.date)) groups.set(transaction.date, []);
    groups.get(transaction.date).push(transaction);
    return groups;
  }, new Map());
}

export function buildCsv(transactions, { from, to }) {
  const rows = normalizeTransactions(transactions);
  const header = ["Data", "Tipo", "Descrição", "Categoria", "Valor (R$)", "Movimentação (R$)"];
  const lines = [header.map(escapeCsvCell).join(";")];

  rows.forEach((transaction) => {
    const movement = movementAmount(transaction);
    lines.push([
      formatDate(transaction.date),
      transaction.type === "income" ? "Receita" : transaction.type === "investment" ? "Investimento" : "Despesa",
      transaction.description,
      transaction.category,
      formatCsvNumber(transaction.amount),
      formatCsvNumber(movement),
    ].map((value, index) => index >= 4 ? value : escapeCsvCell(value)).join(";"));
  });

  const summary = summarizeTransactions(rows);
  lines.push("");
  lines.push(["Resumo", "Período", `${formatDate(from)} a ${formatDate(to)}`].map(escapeCsvCell).join(";"));
  lines.push(["Total de entradas", formatCsvNumber(summary.income)].map(escapeCsvCell).join(";"));
  lines.push(["Total de saídas", formatCsvNumber(summary.expense)].map(escapeCsvCell).join(";"));
  lines.push(["Resultado do período", formatCsvNumber(summary.net)].map(escapeCsvCell).join(";"));

  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

export function buildOfx(transactions, { from, to }) {
  const rows = normalizeTransactions(transactions);
  const summary = summarizeTransactions(rows);
  const statementTransactions = rows.map((transaction) => {
    const amount = movementAmount(transaction).toFixed(2);
    const transactionType = transaction.type === "income" ? "CREDIT" : "DEBIT";
    return `      <STMTTRN>\n        <TRNTYPE>${transactionType}</TRNTYPE>\n        <DTPOSTED>${formatOfxDate(transaction.date)}</DTPOSTED>\n        <TRNAMT>${amount}</TRNAMT>\n        <FITID>${escapeXml(transaction.id)}</FITID>\n        <NAME>${escapeXml(transaction.description)}</NAME>\n        <MEMO>${escapeXml(transaction.category)}</MEMO>\n      </STMTTRN>`;
  }).join("\n");

  return `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<OFX>
  <SIGNONMSGSRSV1>
    <SONRS>
      <STATUS><CODE>0</CODE><SEVERITY>INFO</SEVERITY></STATUS>
      <DTSERVER>${formatOfxDate(new Date().toISOString().slice(0, 10))}</DTSERVER>
      <LANGUAGE>POR</LANGUAGE>
      <FI><ORG>AURA</ORG><FID>AURA-FINANCE</FID></FI>
    </SONRS>
  </SIGNONMSGSRSV1>
  <BANKMSGSRSV1>
    <STMTTRNRS>
      <TRNUID>0</TRNUID>
      <STATUS><CODE>0</CODE><SEVERITY>INFO</SEVERITY></STATUS>
      <STMTRS>
        <CURDEF>BRL</CURDEF>
        <BANKACCTFROM><BANKID>AURA</BANKID><ACCTID>AURA-FINANCE</ACCTID><ACCTTYPE>CHECKING</ACCTTYPE></BANKACCTFROM>
        <BANKTRANLIST>
          <DTSTART>${formatOfxDate(from)}</DTSTART>
          <DTEND>${formatOfxDate(to)}</DTEND>
${statementTransactions}
        </BANKTRANLIST>
        <LEDGERBAL><BALAMT>${summary.net.toFixed(2)}</BALAMT><DTASOF>${formatOfxDate(to)}</DTASOF></LEDGERBAL>
        <AVAILBAL><BALAMT>${summary.net.toFixed(2)}</BALAMT><DTASOF>${formatOfxDate(to)}</DTASOF></AVAILBAL>
      </STMTRS>
    </STMTTRNRS>
  </BANKMSGSRSV1>
</OFX>
`;
}

function writePdfHeader(document, { from, to }) {
  document.fillColor("#2f80ed").font("Helvetica-Bold").fontSize(18).text("AURA FINANCE", 48, 42);
  document.fillColor("#05070b").font("Helvetica-Bold").fontSize(20).text("Extrato de movimentações", 48, 78);
  document.fillColor("#64748b").font("Helvetica").fontSize(9)
    .text(`Período: ${formatDate(from)} a ${formatDate(to)}`, 48, 106)
    .text("Valores em R$", 430, 106, { width: 117, align: "right" });
  document.strokeColor("#d7dee8").lineWidth(1).moveTo(48, 124).lineTo(547, 124).stroke();
  document.y = 145;
}

function writePdfFooter(document) {
  const footerY = 780;
  document.strokeColor("#d7dee8").lineWidth(0.7).moveTo(48, footerY - 18).lineTo(547, footerY - 18).stroke();
  document.fillColor("#64748b").font("Helvetica").fontSize(7)
    .text("Documento gerado pelo Aura Finance a partir dos lançamentos já registrados.", 48, footerY - 8, { width: 499 });
}

function ensurePdfSpace(document, height, range) {
  if (document.y + height > 730) {
    writePdfFooter(document);
    document.addPage();
    writePdfHeader(document, range);
  }
}

export function buildPdf(transactions, range) {
  const rows = normalizeTransactions(transactions);
  const summary = summarizeTransactions(rows);
  const document = new PDFDocument({ size: "A4", margins: { top: 42, bottom: 54, left: 48, right: 48 }, info: { Title: "Extrato Aura Finance" } });
  const chunks = [];

  document.on("data", (chunk) => chunks.push(chunk));
  writePdfHeader(document, range);

  document.fillColor("#05070b").font("Helvetica-Bold").fontSize(11).text("Resumo do período");
  document.moveDown(0.7);
  const summaryItems = [
    ["Total de entradas", formatCurrency(summary.income), "#16794f"],
    ["Total de saídas", formatCurrency(summary.expense), "#b4233c"],
    ["Resultado do período", formatCurrency(summary.net), "#2f80ed"],
    ["Movimentações", String(rows.length), "#05070b"],
  ];
  const summaryWidth = 118;
  const summaryY = document.y;
  summaryItems.forEach(([label, value, color], index) => {
    const x = 48 + (index * 125);
    document.roundedRect(x, summaryY, summaryWidth, 54, 6).fillAndStroke("#f4f7fb", "#d7dee8");
    document.fillColor("#64748b").font("Helvetica").fontSize(7).text(label, x + 9, summaryY + 10, { width: summaryWidth - 18 });
    document.fillColor(color).font("Helvetica-Bold").fontSize(10).text(value, x + 9, summaryY + 27, { width: summaryWidth - 18 });
  });
  document.y = summaryY + 78;

  document.fillColor("#05070b").font("Helvetica-Bold").fontSize(11).text("Movimentações");
  document.moveDown(0.7);
  const groups = groupByDate(rows);
  if (!rows.length) {
    document.fillColor("#64748b").font("Helvetica").fontSize(9).text("Nenhuma movimentação encontrada no período selecionado.");
  }

  groups.forEach((dayRows, day) => {
    ensurePdfSpace(document, 46, range);
    const daySummary = summarizeTransactions(dayRows);
    const dayY = document.y;
    document.fillColor("#05070b").font("Helvetica-Bold").fontSize(9).text(formatDate(day), 48, dayY);
    document.fillColor("#64748b").font("Helvetica").fontSize(8)
      .text(`Entradas ${formatCurrency(daySummary.income)}  •  Saídas ${formatCurrency(daySummary.expense)}`, 180, dayY, { width: 367, align: "right" });
    document.y = dayY + 22;

    dayRows.forEach((transaction) => {
      ensurePdfSpace(document, 33, range);
      const movement = movementAmount(transaction);
      const startY = document.y;
      document.fillColor("#05070b").font("Helvetica-Bold").fontSize(8.5).text(transaction.description, 72, startY, { width: 285 });
      document.fillColor("#64748b").font("Helvetica").fontSize(7.5).text(transaction.category, 72, startY + 14, { width: 285 });
      document.fillColor(movement >= 0 ? "#16794f" : "#b4233c").font("Helvetica-Bold").fontSize(8.5)
        .text(`${movement >= 0 ? "+" : "-"}${formatCurrency(Math.abs(movement))}`, 400, startY + 4, { width: 99, align: "right" });
      document.strokeColor("#edf1f5").lineWidth(0.5).moveTo(72, startY + 29).lineTo(499, startY + 29).stroke();
      document.y = startY + 39;
    });
  });

  writePdfFooter(document);
  document.end();
  return new Promise((resolve, reject) => {
    document.on("end", () => resolve(Buffer.concat(chunks)));
    document.on("error", reject);
  });
}

export { formatDate, movementAmount, normalizeTransactions, summarizeTransactions };
