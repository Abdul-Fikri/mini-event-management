import {
  XML_DECL,
  buildSingleSheetPackage,
  columnName,
  dateToExcelSerial,
  xlsxCell,
  xlsxValueCell,
} from "@/lib/exports/xlsx";

const COLS_XML = (columns) =>
  columns
    .map((column, index) => `<col min="${index + 1}" max="${index + 1}" width="${column.width}" customWidth="1"/>`)
    .join("");

const BASE_FONT_AND_FILL_XML = (borderColor, includeIndexedBg = false) =>
  '<fonts count="2"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Arial"/></font></fonts>' +
  `<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F3864"/>${includeIndexedBg ? '<bgColor indexed="64"/>' : ""}</patternFill></fill></fills>` +
  `<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="${borderColor}"/></left><right style="thin"><color rgb="${borderColor}"/></right><top style="thin"><color rgb="${borderColor}"/></top><bottom style="thin"><color rgb="${borderColor}"/></bottom><diagonal/></border></borders>` +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>';

const STYLE_FOOTER_XML = (extra = "") =>
  `<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>${extra}<tableStyles count="0" defaultTableStyle="TableStyleMedium2" defaultPivotStyle="PivotStyleLight16"/></styleSheet>`;

const PAGE_MARGINS_XML = '<pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/>';

function sheetXml({ lastColumn, lastRow, columns, rows, showGridLines = false, autoFilter = false, extra = "" }) {
  const gridAttr = showGridLines ? "" : ' showGridLines="0"';
  const filterXml = autoFilter ? `<autoFilter ref="A1:${lastColumn}${lastRow}"/>` : "";
  return (
    `${XML_DECL}<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ` +
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    `<dimension ref="A1:${lastColumn}${lastRow}"/>` +
    `<sheetViews><sheetView${gridAttr} workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>` +
    `<sheetFormatPr defaultRowHeight="20"/><cols>${COLS_XML(columns)}</cols>` +
    `<sheetData>${rows.join("")}</sheetData>${filterXml}${extra}${PAGE_MARGINS_XML}` +
    '<tableParts count="1"><tablePart r:id="rId1"/></tableParts></worksheet>'
  );
}

