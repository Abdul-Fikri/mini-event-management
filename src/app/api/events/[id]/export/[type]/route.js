import { requireGroup } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const exports = {
  members: {
    filename: "anggota-panitia",
    headers: ["Nama", "Kontak"],
    map: row => [row.full_name, row.contact],
    query: (db, eventId, groupId) => db.from("members").select("full_name,contact,account_email").eq("group_id", groupId).order("full_name"),
    eventScoped: false,
  },
  committee: {
    filename: "susunan-panitia",
    headers: ["Nama anggota", "Kontak", "Divisi", "Jabatan", "Tanggung jawab"],
    map: row => [row.member?.full_name, row.member?.contact, row.division, row.position_title, row.responsibility],
    query: (db, eventId, groupId) => db.from("event_members").select("division,position_title,responsibility,member:members(full_name,contact)").eq("event_id", eventId).eq("group_id", groupId).order("created_at"),
  },
  schedule: {
    filename: "rundown",
    headers: ["Tanggal", "Waktu mulai", "Waktu selesai", "Agenda", "Lokasi", "PIC", "Catatan", "Urutan"],
    map: row => [row.item_date, row.start_time, row.end_time, row.title, row.location, row.pic?.full_name, row.notes, row.sort_order],
    query: (db, eventId, groupId) => db.from("schedule_items").select("item_date,start_time,end_time,title,location,notes,sort_order,pic:members!schedule_items_pic_member_id_group_id_fkey(full_name)").eq("event_id", eventId).eq("group_id", groupId).order("item_date").order("start_time").order("sort_order"),
  },
  tasks: {
    filename: "daftar-tugas",
    headers: ["Tugas", "Deskripsi", "PIC", "Deadline", "Prioritas", "Status", "Catatan"],
    map: row => [row.title, row.description, row.assignee?.full_name, row.due_date, row.priority, row.status, row.notes],
    query: (db, eventId, groupId) => db.from("tasks").select("title,description,due_date,priority,status,notes,assignee:members!tasks_assigned_to_group_id_fkey(full_name)").eq("event_id", eventId).eq("group_id", groupId).order("due_date").order("created_at"),
  },
  procurement: {
    filename: "pengadaan",
    headers: ["Nama kebutuhan", "Spesifikasi", "Jumlah", "Satuan", "Estimasi harga satuan", "Harga aktual satuan", "PIC", "Status", "Supplier", "Catatan"],
    map: row => [row.name, row.specification, row.quantity, row.unit, row.est_unit_price, row.actual_unit_price, row.pic?.full_name, row.status, row.supplier, row.notes],
    query: (db, eventId, groupId) => db.from("procurement_items").select("name,specification,quantity,unit,est_unit_price,actual_unit_price,status,supplier,notes,pic:members!procurement_items_pic_member_id_group_id_fkey(full_name)").eq("event_id", eventId).eq("group_id", groupId).order("created_at"),
  },
  finance: {
    filename: "transaksi-keuangan",
    headers: ["Jenis", "Tanggal", "Deskripsi", "Nominal", "Kategori", "Dicatat oleh", "Referensi"],
    map: row => [row.type === "income" ? "Pemasukan" : "Pengeluaran", row.trx_date, row.description, row.amount, row.category?.name, row.recorder?.full_name, row.reference],
    query: (db, eventId, groupId) => db.from("transactions").select("type,trx_date,description,amount,reference,category:budget_categories!transactions_category_id_event_id_fkey(name),recorder:members!transactions_recorded_by_group_id_fkey(full_name)").eq("event_id", eventId).eq("group_id", groupId).order("trx_date", { ascending: false }).order("created_at", { ascending: false }),
  },
};


function xmlText(value) {
  return String(value ?? "").replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function xlsxCell(ref, value, style = 1) {
  const styleAttr = style ? ` s="${style}"` : "";
  if (value && typeof value === "object" && value.formula) return `<c r="${ref}"${styleAttr}><f>${xmlText(value.formula)}</f><v>0</v></c>`;
  if (value == null || value === "") return `<c r="${ref}"${styleAttr}/>`;
  if (typeof value === "number" && Number.isFinite(value)) return `<c r="${ref}"${styleAttr}><v>${value}</v></c>`;
  return `<c r="${ref}" t="inlineStr"${styleAttr}><is><t xml:space="preserve">${xmlText(value)}</t></is></c>`;
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function zip(files) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const nameBytes = Buffer.from(name, "utf8");
    const data = Buffer.from(text, "utf8");
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);
    localParts.push(local, nameBytes, data);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBytes.length, 28);
    central.writeUInt32LE(offset, 42);
    centralParts.push(central, nameBytes);
    offset += local.length + nameBytes.length + data.length;
  }
  const directory = Buffer.concat(centralParts);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(Object.keys(files).length, 8);
  end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...localParts, directory, end]);
}

function buildMembersWorkbook(data) {
  const columns = [
    { key: "full_name", title: "Nama lengkap", width: 32 },
    { key: "contact", title: "Kontak", width: 28 },
    { key: "account_email", title: "Email akun", width: 36 },
  ];
  const rows = [`<row r="1" ht="28" customHeight="1">${columns.map((column, index) => xlsxCell(String.fromCharCode(65 + index) + "1", column.title)).join("")}</row>`];
  data.forEach((member, index) => {
    const rowNumber = index + 2;
    rows.push(`<row r="${rowNumber}" ht="22" customHeight="1">${columns.map((column, colIndex) => xlsxCell(String.fromCharCode(65 + colIndex) + rowNumber, member[column.key])).join("")}</row>`);
  });
  const lastRow = Math.max(data.length + 1, 1);
  const tableLastRow = Math.max(data.length + 1, 2);
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<dimension ref="A1:C${tableLastRow}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="20"/><cols>${columns.map((column, index) => `<col min="${index + 1}" max="${index + 1}" width="${column.width}" customWidth="1"/>`).join("")}</cols>
<sheetData>${rows.join("")}${data.length === 0 ? '<row r="2"><c r="A2"/><c r="B2"/><c r="C2"/></row>' : ""}</sheetData>
<pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><tableParts count="1"><tablePart r:id="rId1"/></tableParts>
</worksheet>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="1"><font><sz val="11"/><name val="Aptos"/></font></fonts>
<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF000000"/></left><right style="thin"><color rgb="FF000000"/></right><top style="thin"><color rgb="FF000000"/></top><bottom style="thin"><color rgb="FF000000"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
<tableStyles count="0" defaultTableStyle="TableStyleMedium2" defaultPivotStyle="PivotStyleLight16"/>
</styleSheet>`;
  return zip({
    "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/tables/table1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml"/></Types>`,
    "_rels/.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Data Anggota" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": styles,
    "xl/worksheets/sheet1.xml": sheet,
    "xl/worksheets/_rels/sheet1.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/table" Target="../tables/table1.xml"/></Relationships>`,
    "xl/tables/table1.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><table xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" id="1" name="MemberData" displayName="MemberData" ref="A1:C${tableLastRow}" totalsRowShown="0"><autoFilter ref="A1:C${tableLastRow}"/><tableColumns count="3"><tableColumn id="1" name="Nama lengkap"/><tableColumn id="2" name="Kontak"/><tableColumn id="3" name="Email akun"/></tableColumns><tableStyleInfo name="TableStyleMedium2" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/></table>`,
  });
}


