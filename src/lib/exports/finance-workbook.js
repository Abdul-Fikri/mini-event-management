import {
  RELS_HEADER,
  XML_DECL,
  buildContentTypesXml,
  buildTableXml,
  buildWorkbookRelsXml,
  buildWorkbookXml,
  columnName,
  dateToExcelSerial,
  financeCell,
  zip,
} from "@/lib/exports/xlsx";

const FINANCE_COLUMNS = [
  { key: "type_label", title: "Jenis", width: 14 },
  { key: "trx_date", title: "Tanggal", width: 14 },
  { key: "description", title: "Deskripsi", width: 34 },
  { key: "amount_label", title: "Nominal", width: 18 },
  { key: "category_name", title: "Kategori", width: 18 },
  { key: "recorder_name", title: "Dicatat oleh", width: 18 },
  { key: "reference", title: "Referensi", width: 22 },
];

const FINANCE_STYLES_XML =
  `${XML_DECL}\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">\n` +
  '<numFmts count="3"><numFmt numFmtId="164" formatCode="&quot;Rp &quot;#,##0;[Red]-&quot;Rp &quot;#,##0;&quot;Rp &quot;0"/><numFmt numFmtId="165" formatCode="dd mmm yyyy"/><numFmt numFmtId="166" formatCode="0"/></numFmts>\n' +
  '<fonts count="7"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="16"/><color rgb="FF1F3864"/><name val="Arial"/></font><font><i/><sz val="9"/><color rgb="FF7F7F7F"/><name val="Arial"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Arial"/></font><font><sz val="10"/><color rgb="FF0000FF"/><name val="Arial"/></font><font><b/><sz val="10"/><color rgb="FF000000"/><name val="Arial"/></font><font><b/><sz val="12"/><color rgb="FF1F3864"/><name val="Arial"/></font></fonts>\n' +
  '<fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F3864"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF2F2F2"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFD9E2F3"/></patternFill></fill></fills>\n' +
  '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFBFBFBF"/></left><right style="thin"><color rgb="FFBFBFBF"/></right><top style="thin"><color rgb="FFBFBFBF"/></top><bottom style="thin"><color rgb="FFBFBFBF"/></bottom><diagonal/></border></borders>\n' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>\n' +
  '<cellXfs count="29">\n' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>\n' +
  '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0"/>\n' +
  '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0"/>\n' +
  '<xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>\n' +
  '<xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>\n' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>\n' +
  '<xf numFmtId="164" fontId="4" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>\n' +
  '<xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyAlignment="1"><alignment vertical="center" indent="1"/></xf>\n' +
  '<xf numFmtId="164" fontId="5" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>\n' +
  '<xf numFmtId="164" fontId="5" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>\n' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyAlignment="1"><alignment vertical="center" indent="1"/></xf>\n' +
  '<xf numFmtId="164" fontId="5" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>\n' +
  '<xf numFmtId="0" fontId="5" fillId="4" borderId="1" xfId="0" applyAlignment="1"><alignment vertical="center" indent="1"/></xf>\n' +
  '<xf numFmtId="164" fontId="5" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>\n' +
  '<xf numFmtId="166" fontId="5" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>\n' +
  '<xf numFmtId="0" fontId="6" fillId="0" borderId="0" xfId="0"/>\n' +
  '<xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>\n' +
  '<xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>\n' +
  '<xf numFmtId="0" fontId="4" fillId="0" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>\n' +
  '<xf numFmtId="164" fontId="4" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>\n' +
  '<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>\n' +
  '<xf numFmtId="0" fontId="4" fillId="3" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>\n' +
  '<xf numFmtId="164" fontId="4" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>\n' +
  '<xf numFmtId="164" fontId="0" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>\n' +
  '<xf numFmtId="0" fontId="5" fillId="4" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>\n' +
  '<xf numFmtId="164" fontId="5" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>\n' +
  '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0"/>\n' +
  '<xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>\n' +
  '<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>\n' +
  '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles><tableStyles count="0" defaultTableStyle="TableStyleMedium2" defaultPivotStyle="PivotStyleLight16"/>\n' +
  "</styleSheet>";