export function buildMembersWorkbook(data) {
  const columns = [
    { key: "full_name", title: "Nama lengkap", width: 26, align: "left" },
    { key: "contact", title: "Kontak", width: 18, align: "center", text: true },
    { key: "account_email", title: "Email akun", width: 34, align: "left" },
  ];
  const lastRow = Math.max(data.length + 1, 2);
  const lastColumn = columnName(columns.length - 1);
  const header = `<row r="1" ht="28" customHeight="1">${columns.map((column, i) => xlsxCell(columnName(i) + "1", column.title, column.align === "center" ? 2 : 1)).join("")}</row>`;
  const rows = [header];
  data.forEach((member, index) => {
    const rowNumber = index + 2;
    const cells = columns
      .map((column, colIndex) => xlsxCell(columnName(colIndex) + rowNumber, member[column.key], column.align === "center" ? 4 : 3))
      .join("");
    rows.push(`<row r="${rowNumber}" ht="22" customHeight="1">${cells}</row>`);
  });
  if (data.length === 0) {
    rows.push(`<row r="2">${columns.map((column, i) => `<c r="${columnName(i)}2" s="${column.align === "center" ? 4 : 3}"/>`).join("")}</row>`);
  }
  const styles =
    `${XML_DECL}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    BASE_FONT_AND_FILL_XML("FFBFBFBF") +
    '<cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>' +
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>' +
    '<xf numFmtId="49" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
    `</cellXfs>${STYLE_FOOTER_XML()}`;
  return buildSingleSheetPackage({
    sheetName: "Data Anggota",
    tableName: "MemberData",
    columns,
    lastColumn,
    lastRow,
    styles,
    sheet: sheetXml({ lastColumn, lastRow, columns, rows }),
    showRowStripes: true,
  });
}

export function buildCommitteeWorkbook(data) {
  const columns = [
    { key: "member_name", title: "Nama anggota", width: 24, align: "left" },
    { key: "contact", title: "Kontak", width: 18, align: "center", text: true },
    { key: "division", title: "Divisi", width: 20, align: "left" },
    { key: "position_title", title: "Jabatan", width: 22, align: "left" },
    { key: "responsibility", title: "Tanggung jawab", width: 40, align: "left" },
  ];
  const lastRow = Math.max(data.length + 1, 2);
  const lastColumn = columnName(columns.length - 1);
  const header = `<row r="1" ht="28" customHeight="1">${columns.map((column, i) => xlsxCell(columnName(i) + "1", column.title, 1)).join("")}</row>`;
  const rows = [header];
  data.forEach((assignment, index) => {
    const rowNumber = index + 2;
    const cells = columns
      .map((column, colIndex) => xlsxCell(columnName(colIndex) + rowNumber, assignment[column.key], column.text ? 3 : 2))
      .join("");
    rows.push(`<row r="${rowNumber}" ht="24" customHeight="1">${cells}</row>`);
  });
  if (data.length === 0) {
    rows.push(`<row r="2">${columns.map((column, i) => `<c r="${columnName(i)}2" s="${column.text ? 3 : 2}"/>`).join("")}</row>`);
  }
  const styles =
    `${XML_DECL}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    BASE_FONT_AND_FILL_XML("FFBFBFBF") +
    '<cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
    `</cellXfs>${STYLE_FOOTER_XML()}`;
  return buildSingleSheetPackage({
    sheetName: "Susunan Panitia",
    tableName: "CommitteeData",
    columns,
    lastColumn,
    lastRow,
    styles,
    sheet: sheetXml({ lastColumn, lastRow, columns, rows }),
    showRowStripes: false,
  });
}