function buildCommitteeWorkbook(data) {
  const columns = [
    { key: "member_name", title: "Nama anggota", width: 30 },
    { key: "contact", title: "Kontak", width: 22 },
    { key: "division", title: "Divisi", width: 24 },
    { key: "position_title", title: "Jabatan", width: 26 },
    { key: "responsibility", title: "Tanggung jawab", width: 44 },
  ];
  const columnName = index => {
    let name = "";
    for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) name = String.fromCharCode(65 + ((n - 1) % 26)) + name;
    return name;
  };
  const lastRow = Math.max(data.length + 1, 2);
  const lastColumn = columnName(columns.length - 1);
  const rows = [`<row r="1" ht="28" customHeight="1">${columns.map((column, index) => xlsxCell(columnName(index) + "1", column.title)).join("")}</row>`];
  data.forEach((assignment, index) => {
    const rowNumber = index + 2;
    rows.push(`<row r="${rowNumber}" ht="22" customHeight="1">${columns.map((column, colIndex) => xlsxCell(columnName(colIndex) + rowNumber, assignment[column.key])).join("")}</row>`);
  });
  if (data.length === 0) rows.push(`<row r="2">${columns.map((_, index) => `<c r="${columnName(index)}2" s="1"/>`).join("")}</row>`);
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<dimension ref="A1:${lastColumn}${lastRow}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="20"/><cols>${columns.map((column, index) => `<col min="${index + 1}" max="${index + 1}" width="${column.width}" customWidth="1"/>`).join("")}</cols>
<sheetData>${rows.join("")}</sheetData><pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><tableParts count="1"><tablePart r:id="rId1"/></tableParts>
</worksheet>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="1"><font><sz val="11"/><name val="Aptos"/></font></fonts>
<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF000000"/></left><right style="thin"><color rgb="FF000000"/></right><top style="thin"><color rgb="FF000000"/></top><bottom style="thin"><color rgb="FF000000"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles><tableStyles count="0" defaultTableStyle="TableStyleMedium2" defaultPivotStyle="PivotStyleLight16"/>
</styleSheet>`;
  const tableColumns = columns.map((column, index) => `<tableColumn id="${index + 1}" name="${xmlText(column.title)}"/>`).join("");
  return zip({
    "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/tables/table1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml"/></Types>`,
    "_rels/.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Susunan Panitia" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": styles,
    "xl/worksheets/sheet1.xml": sheet,
    "xl/worksheets/_rels/sheet1.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/table" Target="../tables/table1.xml"/></Relationships>`,
    "xl/tables/table1.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><table xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" id="1" name="CommitteeData" displayName="CommitteeData" ref="A1:${lastColumn}${lastRow}" totalsRowShown="0"><autoFilter ref="A1:${lastColumn}${lastRow}"/><tableColumns count="${columns.length}">${tableColumns}</tableColumns><tableStyleInfo name="TableStyleMedium2" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/></table>`,
  });
}


function buildScheduleWorkbook(data) {
  const columns = [
    { key: "item_date", title: "Tanggal", width: 16 },
    { key: "start_time", title: "Waktu mulai", width: 16 },
    { key: "end_time", title: "Waktu selesai", width: 16 },
    { key: "title", title: "Agenda", width: 38 },
    { key: "location", title: "Lokasi", width: 28 },
    { key: "pic_name", title: "PIC", width: 26 },
    { key: "notes", title: "Catatan", width: 42 },
    { key: "sort_order", title: "Urutan", width: 12 },
  ];
  const columnName = index => {
    let name = "";
    for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) name = String.fromCharCode(65 + ((n - 1) % 26)) + name;
    return name;
  };
  const lastRow = Math.max(data.length + 1, 2);
  const lastColumn = columnName(columns.length - 1);
  const rows = [`<row r="1" ht="28" customHeight="1">${columns.map((column, index) => xlsxCell(columnName(index) + "1", column.title)).join("")}</row>`];
  data.forEach((item, index) => {
    const rowNumber = index + 2;
    rows.push(`<row r="${rowNumber}" ht="22" customHeight="1">${columns.map((column, colIndex) => xlsxCell(columnName(colIndex) + rowNumber, item[column.key])).join("")}</row>`);
  });
  if (data.length === 0) rows.push(`<row r="2">${columns.map((_, index) => `<c r="${columnName(index)}2" s="1"/>`).join("")}</row>`);
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<dimension ref="A1:${lastColumn}${lastRow}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="20"/><cols>${columns.map((column, index) => `<col min="${index + 1}" max="${index + 1}" width="${column.width}" customWidth="1"/>`).join("")}</cols>
<sheetData>${rows.join("")}</sheetData><pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><tableParts count="1"><tablePart r:id="rId1"/></tableParts>
</worksheet>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="1"><font><sz val="11"/><name val="Aptos"/></font></fonts>
<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF000000"/></left><right style="thin"><color rgb="FF000000"/></right><top style="thin"><color rgb="FF000000"/></top><bottom style="thin"><color rgb="FF000000"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles><tableStyles count="0" defaultTableStyle="TableStyleMedium2" defaultPivotStyle="PivotStyleLight16"/>
</styleSheet>`;
  const tableColumns = columns.map((column, index) => `<tableColumn id="${index + 1}" name="${xmlText(column.title)}"/>`).join("");
  return zip({
    "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/tables/table1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml"/></Types>`,
    "_rels/.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Rundown Acara" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": styles,
    "xl/worksheets/sheet1.xml": sheet,
    "xl/worksheets/_rels/sheet1.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/table" Target="../tables/table1.xml"/></Relationships>`,
    "xl/tables/table1.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><table xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" id="1" name="ScheduleData" displayName="ScheduleData" ref="A1:${lastColumn}${lastRow}" totalsRowShown="0"><autoFilter ref="A1:${lastColumn}${lastRow}"/><tableColumns count="${columns.length}">${tableColumns}</tableColumns><tableStyleInfo name="TableStyleMedium2" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/></table>`,
  });
}


function buildTasksWorkbook(data) {
  const columns = [
    { key: "title", title: "Tugas", width: 36 },
    { key: "description", title: "Deskripsi", width: 42 },
    { key: "assignee_name", title: "PIC", width: 26 },
    { key: "due_date", title: "Deadline", width: 18 },
    { key: "priority_label", title: "Prioritas", width: 16 },
    { key: "status_label", title: "Status", width: 24 },
    { key: "notes", title: "Catatan", width: 38 },
  ];
  const columnName = index => {
    let name = "";
    for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) name = String.fromCharCode(65 + ((n - 1) % 26)) + name;
    return name;
  };
  const lastRow = Math.max(data.length + 1, 2);
  const lastColumn = columnName(columns.length - 1);
  const rows = [`<row r="1" ht="28" customHeight="1">${columns.map((column, index) => xlsxCell(columnName(index) + "1", column.title)).join("")}</row>`];
  data.forEach((task, index) => {
    const rowNumber = index + 2;
    rows.push(`<row r="${rowNumber}" ht="22" customHeight="1">${columns.map((column, colIndex) => xlsxCell(columnName(colIndex) + rowNumber, task[column.key])).join("")}</row>`);
  });
  if (data.length === 0) rows.push(`<row r="2">${columns.map((_, index) => `<c r="${columnName(index)}2" s="1"/>`).join("")}</row>`);
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<dimension ref="A1:${lastColumn}${lastRow}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="20"/><cols>${columns.map((column, index) => `<col min="${index + 1}" max="${index + 1}" width="${column.width}" customWidth="1"/>`).join("")}</cols>
<sheetData>${rows.join("")}</sheetData><pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><tableParts count="1"><tablePart r:id="rId1"/></tableParts>
</worksheet>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="1"><font><sz val="11"/><name val="Aptos"/></font></fonts>
<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF000000"/></left><right style="thin"><color rgb="FF000000"/></right><top style="thin"><color rgb="FF000000"/></top><bottom style="thin"><color rgb="FF000000"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles><tableStyles count="0" defaultTableStyle="TableStyleMedium2" defaultPivotStyle="PivotStyleLight16"/>
</styleSheet>`;
  const tableColumns = columns.map((column, index) => `<tableColumn id="${index + 1}" name="${xmlText(column.title)}"/>`).join("");
  return zip({
    "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/tables/table1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml"/></Types>`,
    "_rels/.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Daftar Tugas" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": styles,
    "xl/worksheets/sheet1.xml": sheet,
    "xl/worksheets/_rels/sheet1.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/table" Target="../tables/table1.xml"/></Relationships>`,
    "xl/tables/table1.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><table xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" id="1" name="TaskData" displayName="TaskData" ref="A1:${lastColumn}${lastRow}" totalsRowShown="0"><autoFilter ref="A1:${lastColumn}${lastRow}"/><tableColumns count="${columns.length}">${tableColumns}</tableColumns><tableStyleInfo name="TableStyleMedium2" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/></table>`,
  });
}