export function prepareFinanceExportData({
  event,
  transactions = [],
  categories = [],
  procurementItems = [],
}) {
  const income = transactions
    .filter((row) => row.type === "income")
    .reduce((sum, row) => sum + Number(row.amount || 0), 0);
  const expense = transactions
    .filter((row) => row.type === "expense")
    .reduce((sum, row) => sum + Number(row.amount || 0), 0);
  const commitmentItems = procurementItems.filter(
    (item) => item.procurement_type === "purchase" && item.status === "ordered"
  );
  const commitment = commitmentItems.reduce(
    (sum, item) => sum + Number(item.quantity || 0) * Number(item.est_unit_price || 0),
    0
  );
  const categoryBudget = categories.reduce(
    (sum, category) => sum + Number(category.planned_amount || 0),
    0
  );
  const categoryActual = new Map();
  const categoryCommitments = new Map();

  transactions
    .filter((row) => row.type === "expense")
    .forEach((row) => {
      if (row.category_id) {
        categoryActual.set(
          row.category_id,
          (categoryActual.get(row.category_id) || 0) + Number(row.amount || 0)
        );
      }
    });

  commitmentItems.forEach((item) => {
    if (item.category_id) {
      categoryCommitments.set(
        item.category_id,
        (categoryCommitments.get(item.category_id) || 0) +
          Number(item.quantity || 0) * Number(item.est_unit_price || 0)
      );
    }
  });

  const categoryRows = categories.map((category) => {
    const actual = categoryActual.get(category.id) || 0;
    const committed = categoryCommitments.get(category.id) || 0;
    const budget = Number(category.planned_amount || 0);
    return {
      name: category.name,
      budget,
      actual,
      commitment: committed,
      remaining: budget - actual - committed,
    };
  });

  const uncategorizedActual = transactions
    .filter((row) => row.type === "expense" && !row.category_id)
    .reduce((sum, row) => sum + Number(row.amount || 0), 0);
  const uncategorizedCommitment = commitmentItems
    .filter((item) => !item.category_id)
    .reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.est_unit_price || 0), 0);

  if (!categoryRows.some((row) => row.name === "Tanpa kategori")) {
    categoryRows.push({
      name: "Tanpa kategori",
      budget: 0,
      actual: uncategorizedActual,
      commitment: uncategorizedCommitment,
      remaining: -uncategorizedActual - uncategorizedCommitment,
    });
  }

  const summary = {
    targetBudget: Number(event?.target_budget || 0),
    categoryBudget,
    income,
    expense,
    commitment,
    remaining: categoryBudget - expense - commitment,
    cashBalance: income - expense,
    transactionCount: transactions.length,
  };

  const financeRows = transactions.map((transaction) => ({
    type_label: transaction.type === "income" ? "Pemasukan" : "Pengeluaran",
    trx_date: dateToExcelSerial(transaction.trx_date),
    description: transaction.description,
    amount_label: Number(transaction.amount || 0),
    category_name: transaction.category?.name ?? "Tanpa kategori",
    recorder_name: transaction.recorder?.full_name ?? "Tidak diketahui",
    reference: transaction.reference,
  }));

  return { financeRows, summary, categoryRows };
}

function summaryRowStyles(rowNumber, categoryStart, totalRow) {
  if (rowNumber === 1) return [1];
  if (rowNumber === 2) return [2];
  if (rowNumber === 4) return [3, 4];
  if (rowNumber === 5) return [10, 6];
  if (rowNumber === 6 || rowNumber === 8) return [7, 8];
  if (rowNumber === 7 || rowNumber === 9) return [10, 9];
  if (rowNumber === 10 || rowNumber === 11) return [12, 13];
  if (rowNumber === 12) return [7, 14];
  if (rowNumber === 14) return [15];
  if (rowNumber === 15) return [16, 17, 17, 17, 17];
  if (rowNumber >= categoryStart && rowNumber < totalRow) {
    return (rowNumber - categoryStart) % 2 === 0
      ? [18, 19, 20, 19, 20]
      : [21, 22, 23, 22, 23];
  }
  if (rowNumber === totalRow) return [24, 25, 25, 25, 25];
  if (rowNumber === totalRow + 1) return [26];
  return [10, 9];
}