export function buildScheduleWorkbook(data) {
  const columns = [
    { key: "item_date", title: "Tanggal", width: 14, align: "center", kind: "date" },
    { key: "time_range", title: "Waktu", width: 18, align: "center" },
    { key: "title", title: "Agenda", width: 30, align: "left" },
    { key: "location", title: "Lokasi", width: 20, align: "left" },
    { key: "pic_name", title: "PIC", width: 18, align: "left" },
    { key: "notes", title: "Catatan", width: 32, align: "left" },
    { key: "sort_order", title: "Urutan", width: 10, align: "center", kind: "number" },
  ];
  const timeText = (value) => {
    if (!value) return "";
    const match = String(value).match(/^(\d{1,2}):(\d{2})/);
    return match ? `${match[1].padStart(2, "0")}:${match[2]}` : String(value).slice(0, 5);
  };
  const lastRow = Math.max(data.length + 1, 2);
  const lastColumn = columnName(columns.length - 1);
  const header = `<row r="1" ht="30" customHeight="1">${columns.map((column, i) => xlsxCell(columnName(i) + "1", column.title, column.align === "center" ? 3 : 2)).join("")}</row>`;
  const rows = [header];
  data.forEach((item, index) => {
    const rowNumber = index + 2;
    const values = [
      dateToExcelSerial(item.item_date),
      [timeText(item.start_time), timeText(item.end_time)].filter(Boolean).join(" - "),
      item.title,
      item.location,
      item.pic_name,
      item.notes,
      item.sort_order == null ? null : Number(item.sort_order),
    ];
    const cells = values
      .map((value, colIndex) => {
        const style = colIndex === 0 ? 4 : colIndex === 6 ? 5 : columns[colIndex].align === "center" ? 3 : 1;
        const allowNumber = columns[colIndex].kind === "date" || columns[colIndex].kind === "number";
        return xlsxValueCell(columnName(colIndex) + rowNumber, value, style, allowNumber);
      })
      .join("");
    rows.push(`<row r="${rowNumber}" ht="22" customHeight="1">${cells}</row>`);
  });
  if (data.length === 0) {
    rows.push(`<row r="2">${columns.map((column, i) => xlsxValueCell(columnName(i) + "2", null, i === 0 ? 4 : i === 6 ? 5 : column.align === "center" ? 3 : 1, false)).join("")}</row>`);
  }
  const styles =
    `${XML_DECL}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    '<numFmts count="1"><numFmt numFmtId="165" formatCode="dd mmm yyyy"/></numFmts>' +
    BASE_FONT_AND_FILL_XML("FF000000", true) +
    '<cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>' +
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '<xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
    `</cellXfs>${STYLE_FOOTER_XML()}`;
  return buildSingleSheetPackage({
    sheetName: "Rundown Acara",
    tableName: "ScheduleData",
    columns,
    lastColumn,
    lastRow,
    styles,
    sheet: sheetXml({ lastColumn, lastRow, columns, rows, showGridLines: true, autoFilter: true }),
    showRowStripes: false,
  });
}

export function buildTasksWorkbook(data) {
  const columns = [
    { key: "title", title: "Tugas", width: 28, align: "left" },
    { key: "description", title: "Deskripsi", width: 34, align: "left" },
    { key: "assignee_name", title: "PIC", width: 18, align: "left" },
    { key: "due_date", title: "Deadline", width: 16, align: "center" },
    { key: "priority_label", title: "Prioritas", width: 14, align: "center" },
    { key: "status_label", title: "Status", width: 20, align: "center" },
    { key: "notes", title: "Catatan", width: 34, align: "left" },
  ];
  const lastRow = Math.max(data.length + 1, 2);
  const lastColumn = columnName(columns.length - 1);
  const header = `<row r="1" ht="28" customHeight="1">${columns.map((column, i) => xlsxCell(columnName(i) + "1", column.title, column.align === "center" ? 3 : 2)).join("")}</row>`;
  const rows = [header];
  data.forEach((task, index) => {
    const rowNumber = index + 2;
    const values = [task.title, task.description, task.assignee_name, dateToExcelSerial(task.due_date), task.priority_label, task.status_label, task.notes];
    const cells = values
      .map((value, colIndex) => xlsxValueCell(columnName(colIndex) + rowNumber, value, colIndex === 3 ? 4 : colIndex === 4 || colIndex === 5 ? 5 : 1))
      .join("");
    rows.push(`<row r="${rowNumber}" ht="24" customHeight="1">${cells}</row>`);
  });
  if (data.length === 0) {
    rows.push(`<row r="2">${columns.map((_, i) => xlsxValueCell(columnName(i) + "2", null, i === 3 ? 4 : i === 4 || i === 5 ? 5 : 1)).join("")}</row>`);
  }
  const conditionalFormatting =
    '<conditionalFormatting sqref="E2:E1048576"><cfRule type="expression" dxfId="0" priority="1"><formula>$E2="Tinggi"</formula></cfRule><cfRule type="expression" dxfId="1" priority="2"><formula>$E2="Sedang"</formula></cfRule><cfRule type="expression" dxfId="2" priority="3"><formula>$E2="Rendah"</formula></cfRule></conditionalFormatting>' +
    '<conditionalFormatting sqref="F2:F1048576"><cfRule type="expression" dxfId="3" priority="4"><formula>$F2="Selesai"</formula></cfRule><cfRule type="expression" dxfId="4" priority="5"><formula>$F2="Sedang dikerjakan"</formula></cfRule><cfRule type="expression" dxfId="5" priority="6"><formula>$F2="Belum mulai"</formula></cfRule></conditionalFormatting>' +
    '<conditionalFormatting sqref="D2:D1048576"><cfRule type="expression" dxfId="6" priority="7"><formula>AND($D2&lt;&gt;"",$D2&lt;TODAY(),$F2&lt;&gt;"Selesai")</formula></cfRule></conditionalFormatting>';
  const dxfs =
    '<dxfs count="7">' +
    '<dxf><font><b/><color rgb="FFC00000"/></font></dxf>' +
    '<dxf><font><b/><color rgb="FF9C5700"/></font></dxf>' +
    '<dxf><font><b/><color rgb="FF00703C"/></font></dxf>' +
    '<dxf><font><b/><color rgb="FF0070C0"/></font></dxf>' +
    '<dxf><font><b/><color rgb="FF595959"/></font></dxf>' +
    '<dxf><font><b/><color rgb="FFC00000"/></font></dxf>' +
    '<dxf><font><b/><color rgb="FFC00000"/></font></dxf>' +
    "</dxfs>";
  const styles =
    `${XML_DECL}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    '<numFmts count="1"><numFmt numFmtId="165" formatCode="dd mmm yyyy"/></numFmts>' +
    BASE_FONT_AND_FILL_XML("FF000000", true) +
    '<cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>' +
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '<xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
    `</cellXfs>${STYLE_FOOTER_XML(dxfs)}`;
  return buildSingleSheetPackage({
    sheetName: "Daftar Tugas",
    tableName: "TaskData",
    columns,
    lastColumn,
    lastRow,
    styles,
    sheet: sheetXml({ lastColumn, lastRow, columns, rows, extra: conditionalFormatting }),
    showRowStripes: false,
  });
}