function buildProcurementWorkbook(data) {
  const columns = [
    { key: "name", title: "Nama kebutuhan", width: 34 },
    { key: "specification", title: "Spesifikasi", width: 42 },
    { key: "quantity", title: "Jumlah", width: 14 },
    { key: "unit", title: "Satuan", width: 16 },
    { key: "est_unit_price", title: "Estimasi harga satuan", width: 24 },
    { key: "actual_unit_price", title: "Harga aktual satuan", width: 24 },
    { key: "pic_name", title: "PIC", width: 26 },
    { key: "status_label", title: "Status", width: 22 },
    { key: "supplier", title: "Supplier", width: 30 },
    { key: "notes", title: "Catatan", width: 40 },
  ];
  const columnName = index => {
    let name = "";
    for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) name = String.fromCharCode(65 + ((n - 1) % 26)) + name;
    return name;
  };
  const lastRow = Math.max(data.length + 1, 2);
  const lastColumn = columnName(columns.length - 1);
  const rows = [`<row r="1" ht="28" customHeight="1">${columns.map((column, index) => xlsxCell(columnName(index) + "1", column.title)).join("")}</row>`];
  data.forEach((item, index) => {
    const rowNumber = index + 2;
    rows.push(`<row r="${rowNumber}" ht="22" customHeight="1">${columns.map((column, colIndex) => xlsxCell(columnName(colIndex) + rowNumber, item[column.key])).join("")}</row>`);
  });
  if (data.length === 0) rows.push(`<row r="2">${columns.map((_, index) => `<c r="${columnName(index)}2" s="1"/>`).join("")}</row>`);
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<dimension ref="A1:${lastColumn}${lastRow}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="20"/><cols>${columns.map((column, index) => `<col min="${index + 1}" max="${index + 1}" width="${column.width}" customWidth="1"/>`).join("")}</cols>
<sheetData>${rows.join("")}</sheetData><pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><tableParts count="1"><tablePart r:id="rId1"/></tableParts>
</worksheet>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="1"><font><sz val="11"/><name val="Aptos"/></font></fonts>
<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF000000"/></left><right style="thin"><color rgb="FF000000"/></right><top style="thin"><color rgb="FF000000"/></top><bottom style="thin"><color rgb="FF000000"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles><tableStyles count="0" defaultTableStyle="TableStyleMedium2" defaultPivotStyle="PivotStyleLight16"/>
</styleSheet>`;
  const tableColumns = columns.map((column, index) => `<tableColumn id="${index + 1}" name="${xmlText(column.title)}"/>`).join("");
  return zip({
    "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/tables/table1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml"/></Types>`,
    "_rels/.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Pengadaan" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": styles,
    "xl/worksheets/sheet1.xml": sheet,
    "xl/worksheets/_rels/sheet1.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/table" Target="../tables/table1.xml"/></Relationships>`,
    "xl/tables/table1.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><table xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" id="1" name="ProcurementData" displayName="ProcurementData" ref="A1:${lastColumn}${lastRow}" totalsRowShown="0"><autoFilter ref="A1:${lastColumn}${lastRow}"/><tableColumns count="${columns.length}">${tableColumns}</tableColumns><tableStyleInfo name="TableStyleMedium2" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/></table>`,
  });
}

function buildFinanceWorkbook(data, summary, categoryRows) {
  const columns = [
    { key: "type_label", title: "Jenis", width: 18 },
    { key: "trx_date", title: "Tanggal", width: 18 },
    { key: "description", title: "Deskripsi", width: 42 },
    { key: "amount_label", title: "Nominal", width: 24 },
    { key: "category_name", title: "Kategori", width: 28 },
    { key: "recorder_name", title: "Dicatat oleh", width: 28 },
    { key: "reference", title: "Referensi", width: 32 },
  ];
  const columnName = index => {
    let name = "";
    for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) name = String.fromCharCode(65 + ((n - 1) % 26)) + name;
    return name;
  };
  const lastRow = Math.max(data.length + 1, 2);
  const lastColumn = columnName(columns.length - 1);
  const rows = [`<row r="1" ht="28" customHeight="1">${columns.map((column, index) => xlsxCell(columnName(index) + "1", column.title)).join("")}</row>`];
  data.forEach((item, index) => {
    const rowNumber = index + 2;
    rows.push(`<row r="${rowNumber}" ht="22" customHeight="1">${columns.map((column, colIndex) => xlsxCell(columnName(colIndex) + rowNumber, item[column.key])).join("")}</row>`);
  });
  if (data.length === 0) rows.push(`<row r="2">${columns.map((_, index) => `<c r="${columnName(index)}2" s="1"/>`).join("")}</row>`);
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<dimension ref="A1:${lastColumn}${lastRow}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="20"/><cols>${columns.map((column, index) => `<col min="${index + 1}" max="${index + 1}" width="${column.width}" customWidth="1"/>`).join("")}</cols>
<sheetData>${rows.join("")}</sheetData><pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><tableParts count="1"><tablePart r:id="rId1"/></tableParts>
</worksheet>`;
  const categoryStart = 16;
  const totalRow = categoryStart + categoryRows.length;
  const summaryRows = Array(totalRow + 1).fill(null);
  summaryRows[0] = ["Ringkasan Keuangan Event"];
  summaryRows[1] = ["Semua angka dihitung otomatis dari sheet Riwayat Transaksi. Sel bertulisan biru = input manual."];
  summaryRows[3] = ["Indikator", "Nilai"];
  summaryRows[4] = ["Target anggaran event", summary.targetBudget];
  summaryRows[5] = ["Total anggaran kategori", { formula: "B" + totalRow }];
  summaryRows[6] = ["Total pemasukan", { formula: 'SUMIFS(\'Riwayat Transaksi\'!$D$2:$D$1000,\'Riwayat Transaksi\'!$A$2:$A$1000,"Pemasukan")' }];
  summaryRows[7] = ["Total pengeluaran aktual", { formula: 'SUMIFS(\'Riwayat Transaksi\'!$D$2:$D$1000,\'Riwayat Transaksi\'!$A$2:$A$1000,"Pengeluaran")' }];
  summaryRows[8] = ["Komitmen pengadaan (status Dipesan)", { formula: "D" + totalRow }];
  summaryRows[9] = ["Sisa anggaran setelah aktual + komitmen", { formula: "B5-B8-B9" }];
  summaryRows[10] = ["Saldo kas (pemasukan - pengeluaran)", { formula: "B7-B8" }];
  summaryRows[11] = ["Jumlah transaksi", { formula: 'COUNTA(\'Riwayat Transaksi\'!$A$2:$A$1000)' }];
  summaryRows[13] = ["Rincian Anggaran per Kategori"];
  summaryRows[14] = ["Kategori", "Anggaran", "Pengeluaran aktual", "Komitmen pengadaan", "Sisa anggaran"];
  categoryRows.forEach((category, index) => {
    const row = categoryStart + index;
    summaryRows[row - 1] = [category.name, Number(category.budget || 0), { formula: 'SUMIFS(\'Riwayat Transaksi\'!$D$2:$D$1000,\'Riwayat Transaksi\'!$A$2:$A$1000,"Pengeluaran",\'Riwayat Transaksi\'!$E$2:$E$1000,A' + row + ')' }, Number(category.commitment || 0), { formula: "B" + row + "-C" + row + "-D" + row }];
  });
  summaryRows[totalRow - 1] = ["Total", { formula: "SUM(B" + categoryStart + ":B" + (totalRow - 1) + ")" }, { formula: "SUM(C" + categoryStart + ":C" + (totalRow - 1) + ")" }, { formula: "SUM(D" + categoryStart + ":D" + (totalRow - 1) + ")" }, { formula: "SUM(E" + categoryStart + ":E" + (totalRow - 1) + ")" }];
  summaryRows[totalRow] = [{ formula: 'IF(C' + totalRow + '=B8,"✓ Total per kategori sesuai dengan total pengeluaran","⚠ Ada pengeluaran dengan kategori yang belum terdaftar di tabel ini")' }];
  const summarySheetRows = summaryRows.map((row, index) => {
    if (!row) return "";
    const rowNumber = index + 1;
    const rowStyles = rowNumber === 1 ? [1] : rowNumber === 2 ? [2] : rowNumber === 4 ? [4, 5] : rowNumber === 14 ? [1] : rowNumber === 15 ? [4, 5, 5, 5, 5] : rowNumber === 5 ? [6, 7] : rowNumber >= categoryStart && rowNumber < totalRow ? [10, 11, 12, 11, 12] : rowNumber === totalRow ? [13, 13, 13, 13, 13] : rowNumber === totalRow + 1 ? [2] : [6, 8];
    const height = [1, 15].includes(rowNumber) ? ' ht="28" customHeight="1"' : rowNumber === 4 ? ' ht="24" customHeight="1"' : ([5,6,7,8,9,10,11,12].includes(rowNumber) || (rowNumber >= categoryStart && rowNumber <= totalRow)) ? ' ht="22" customHeight="1"' : "";
    return '<row r="' + rowNumber + '"' + height + '>' + row.map((value, colIndex) => xlsxCell(columnName(colIndex) + rowNumber, value, rowStyles[colIndex] ?? 1)).join("") + "</row>";
  });
  const summaryLastRow = totalRow + 1;
  const summarySheet = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="A1:E' + summaryLastRow + '"/><sheetViews><sheetView workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="22"/><cols><col min="1" max="1" width="42" customWidth="1"/><col min="2" max="2" width="20" customWidth="1"/><col min="3" max="3" width="22" customWidth="1"/><col min="4" max="4" width="22" customWidth="1"/><col min="5" max="5" width="20" customWidth="1"/></cols><sheetData>' + summarySheetRows.join("") + '</sheetData><pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/></worksheet>';
  const tableColumns = columns.map((column, index) => `<tableColumn id="${index + 1}" name="${xmlText(column.title)}"/>`).join("");
  return zip({
    "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/tables/table1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml"/></Types>`,
    "_rels/.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Ringkasan" sheetId="1" r:id="rId1"/><sheet name="Riwayat Transaksi" sheetId="2" r:id="rId2"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": styles,
    "xl/worksheets/sheet1.xml": summarySheet,
    "xl/worksheets/sheet2.xml": sheet,
    "xl/worksheets/_rels/sheet2.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/table" Target="../tables/table1.xml"/></Relationships>`,
    "xl/tables/table1.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><table xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" id="1" name="FinanceData" displayName="FinanceData" ref="A1:${lastColumn}${lastRow}" totalsRowShown="0"><autoFilter ref="A1:${lastColumn}${lastRow}"/><tableColumns count="${columns.length}">${tableColumns}</tableColumns><tableStyleInfo name="TableStyleMedium2" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/></table>`,
  });
}