export function buildFinanceWorkbook(data, summary, categoryRows) {
  const lastRow = Math.max(data.length + 1, 2);
  const lastColumn = columnName(FINANCE_COLUMNS.length - 1);
  const txRows = [
    `<row r="1" ht="28" customHeight="1">${FINANCE_COLUMNS.map((column, i) => financeCell(columnName(i) + "1", column.title, 4)).join("")}</row>`,
  ];
  data.forEach((item, index) => {
    const rowNumber = index + 2;
    txRows.push(
      `<row r="${rowNumber}" ht="22" customHeight="1">${FINANCE_COLUMNS.map((column, colIndex) => financeCell(columnName(colIndex) + rowNumber, item[column.key], colIndex === 1 ? 27 : colIndex === 3 ? 28 : 5)).join("")}</row>`
    );
  });
  if (data.length === 0) {
    txRows.push(`<row r="2">${FINANCE_COLUMNS.map((_, i) => `<c r="${columnName(i)}2" s="1"/>`).join("")}</row>`);
  }
  const txSheet =
    `${XML_DECL}\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ` +
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">\n' +
    `<dimension ref="A1:${lastColumn}${lastRow}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>\n` +
    `<sheetFormatPr defaultRowHeight="20"/><cols>${FINANCE_COLUMNS.map((column, i) => `<col min="${i + 1}" max="${i + 1}" width="${column.width}" customWidth="1"/>`).join("")}</cols>\n` +
    `<sheetData>${txRows.join("")}</sheetData><pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><tableParts count="1"><tablePart r:id="rId1"/></tableParts>\n</worksheet>`;

  const categoryStart = 16;
  const totalRow = categoryStart + categoryRows.length;
  const txRangeEnd = Math.max(lastRow, 1000);
  const summaryRows = Array(totalRow + 1).fill(null);
  summaryRows[0] = ["Ringkasan Keuangan Event"];
  summaryRows[1] = ["Semua angka dihitung otomatis dari sheet Riwayat Transaksi. Sel bertulisan biru = input manual."];
  summaryRows[3] = ["Indikator", "Nilai"];
  summaryRows[4] = ["Target anggaran event", summary.targetBudget];
  summaryRows[5] = ["Total anggaran kategori", { formula: `B${totalRow}`, cachedValue: summary.categoryBudget }];
  summaryRows[6] = ["Total pemasukan", { formula: `SUMIFS('Riwayat Transaksi'!$D$2:$D$${txRangeEnd},'Riwayat Transaksi'!$A$2:$A$${txRangeEnd},"Pemasukan")`, cachedValue: summary.income }];
  summaryRows[7] = ["Total pengeluaran aktual", { formula: `SUMIFS('Riwayat Transaksi'!$D$2:$D$${txRangeEnd},'Riwayat Transaksi'!$A$2:$A$${txRangeEnd},"Pengeluaran")`, cachedValue: summary.expense }];
  summaryRows[8] = ["Komitmen pengadaan (status Dipesan)", { formula: `D${totalRow}`, cachedValue: summary.commitment }];
  summaryRows[9] = ["Sisa anggaran setelah aktual + komitmen", { formula: "B6-B8-B9", cachedValue: summary.remaining }];
  summaryRows[10] = ["Saldo kas (pemasukan - pengeluaran)", { formula: "B7-B8", cachedValue: summary.cashBalance }];
  summaryRows[11] = ["Jumlah transaksi", { formula: `COUNTA('Riwayat Transaksi'!$A$2:$A$${txRangeEnd})`, cachedValue: summary.transactionCount }];
  summaryRows[13] = ["Rincian Anggaran per Kategori"];
  summaryRows[14] = ["Kategori", "Anggaran", "Pengeluaran aktual", "Komitmen pengadaan", "Sisa anggaran"];

  categoryRows.forEach((category, index) => {
    const row = categoryStart + index;
    summaryRows[row - 1] = [
      category.name,
      Number(category.budget || 0),
      {
        formula: `SUMIFS('Riwayat Transaksi'!$D$2:$D$${txRangeEnd},'Riwayat Transaksi'!$A$2:$A$${txRangeEnd},"Pengeluaran",'Riwayat Transaksi'!$E$2:$E$${txRangeEnd},A${row})`,
        cachedValue: Number(category.actual || 0),
      },
      Number(category.commitment || 0),
      { formula: `B${row}-C${row}-D${row}`, cachedValue: Number(category.remaining || 0) },
    ];
  });

  const categoryBudgetTotal = categoryRows.reduce((sum, item) => sum + Number(item.budget || 0), 0);
  const categoryActualTotal = categoryRows.reduce((sum, item) => sum + Number(item.actual || 0), 0);
  const categoryCommitmentTotal = categoryRows.reduce((sum, item) => sum + Number(item.commitment || 0), 0);
  const categoryRemainingTotal = categoryRows.reduce((sum, item) => sum + Number(item.remaining || 0), 0);

  summaryRows[totalRow - 1] = [
    "Total",
    { formula: `SUM(B${categoryStart}:B${totalRow - 1})`, cachedValue: categoryBudgetTotal },
    { formula: `SUM(C${categoryStart}:C${totalRow - 1})`, cachedValue: categoryActualTotal },
    { formula: `SUM(D${categoryStart}:D${totalRow - 1})`, cachedValue: categoryCommitmentTotal },
    { formula: `SUM(E${categoryStart}:E${totalRow - 1})`, cachedValue: categoryRemainingTotal },
  ];

  const summaryMessage =
    categoryActualTotal === Number(summary.expense || 0)
      ? "✓ Total per kategori sesuai dengan total pengeluaran"
      : "⚠ Ada pengeluaran dengan kategori yang belum terdaftar di tabel ini";
  summaryRows[totalRow] = [
    {
      formula: `IF(C${totalRow}=B8,"✓ Total per kategori sesuai dengan total pengeluaran","⚠ Ada pengeluaran dengan kategori yang belum terdaftar di tabel ini")`,
      cachedValue: summaryMessage,
    },
  ];

  const summarySheetRows = summaryRows.map((row, index) => {
    if (!row) return "";
    const rowNumber = index + 1;
    const cellStyles = summaryRowStyles(rowNumber, categoryStart, totalRow);
    const height =
      rowNumber === 1
        ? ' ht="30" customHeight="1"'
        : rowNumber === 15
          ? ' ht="28" customHeight="1"'
          : rowNumber === 4
            ? ' ht="24" customHeight="1"'
            : [5, 6, 7, 8, 9, 10, 11, 12].includes(rowNumber) ||
                (rowNumber >= categoryStart && rowNumber <= totalRow)
              ? ' ht="22" customHeight="1"'
              : "";
    return `<row r="${rowNumber}"${height}>${row.map((value, colIndex) => financeCell(columnName(colIndex) + rowNumber, value, cellStyles[colIndex] ?? 1)).join("")}</row>`;
  });

  const summarySheet =
    `${XML_DECL}<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<dimension ref="A1:E${totalRow + 1}"/><sheetViews><sheetView workbookViewId="0"/></sheetViews>` +
    '<sheetFormatPr defaultRowHeight="22"/><cols><col min="1" max="1" width="42" customWidth="1"/><col min="2" max="2" width="20" customWidth="1"/><col min="3" max="3" width="22" customWidth="1"/><col min="4" max="4" width="22" customWidth="1"/><col min="5" max="5" width="20" customWidth="1"/></cols>' +
    `<sheetData>${summarySheetRows.join("")}</sheetData><pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/></worksheet>`;

  return zip({
    "[Content_Types].xml": buildContentTypesXml(2),
    "_rels/.rels": `${RELS_HEADER}<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": buildWorkbookXml(
      ["Ringkasan", "Riwayat Transaksi"],
      '<calcPr calcMode="auto" fullCalcOnLoad="1" forceFullCalc="1"/>'
    ),
    "xl/_rels/workbook.xml.rels": buildWorkbookRelsXml(2),
    "xl/styles.xml": FINANCE_STYLES_XML,
    "xl/worksheets/sheet1.xml": summarySheet,
    "xl/worksheets/sheet2.xml": txSheet,
    "xl/worksheets/_rels/sheet2.xml.rels": `${RELS_HEADER}<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/table" Target="../tables/table1.xml"/></Relationships>`,
    "xl/tables/table1.xml": buildTableXml({
      name: "FinanceData",
      ref: `A1:${lastColumn}${lastRow}`,
      columns: FINANCE_COLUMNS,
      showRowStripes: true,
    }),
  });
}