export function buildProcurementWorkbook(data) {
  const columns = [
    { key: "name", title: "Nama kebutuhan", width: 24, align: "left" },
    { key: "specification", title: "Spesifikasi", width: 30, align: "left" },
    { key: "quantity", title: "Jumlah", width: 10, align: "center", numeric: true },
    { key: "unit", title: "Satuan", width: 10, align: "center" },
    { key: "est_unit_price", title: "Estimasi harga satuan", width: 18, align: "right", numeric: true, currency: true },
    { key: "actual_unit_price", title: "Harga aktual satuan", width: 18, align: "right", numeric: true, currency: true },
    { key: "pic_name", title: "PIC", width: 20, align: "left" },
    { key: "status_label", title: "Status", width: 16, align: "center" },
    { key: "supplier", title: "Supplier", width: 18, align: "left" },
    { key: "notes", title: "Catatan", width: 32, align: "left" },
  ];
  const lastRow = Math.max(data.length + 1, 2);
  const lastColumn = columnName(columns.length - 1);
  const cellStyle = (column) => (column.currency ? 3 : column.numeric || column.align === "center" ? 2 : 1);
  const header = `<row r="1" ht="30" customHeight="1">${columns.map((column, i) => xlsxCell(columnName(i) + "1", column.title, column.align === "center" ? 5 : 4)).join("")}</row>`;
  const rows = [header];
  data.forEach((item, index) => {
    const rowNumber = index + 2;
    const cells = columns
      .map((column, colIndex) => xlsxValueCell(columnName(colIndex) + rowNumber, item[column.key], cellStyle(column)))
      .join("");
    rows.push(`<row r="${rowNumber}" ht="22" customHeight="1">${cells}</row>`);
  });
  if (data.length === 0) {
    rows.push(`<row r="2">${columns.map((column, i) => xlsxValueCell(columnName(i) + "2", null, cellStyle(column))).join("")}</row>`);
  }
  const styles =
    `${XML_DECL}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    '<numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;Rp &quot;#,##0;[Red]-&quot;Rp &quot;#,##0;&quot;Rp &quot;0"/></numFmts>' +
    BASE_FONT_AND_FILL_XML("FF000000", true) +
    '<cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>' +
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
    `</cellXfs>${STYLE_FOOTER_XML()}`;
  return buildSingleSheetPackage({
    sheetName: "Pengadaan",
    tableName: "ProcurementData",
    columns,
    lastColumn,
    lastRow,
    styles,
    sheet: sheetXml({ lastColumn, lastRow, columns, rows }),
    showRowStripes: true,
  });
}