function csvCell(value) {
  let text = value == null ? "" : String(value);
  if (/^[\s]*[=+@]/.test(text) || /^[\s]*-/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}

function safeFilename(value) {
  return String(value || "event").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "event";
}

export async function GET(_request, { params }) {
  const { id, type } = await params;
  const config = exports[type];
  if (!config) return new Response("Jenis ekspor tidak ditemukan.", { status: 404 });

  const { group } = await requireGroup();
  const supabase = await createClient();
  const { data: event, error: eventError } = await supabase.from("events").select("id,name,target_budget").eq("id", id).eq("group_id", group.id).maybeSingle();
  if (eventError || !event) return new Response("Event tidak ditemukan.", { status: 404 });

  const { data, error } = await config.query(supabase, id, group.id);
  if (error) {
    console.error("[event-csv-export]", type, error.code, error.message);
    return new Response("Data gagal diekspor.", { status: 500 });
  }

  if (type === "members") {
    const workbook = buildMembersWorkbook(data ?? []);
    const filename = safeFilename(event.name) + "-data-anggota.xlsx";
    return new Response(workbook, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="' + filename + '"',
        "Cache-Control": "private, no-store",
      },
    });
  }

  if (type === "committee") {
    const committeeRows = (data ?? []).map(row => ({
      member_name: row.member?.full_name,
      contact: row.member?.contact,
      division: row.division,
      position_title: row.position_title,
      responsibility: row.responsibility,
    }));
    const workbook = buildCommitteeWorkbook(committeeRows);
    const filename = safeFilename(event.name) + "-susunan-panitia.xlsx";
    return new Response(workbook, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="' + filename + '"',
        "Cache-Control": "private, no-store",
      },
    });
  }

  if (type === "schedule") {
    const scheduleRows = (data ?? []).map(item => ({
      item_date: item.item_date,
      start_time: item.start_time,
      end_time: item.end_time,
      title: item.title,
      location: item.location,
      pic_name: item.pic?.full_name,
      notes: item.notes,
      sort_order: item.sort_order,
    }));
    const workbook = buildScheduleWorkbook(scheduleRows);
    const filename = safeFilename(event.name) + "-rundown.xlsx";
    return new Response(workbook, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="' + filename + '"',
        "Cache-Control": "private, no-store",
      },
    });
  }

  if (type === "finance") {
    const [budgetResult, procurementResult] = await Promise.all([
      supabase.from("budget_categories").select("id,name,planned_amount").eq("event_id", id).eq("group_id", group.id).order("name"),
      supabase.from("procurement_items").select("category_id,status,quantity,est_unit_price,procurement_type").eq("event_id", id).eq("group_id", group.id),
    ]);
    if (budgetResult.error || procurementResult.error) {
      const queryError = budgetResult.error ?? procurementResult.error;
      console.error("[event-finance-export]", queryError.code, queryError.message);
      return new Response("Ringkasan keuangan gagal diekspor.", { status: 500 });
    }
    const transactions = data ?? [];
    const categories = budgetResult.data ?? [];
    const procurementItems = procurementResult.data ?? [];
    const income = transactions.filter(row => row.type === "income").reduce((sum, row) => sum + Number(row.amount || 0), 0);
    const expense = transactions.filter(row => row.type === "expense").reduce((sum, row) => sum + Number(row.amount || 0), 0);
    const commitmentItems = procurementItems.filter(item => item.procurement_type === "purchase" && item.status === "ordered");
    const commitment = commitmentItems.reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.est_unit_price || 0), 0);
    const categoryBudget = categories.reduce((sum, category) => sum + Number(category.planned_amount || 0), 0);
    const categoryActual = new Map();
    const categoryCommitments = new Map();
    transactions.filter(row => row.type === "expense").forEach(row => {
      if (row.category_id) categoryActual.set(row.category_id, (categoryActual.get(row.category_id) || 0) + Number(row.amount || 0));
    });
    commitmentItems.forEach(item => {
      if (item.category_id) categoryCommitments.set(item.category_id, (categoryCommitments.get(item.category_id) || 0) + Number(item.quantity || 0) * Number(item.est_unit_price || 0));
    });
    const categoryRows = categories.map(category => {
      const actual = categoryActual.get(category.id) || 0;
      const committed = categoryCommitments.get(category.id) || 0;
      const budget = Number(category.planned_amount || 0);
      return { name: category.name, budget: "Rp " + budget.toLocaleString("id-ID"), actual: "Rp " + actual.toLocaleString("id-ID"), commitment: "Rp " + committed.toLocaleString("id-ID"), remaining: "Rp " + (budget - actual - committed).toLocaleString("id-ID") };
    });
    const uncategorizedActual = transactions.filter(row => row.type === "expense" && !row.category_id).reduce((sum, row) => sum + Number(row.amount || 0), 0);
    const uncategorizedCommitment = commitmentItems.filter(item => !item.category_id).reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.est_unit_price || 0), 0);
    if (uncategorizedActual || uncategorizedCommitment) categoryRows.push({ name: "Tanpa kategori", budget: "Rp 0", actual: "Rp " + uncategorizedActual.toLocaleString("id-ID"), commitment: "Rp " + uncategorizedCommitment.toLocaleString("id-ID"), remaining: "Rp " + (-uncategorizedActual - uncategorizedCommitment).toLocaleString("id-ID") });
    const summary = {
      targetBudget: "Rp " + Number(event.target_budget || 0).toLocaleString("id-ID"),
      categoryBudget: "Rp " + categoryBudget.toLocaleString("id-ID"),
      income: "Rp " + income.toLocaleString("id-ID"),
      expense: "Rp " + expense.toLocaleString("id-ID"),
      commitment: "Rp " + commitment.toLocaleString("id-ID"),
      remaining: "Rp " + (categoryBudget - expense - commitment).toLocaleString("id-ID"),
      cashBalance: "Rp " + (income - expense).toLocaleString("id-ID"),
      transactionCount: transactions.length,
    };
    const financeRows = transactions.map(transaction => ({
      type_label: transaction.type === "income" ? "Pemasukan" : "Pengeluaran",
      trx_date: transaction.trx_date,
      description: transaction.description,
      amount_label: "Rp " + Number(transaction.amount).toLocaleString("id-ID"),
      category_name: transaction.category?.name ?? "Tanpa kategori",
      recorder_name: transaction.recorder?.full_name ?? "Tidak diketahui",
      reference: transaction.reference,
    }));
    const workbook = buildFinanceWorkbook(financeRows, summary, categoryRows);
    const filename = safeFilename(event.name) + "-transaksi-keuangan.xlsx";
    return new Response(workbook, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="' + filename + '"',
        "Cache-Control": "private, no-store",
      },
    });
  }

  if (type === "procurement") {
    const procurementRows = (data ?? []).map(item => ({
      name: item.name,
      specification: item.specification,
      quantity: item.quantity,
      unit: item.unit,
      est_unit_price: item.est_unit_price == null ? "" : "Rp " + Number(item.est_unit_price).toLocaleString("id-ID"),
      actual_unit_price: item.actual_unit_price == null ? "" : "Rp " + Number(item.actual_unit_price).toLocaleString("id-ID"),
      pic_name: item.pic?.full_name ?? "Belum ditentukan",
      status_label: ({ requested: "Diminta", ordered: "Dipesan", purchased: "Sudah dibeli", ready: "Siap digunakan" })[item.status] ?? item.status,
      supplier: item.supplier,
      notes: item.notes,
    }));
    const workbook = buildProcurementWorkbook(procurementRows);
    const filename = safeFilename(event.name) + "-pengadaan.xlsx";
    return new Response(workbook, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="' + filename + '"',
        "Cache-Control": "private, no-store",
      },
    });
  }

  if (type === "tasks") {
    const taskRows = (data ?? []).map(task => ({
      title: task.title,
      description: task.description,
      assignee_name: task.assignee?.full_name ?? "Belum ditentukan",
      due_date: task.due_date,
      priority_label: ({ low: "Rendah", medium: "Sedang", high: "Tinggi" })[task.priority] ?? task.priority,
      status_label: ({ todo: "Belum dikerjakan", in_progress: "Sedang dikerjakan", done: "Selesai", blocked: "Terhambat" })[task.status] ?? task.status,
      notes: task.notes,
    }));
    const workbook = buildTasksWorkbook(taskRows);
    const filename = safeFilename(event.name) + "-daftar-tugas.xlsx";
    return new Response(workbook, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="' + filename + '"',
        "Cache-Control": "private, no-store",
      },
    });
  }

  const rows = [config.headers, ...(data ?? []).map(config.map)];
  const csv = "\uFEFF" + rows.map(row => row.map(csvCell).join(",")).join("\r\n");
  const filename = safeFilename(event.name) + "-" + config.filename + ".csv";
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="' + filename + '"',
      "Cache-Control": "private, no-store",
    },
  });
}  const styles = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><styleSheet xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\"><numFmts count=\"2\"><numFmt numFmtId=\"164\" formatCode=\"&quot;Rp &quot;#,##0;[Red]-&quot;Rp &quot;#,##0;&quot;Rp &quot;0\"/><numFmt numFmtId=\"165\" formatCode=\"dd mmm yyyy\"/></numFmts><fonts count=\"5\"><font><sz val=\"11\"/><name val=\"Aptos\"/></font><font><b/><sz val=\"16\"/><color rgb=\"FF1F3864\"/><name val=\"Arial\"/></font><font><i/><sz val=\"9\"/><color rgb=\"FF7F7F7F\"/><name val=\"Arial\"/></font><font><b/><sz val=\"10\"/><color rgb=\"FFFFFFFF\"/><name val=\"Arial\"/></font><font><b/><sz val=\"10\"/><color rgb=\"FF0000FF\"/><name val=\"Arial\"/></font></fonts><fills count=\"4\"><fill><patternFill patternType=\"none\"/></fill><fill><patternFill patternType=\"gray125\"/></fill><fill><patternFill patternType=\"solid\"><fgColor rgb=\"FF1F3864\"/></patternFill></fill><fill><patternFill patternType=\"solid\"><fgColor rgb=\"FFF2F2F2\"/></patternFill></fill></fills><borders count=\"2\"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style=\"thin\"><color rgb=\"FFBFBFBF\"/></left><right style=\"thin\"><color rgb=\"FFBFBFBF\"/></right><top style=\"thin\"><color rgb=\"FFBFBFBF\"/></top><bottom style=\"thin\"><color rgb=\"FFBFBFBF\"/></bottom><diagonal/></border></borders><cellStyleXfs count=\"1\"><xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"0\"/></cellStyleXfs><cellXfs count=\"16\"><xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"0\" xfId=\"0\"/><xf numFmtId=\"0\" fontId=\"1\" fillId=\"0\" borderId=\"0\" xfId=\"0\"/><xf numFmtId=\"0\" fontId=\"2\" fillId=\"0\" borderId=\"0\" xfId=\"0\"/><xf numFmtId=\"0\" fontId=\"3\" fillId=\"2\" borderId=\"1\" xfId=\"0\" applyAlignment=\"1\"><alignment horizontal=\"left\" vertical=\"center\" indent=\"1\"/></xf><xf numFmtId=\"0\" fontId=\"3\" fillId=\"2\" borderId=\"1\" xfId=\"0\" applyAlignment=\"1\"><alignment horizontal=\"left\" vertical=\"center\" indent=\"1\"/></xf><xf numFmtId=\"0\" fontId=\"3\" fillId=\"2\" borderId=\"1\" xfId=\"0\" applyAlignment=\"1\"><alignment horizontal=\"center\" vertical=\"center\"/></xf><xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"1\" xfId=\"0\" applyAlignment=\"1\"><alignment vertical=\"center\" indent=\"1\"/></xf><xf numFmtId=\"164\" fontId=\"4\" fillId=\"0\" borderId=\"1\" xfId=\"0\" applyNumberFormat=\"1\" applyAlignment=\"1\"><alignment horizontal=\"right\" vertical=\"center\"/></xf><xf numFmtId=\"164\" fontId=\"0\" fillId=\"0\" borderId=\"1\" xfId=\"0\" applyNumberFormat=\"1\" applyAlignment=\"1\"><alignment horizontal=\"right\" vertical=\"center\"/></xf><xf numFmtId=\"164\" fontId=\"0\" fillId=\"3\" borderId=\"1\" xfId=\"0\" applyNumberFormat=\"1\" applyAlignment=\"1\"><alignment horizontal=\"right\" vertical=\"center\"/></xf><xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"1\" xfId=\"0\" applyAlignment=\"1\"><alignment horizontal=\"left\" vertical=\"center\" indent=\"1\"/></xf><xf numFmtId=\"164\" fontId=\"0\" fillId=\"0\" borderId=\"1\" xfId=\"0\" applyNumberFormat=\"1\" applyAlignment=\"1\"><alignment horizontal=\"right\" vertical=\"center\"/></xf><xf numFmtId=\"164\" fontId=\"0\" fillId=\"3\" borderId=\"1\" xfId=\"0\" applyNumberFormat=\"1\" applyAlignment=\"1\"><alignment horizontal=\"right\" vertical=\"center\"/></xf><xf numFmtId=\"164\" fontId=\"0\" fillId=\"3\" borderId=\"1\" xfId=\"0\" applyNumberFormat=\"1\" applyAlignment=\"1\"><alignment horizontal=\"right\" vertical=\"center\"/></xf><xf numFmtId=\"165\" fontId=\"0\" fillId=\"0\" borderId=\"1\" xfId=\"0\" applyNumberFormat=\"1\" applyAlignment=\"1\"><alignment horizontal=\"center\" vertical=\"center\"/></xf><xf numFmtId=\"164\" fontId=\"0\" fillId=\"0\" borderId=\"1\" xfId=\"0\" applyNumberFormat=\"1\" applyAlignment=\"1\"><alignment horizontal=\"right\" vertical=\"center\"/></xf></cellXfs><cellStyles count=\"1\"><cellStyle name=\"Normal\" xfId=\"0\" builtinId=\"0\"/></cellStyles><tableStyles count=\"0\" defaultTableStyle=\"TableStyleMedium2\" defaultPivotStyle=\"PivotStyleLight16\"/></styleSheet>";
  const tableColumns = columns.map((column, index) => `<tableColumn id="${index + 1}" name="${xmlText(column.title)}"/>`).join("");
  return zip({
    "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/tables/table1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml"/></Types>`,
    "_rels/.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Susunan Panitia" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": styles,
    "xl/worksheets/sheet1.xml": sheet,
    "xl/worksheets/_rels/sheet1.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/table" Target="../tables/table1.xml"/></Relationships>`,
    "xl/tables/table1.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><table xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" id="1" name="CommitteeData" displayName="CommitteeData" ref="A1:${lastColumn}${lastRow}" totalsRowShown="0"><autoFilter ref="A1:${lastColumn}${lastRow}"/><tableColumns count="${columns.length}">${tableColumns}</tableColumns><tableStyleInfo name="TableStyleMedium2" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/></table>`,
  });
}


function buildScheduleWorkbook(data) {
  const columns = [
    { key: "item_date", title: "Tanggal", width: 16 },
    { key: "start_time", title: "Waktu mulai", width: 16 },
    { key: "end_time", title: "Waktu selesai", width: 16 },
    { key: "title", title: "Agenda", width: 38 },
    { key: "location", title: "Lokasi", width: 28 },
    { key: "pic_name", title: "PIC", width: 26 },
    { key: "notes", title: "Catatan", width: 42 },
    { key: "sort_order", title: "Urutan", width: 12 },
  ];
  const columnName = index => {
    let name = "";
    for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) name = String.fromCharCode(65 + ((n - 1) % 26)) + name;
    return name;
  };
  const lastRow = Math.max(data.length + 1, 2);
  const lastColumn = columnName(columns.length - 1);
  const rows = [`<row r="1" ht="28" customHeight="1">${columns.map((column, index) => xlsxCell(columnName(index) + "1", column.title)).join("")}</row>`];
  data.forEach((item, index) => {
    const rowNumber = index + 2;
    rows.push(`<row r="${rowNumber}" ht="22" customHeight="1">${columns.map((column, colIndex) => xlsxCell(columnName(colIndex) + rowNumber, item[column.key])).join("")}</row>`);
  });
  if (data.length === 0) rows.push(`<row r="2">${columns.map((_, index) => `<c r="${columnName(index)}2" s="1"/>`).join("")}</row>`);
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<dimension ref="A1:${lastColumn}${lastRow}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="20"/><cols>${columns.map((column, index) => `<col min="${index + 1}" max="${index + 1}" width="${column.width}" customWidth="1"/>`).join("")}</cols>
<sheetData>${rows.join("")}</sheetData><pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><tableParts count="1"><tablePart r:id="rId1"/></tableParts>
</worksheet>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="1"><font><sz val="11"/><name val="Aptos"/></font></fonts>
<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF000000"/></left><right style="thin"><color rgb="FF000000"/></right><top style="thin"><color rgb="FF000000"/></top><bottom style="thin"><color rgb="FF000000"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles><tableStyles count="0" defaultTableStyle="TableStyleMedium2" defaultPivotStyle="PivotStyleLight16"/>
</styleSheet>`;
  const tableColumns = columns.map((column, index) => `<tableColumn id="${index + 1}" name="${xmlText(column.title)}"/>`).join("");
  return zip({
    "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/tables/table1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml"/></Types>`,
    "_rels/.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Rundown Acara" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": styles,
    "xl/worksheets/sheet1.xml": sheet,
    "xl/worksheets/_rels/sheet1.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/table" Target="../tables/table1.xml"/></Relationships>`,
    "xl/tables/table1.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><table xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" id="1" name="ScheduleData" displayName="ScheduleData" ref="A1:${lastColumn}${lastRow}" totalsRowShown="0"><autoFilter ref="A1:${lastColumn}${lastRow}"/><tableColumns count="${columns.length}">${tableColumns}</tableColumns><tableStyleInfo name="TableStyleMedium2" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/></table>`,
  });
}


function buildTasksWorkbook(data) {
  const columns = [
    { key: "title", title: "Tugas", width: 36 },
    { key: "description", title: "Deskripsi", width: 42 },
    { key: "assignee_name", title: "PIC", width: 26 },
    { key: "due_date", title: "Deadline", width: 18 },
    { key: "priority_label", title: "Prioritas", width: 16 },
    { key: "status_label", title: "Status", width: 24 },
    { key: "notes", title: "Catatan", width: 38 },
  ];
  const columnName = index => {
    let name = "";
    for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) name = String.fromCharCode(65 + ((n - 1) % 26)) + name;
    return name;
  };
  const lastRow = Math.max(data.length + 1, 2);
  const lastColumn = columnName(columns.length - 1);
  const rows = [`<row r="1" ht="28" customHeight="1">${columns.map((column, index) => xlsxCell(columnName(index) + "1", column.title)).join("")}</row>`];
  data.forEach((task, index) => {
    const rowNumber = index + 2;
    rows.push(`<row r="${rowNumber}" ht="22" customHeight="1">${columns.map((column, colIndex) => xlsxCell(columnName(colIndex) + rowNumber, task[column.key])).join("")}</row>`);
  });
  if (data.length === 0) rows.push(`<row r="2">${columns.map((_, index) => `<c r="${columnName(index)}2" s="1"/>`).join("")}</row>`);
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<dimension ref="A1:${lastColumn}${lastRow}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="20"/><cols>${columns.map((column, index) => `<col min="${index + 1}" max="${index + 1}" width="${column.width}" customWidth="1"/>`).join("")}</cols>
<sheetData>${rows.join("")}</sheetData><pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><tableParts count="1"><tablePart r:id="rId1"/></tableParts>
</worksheet>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="1"><font><sz val="11"/><name val="Aptos"/></font></fonts>
<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF000000"/></left><right style="thin"><color rgb="FF000000"/></right><top style="thin"><color rgb="FF000000"/></top><bottom style="thin"><color rgb="FF000000"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles><tableStyles count="0" defaultTableStyle="TableStyleMedium2" defaultPivotStyle="PivotStyleLight16"/>
</styleSheet>`;
  const tableColumns = columns.map((column, index) => `<tableColumn id="${index + 1}" name="${xmlText(column.title)}"/>`).join("");
  return zip({
    "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/tables/table1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml"/></Types>`,
    "_rels/.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Daftar Tugas" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": styles,
    "xl/worksheets/sheet1.xml": sheet,
    "xl/worksheets/_rels/sheet1.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/table" Target="../tables/table1.xml"/></Relationships>`,
    "xl/tables/table1.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><table xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" id="1" name="TaskData" displayName="TaskData" ref="A1:${lastColumn}${lastRow}" totalsRowShown="0"><autoFilter ref="A1:${lastColumn}${lastRow}"/><tableColumns count="${columns.length}">${tableColumns}</tableColumns><tableStyleInfo name="TableStyleMedium2" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/></table>`,
  });
}

function buildProcurementWorkbook(data) {
  const columns = [
    { key: "name", title: "Nama kebutuhan", width: 34 },
    { key: "specification", title: "Spesifikasi", width: 42 },
    { key: "quantity", title: "Jumlah", width: 14 },
    { key: "unit", title: "Satuan", width: 16 },
    { key: "est_unit_price", title: "Estimasi harga satuan", width: 24 },
    { key: "actual_unit_price", title: "Harga aktual satuan", width: 24 },
    { key: "pic_name", title: "PIC", width: 26 },
    { key: "status_label", title: "Status", width: 22 },
    { key: "supplier", title: "Supplier", width: 30 },
    { key: "notes", title: "Catatan", width: 40 },
  ];
  const columnName = index => {
    let name = "";
    for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) name = String.fromCharCode(65 + ((n - 1) % 26)) + name;
    return name;
  };
  const lastRow = Math.max(data.length + 1, 2);
  const lastColumn = columnName(columns.length - 1);
  const rows = [`<row r="1" ht="28" customHeight="1">${columns.map((column, index) => xlsxCell(columnName(index) + "1", column.title)).join("")}</row>`];
  data.forEach((item, index) => {
    const rowNumber = index + 2;
    rows.push(`<row r="${rowNumber}" ht="22" customHeight="1">${columns.map((column, colIndex) => xlsxCell(columnName(colIndex) + rowNumber, item[column.key])).join("")}</row>`);
  });
  if (data.length === 0) rows.push(`<row r="2">${columns.map((_, index) => `<c r="${columnName(index)}2" s="1"/>`).join("")}</row>`);
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<dimension ref="A1:${lastColumn}${lastRow}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="20"/><cols>${columns.map((column, index) => `<col min="${index + 1}" max="${index + 1}" width="${column.width}" customWidth="1"/>`).join("")}</cols>
<sheetData>${rows.join("")}</sheetData><pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><tableParts count="1"><tablePart r:id="rId1"/></tableParts>
</worksheet>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="1"><font><sz val="11"/><name val="Aptos"/></font></fonts>
<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF000000"/></left><right style="thin"><color rgb="FF000000"/></right><top style="thin"><color rgb="FF000000"/></top><bottom style="thin"><color rgb="FF000000"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles><tableStyles count="0" defaultTableStyle="TableStyleMedium2" defaultPivotStyle="PivotStyleLight16"/>
</styleSheet>`;
  const tableColumns = columns.map((column, index) => `<tableColumn id="${index + 1}" name="${xmlText(column.title)}"/>`).join("");
  return zip({
    "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/tables/table1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml"/></Types>`,
    "_rels/.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Pengadaan" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": styles,
    "xl/worksheets/sheet1.xml": sheet,
    "xl/worksheets/_rels/sheet1.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/table" Target="../tables/table1.xml"/></Relationships>`,
    "xl/tables/table1.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><table xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" id="1" name="ProcurementData" displayName="ProcurementData" ref="A1:${lastColumn}${lastRow}" totalsRowShown="0"><autoFilter ref="A1:${lastColumn}${lastRow}"/><tableColumns count="${columns.length}">${tableColumns}</tableColumns><tableStyleInfo name="TableStyleMedium2" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/></table>`,
  });
}

function buildFinanceWorkbook(data, summary, categoryRows) {
  const columns = [
    { key: "type_label", title: "Jenis", width: 18 },
    { key: "trx_date", title: "Tanggal", width: 18 },
    { key: "description", title: "Deskripsi", width: 42 },
    { key: "amount_label", title: "Nominal", width: 24 },
    { key: "category_name", title: "Kategori", width: 28 },
    { key: "recorder_name", title: "Dicatat oleh", width: 28 },
    { key: "reference", title: "Referensi", width: 32 },
  ];
  const columnName = index => {
    let name = "";
    for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) name = String.fromCharCode(65 + ((n - 1) % 26)) + name;
    return name;
  };
  const lastRow = Math.max(data.length + 1, 2);
  const lastColumn = columnName(columns.length - 1);
  const rows = [`<row r="1" ht="28" customHeight="1">${columns.map((column, index) => xlsxCell(columnName(index) + "1", column.title)).join("")}</row>`];
  data.forEach((item, index) => {
    const rowNumber = index + 2;
    rows.push(`<row r="${rowNumber}" ht="22" customHeight="1">${columns.map((column, colIndex) => xlsxCell(columnName(colIndex) + rowNumber, item[column.key])).join("")}</row>`);
  });
  if (data.length === 0) rows.push(`<row r="2">${columns.map((_, index) => `<c r="${columnName(index)}2" s="1"/>`).join("")}</row>`);
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<dimension ref="A1:${lastColumn}${lastRow}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="20"/><cols>${columns.map((column, index) => `<col min="${index + 1}" max="${index + 1}" width="${column.width}" customWidth="1"/>`).join("")}</cols>
<sheetData>${rows.join("")}</sheetData><pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><tableParts count="1"><tablePart r:id="rId1"/></tableParts>
</worksheet>`;
  const categoryStart = 16;
  const totalRow = categoryStart + categoryRows.length;
  const summaryRows = Array(totalRow + 1).fill(null);
  summaryRows[0] = ["Ringkasan Keuangan Event"];
  summaryRows[1] = ["Semua angka dihitung otomatis dari sheet Riwayat Transaksi. Sel bertulisan biru = input manual."];
  summaryRows[3] = ["Indikator", "Nilai"];
  summaryRows[4] = ["Target anggaran event", summary.targetBudget];
  summaryRows[5] = ["Total anggaran kategori", { formula: "B" + totalRow }];
  summaryRows[6] = ["Total pemasukan", { formula: 'SUMIFS(\'Riwayat Transaksi\'!$D$2:$D$1000,\'Riwayat Transaksi\'!$A$2:$A$1000,"Pemasukan")' }];
  summaryRows[7] = ["Total pengeluaran aktual", { formula: 'SUMIFS(\'Riwayat Transaksi\'!$D$2:$D$1000,\'Riwayat Transaksi\'!$A$2:$A$1000,"Pengeluaran")' }];
  summaryRows[8] = ["Komitmen pengadaan (status Dipesan)", { formula: "D" + totalRow }];
  summaryRows[9] = ["Sisa anggaran setelah aktual + komitmen", { formula: "B5-B8-B9" }];
  summaryRows[10] = ["Saldo kas (pemasukan - pengeluaran)", { formula: "B7-B8" }];
  summaryRows[11] = ["Jumlah transaksi", { formula: 'COUNTA(\'Riwayat Transaksi\'!$A$2:$A$1000)' }];
  summaryRows[13] = ["Rincian Anggaran per Kategori"];
  summaryRows[14] = ["Kategori", "Anggaran", "Pengeluaran aktual", "Komitmen pengadaan", "Sisa anggaran"];
  categoryRows.forEach((category, index) => {
    const row = categoryStart + index;
    summaryRows[row - 1] = [category.name, Number(category.budget || 0), { formula: 'SUMIFS(\'Riwayat Transaksi\'!$D$2:$D$1000,\'Riwayat Transaksi\'!$A$2:$A$1000,"Pengeluaran",\'Riwayat Transaksi\'!$E$2:$E$1000,A' + row + ')' }, Number(category.commitment || 0), { formula: "B" + row + "-C" + row + "-D" + row }];
  });
  summaryRows[totalRow - 1] = ["Total", { formula: "SUM(B" + categoryStart + ":B" + (totalRow - 1) + ")" }, { formula: "SUM(C" + categoryStart + ":C" + (totalRow - 1) + ")" }, { formula: "SUM(D" + categoryStart + ":D" + (totalRow - 1) + ")" }, { formula: "SUM(E" + categoryStart + ":E" + (totalRow - 1) + ")" }];
  summaryRows[totalRow] = [{ formula: 'IF(C' + totalRow + '=B8,"✓ Total per kategori sesuai dengan total pengeluaran","⚠ Ada pengeluaran dengan kategori yang belum terdaftar di tabel ini")' }];
  const summarySheetRows = summaryRows.map((row, index) => {
    if (!row) return "";
    const rowNumber = index + 1;
    const rowStyles = rowNumber === 1 ? [1] : rowNumber === 2 ? [2] : rowNumber === 4 ? [4, 5] : rowNumber === 14 ? [1] : rowNumber === 15 ? [4, 5, 5, 5, 5] : rowNumber === 5 ? [6, 7] : rowNumber >= categoryStart && rowNumber < totalRow ? [10, 11, 12, 11, 12] : rowNumber === totalRow ? [13, 13, 13, 13, 13] : rowNumber === totalRow + 1 ? [2] : [6, 8];
    const height = [1, 15].includes(rowNumber) ? ' ht="28" customHeight="1"' : rowNumber === 4 ? ' ht="24" customHeight="1"' : ([5,6,7,8,9,10,11,12].includes(rowNumber) || (rowNumber >= categoryStart && rowNumber <= totalRow)) ? ' ht="22" customHeight="1"' : "";
    return '<row r="' + rowNumber + '"' + height + '>' + row.map((value, colIndex) => xlsxCell(columnName(colIndex) + rowNumber, value, rowStyles[colIndex] ?? 1)).join("") + "</row>";
  });
  const summaryLastRow = totalRow + 1;
  const summarySheet = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="A1:E' + summaryLastRow + '"/><sheetViews><sheetView workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="22"/><cols><col min="1" max="1" width="42" customWidth="1"/><col min="2" max="2" width="20" customWidth="1"/><col min="3" max="3" width="22" customWidth="1"/><col min="4" max="4" width="22" customWidth="1"/><col min="5" max="5" width="20" customWidth="1"/></cols><sheetData>' + summarySheetRows.join("") + '</sheetData><pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/></worksheet>';
  const tableColumns = columns.map((column, index) => `<tableColumn id="${index + 1}" name="${xmlText(column.title)}"/>`).join("");
  return zip({
    "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/tables/table1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml"/></Types>`,
    "_rels/.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Ringkasan" sheetId="1" r:id="rId1"/><sheet name="Riwayat Transaksi" sheetId="2" r:id="rId2"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": styles,
    "xl/worksheets/sheet1.xml": summarySheet,
    "xl/worksheets/sheet2.xml": sheet,
    "xl/worksheets/_rels/sheet2.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/table" Target="../tables/table1.xml"/></Relationships>`,
    "xl/tables/table1.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><table xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" id="1" name="FinanceData" displayName="FinanceData" ref="A1:${lastColumn}${lastRow}" totalsRowShown="0"><autoFilter ref="A1:${lastColumn}${lastRow}"/><tableColumns count="${columns.length}">${tableColumns}</tableColumns><tableStyleInfo name="TableStyleMedium2" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/></table>`,
  });
}

function csvCell(value) {
  let text = value == null ? "" : String(value);
  if (/^[\s]*[=+@]/.test(text) || /^[\s]*-/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}

function safeFilename(value) {
  return String(value || "event").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "event";
}

export async function GET(_request, { params }) {
  const { id, type } = await params;
  const config = exports[type];
  if (!config) return new Response("Jenis ekspor tidak ditemukan.", { status: 404 });

  const { group } = await requireGroup();
  const supabase = await createClient();
  const { data: event, error: eventError } = await supabase.from("events").select("id,name,target_budget").eq("id", id).eq("group_id", group.id).maybeSingle();
  if (eventError || !event) return new Response("Event tidak ditemukan.", { status: 404 });

  const { data, error } = await config.query(supabase, id, group.id);
  if (error) {
    console.error("[event-csv-export]", type, error.code, error.message);
    return new Response("Data gagal diekspor.", { status: 500 });
  }

  if (type === "members") {
    const workbook = buildMembersWorkbook(data ?? []);
    const filename = safeFilename(event.name) + "-data-anggota.xlsx";
    return new Response(workbook, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="' + filename + '"',
        "Cache-Control": "private, no-store",
      },
    });
  }

  if (type === "committee") {
    const committeeRows = (data ?? []).map(row => ({
      member_name: row.member?.full_name,
      contact: row.member?.contact,
      division: row.division,
      position_title: row.position_title,
      responsibility: row.responsibility,
    }));
    const workbook = buildCommitteeWorkbook(committeeRows);
    const filename = safeFilename(event.name) + "-susunan-panitia.xlsx";
    return new Response(workbook, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="' + filename + '"',
        "Cache-Control": "private, no-store",
      },
    });
  }

  if (type === "schedule") {
    const scheduleRows = (data ?? []).map(item => ({
      item_date: item.item_date,
      start_time: item.start_time,
      end_time: item.end_time,
      title: item.title,
      location: item.location,
      pic_name: item.pic?.full_name,
      notes: item.notes,
      sort_order: item.sort_order,
    }));
    const workbook = buildScheduleWorkbook(scheduleRows);
    const filename = safeFilename(event.name) + "-rundown.xlsx";
    return new Response(workbook, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="' + filename + '"',
        "Cache-Control": "private, no-store",
      },
    });
  }

  if (type === "finance") {
    const [budgetResult, procurementResult] = await Promise.all([
      supabase.from("budget_categories").select("id,name,planned_amount").eq("event_id", id).eq("group_id", group.id).order("name"),
      supabase.from("procurement_items").select("category_id,status,quantity,est_unit_price,procurement_type").eq("event_id", id).eq("group_id", group.id),
    ]);
    if (budgetResult.error || procurementResult.error) {
      const queryError = budgetResult.error ?? procurementResult.error;
      console.error("[event-finance-export]", queryError.code, queryError.message);
      return new Response("Ringkasan keuangan gagal diekspor.", { status: 500 });
    }
    const transactions = data ?? [];
    const categories = budgetResult.data ?? [];
    const procurementItems = procurementResult.data ?? [];
    const income = transactions.filter(row => row.type === "income").reduce((sum, row) => sum + Number(row.amount || 0), 0);
    const expense = transactions.filter(row => row.type === "expense").reduce((sum, row) => sum + Number(row.amount || 0), 0);
    const commitmentItems = procurementItems.filter(item => item.procurement_type === "purchase" && item.status === "ordered");
    const commitment = commitmentItems.reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.est_unit_price || 0), 0);
    const categoryBudget = categories.reduce((sum, category) => sum + Number(category.planned_amount || 0), 0);
    const categoryActual = new Map();
    const categoryCommitments = new Map();
    transactions.filter(row => row.type === "expense").forEach(row => {
      if (row.category_id) categoryActual.set(row.category_id, (categoryActual.get(row.category_id) || 0) + Number(row.amount || 0));
    });
    commitmentItems.forEach(item => {
      if (item.category_id) categoryCommitments.set(item.category_id, (categoryCommitments.get(item.category_id) || 0) + Number(item.quantity || 0) * Number(item.est_unit_price || 0));
    });
    const categoryRows = categories.map(category => {
      const actual = categoryActual.get(category.id) || 0;
      const committed = categoryCommitments.get(category.id) || 0;
      const budget = Number(category.planned_amount || 0);
      return { name: category.name, budget: "Rp " + budget.toLocaleString("id-ID"), actual: "Rp " + actual.toLocaleString("id-ID"), commitment: "Rp " + committed.toLocaleString("id-ID"), remaining: "Rp " + (budget - actual - committed).toLocaleString("id-ID") };
    });
    const uncategorizedActual = transactions.filter(row => row.type === "expense" && !row.category_id).reduce((sum, row) => sum + Number(row.amount || 0), 0);
    const uncategorizedCommitment = commitmentItems.filter(item => !item.category_id).reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.est_unit_price || 0), 0);
    if (uncategorizedActual || uncategorizedCommitment) categoryRows.push({ name: "Tanpa kategori", budget: "Rp 0", actual: "Rp " + uncategorizedActual.toLocaleString("id-ID"), commitment: "Rp " + uncategorizedCommitment.toLocaleString("id-ID"), remaining: "Rp " + (-uncategorizedActual - uncategorizedCommitment).toLocaleString("id-ID") });
    const summary = {
      targetBudget: "Rp " + Number(event.target_budget || 0).toLocaleString("id-ID"),
      categoryBudget: "Rp " + categoryBudget.toLocaleString("id-ID"),
      income: "Rp " + income.toLocaleString("id-ID"),
      expense: "Rp " + expense.toLocaleString("id-ID"),
      commitment: "Rp " + commitment.toLocaleString("id-ID"),
      remaining: "Rp " + (categoryBudget - expense - commitment).toLocaleString("id-ID"),
      cashBalance: "Rp " + (income - expense).toLocaleString("id-ID"),
      transactionCount: transactions.length,
    };
    const financeRows = transactions.map(transaction => ({
      type_label: transaction.type === "income" ? "Pemasukan" : "Pengeluaran",
      trx_date: transaction.trx_date,
      description: transaction.description,
      amount_label: "Rp " + Number(transaction.amount).toLocaleString("id-ID"),
      category_name: transaction.category?.name ?? "Tanpa kategori",
      recorder_name: transaction.recorder?.full_name ?? "Tidak diketahui",
      reference: transaction.reference,
    }));
    const workbook = buildFinanceWorkbook(financeRows, summary, categoryRows);
    const filename = safeFilename(event.name) + "-transaksi-keuangan.xlsx";
    return new Response(workbook, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="' + filename + '"',
        "Cache-Control": "private, no-store",
      },
    });
  }

  if (type === "procurement") {
    const procurementRows = (data ?? []).map(item => ({
      name: item.name,
      specification: item.specification,
      quantity: item.quantity,
      unit: item.unit,
      est_unit_price: item.est_unit_price == null ? "" : "Rp " + Number(item.est_unit_price).toLocaleString("id-ID"),
      actual_unit_price: item.actual_unit_price == null ? "" : "Rp " + Number(item.actual_unit_price).toLocaleString("id-ID"),
      pic_name: item.pic?.full_name ?? "Belum ditentukan",
      status_label: ({ requested: "Diminta", ordered: "Dipesan", purchased: "Sudah dibeli", ready: "Siap digunakan" })[item.status] ?? item.status,
      supplier: item.supplier,
      notes: item.notes,
    }));
    const workbook = buildProcurementWorkbook(procurementRows);
    const filename = safeFilename(event.name) + "-pengadaan.xlsx";
    return new Response(workbook, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="' + filename + '"',
        "Cache-Control": "private, no-store",
      },
    });
  }

  if (type === "tasks") {
    const taskRows = (data ?? []).map(task => ({
      title: task.title,
      description: task.description,
      assignee_name: task.assignee?.full_name ?? "Belum ditentukan",
      due_date: task.due_date,
      priority_label: ({ low: "Rendah", medium: "Sedang", high: "Tinggi" })[task.priority] ?? task.priority,
      status_label: ({ todo: "Belum dikerjakan", in_progress: "Sedang dikerjakan", done: "Selesai", blocked: "Terhambat" })[task.status] ?? task.status,
      notes: task.notes,
    }));
    const workbook = buildTasksWorkbook(taskRows);
    const filename = safeFilename(event.name) + "-daftar-tugas.xlsx";
    return new Response(workbook, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="' + filename + '"',
        "Cache-Control": "private, no-store",
      },
    });
  }

  const rows = [config.headers, ...(data ?? []).map(config.map)];
  const csv = "\uFEFF" + rows.map(row => row.map(csvCell).join(",")).join("\r\n");
  const filename = safeFilename(event.name) + "-" + config.filename + ".csv";
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="' + filename + '"',
      "Cache-Control": "private, no-store",
    },
  });
}
