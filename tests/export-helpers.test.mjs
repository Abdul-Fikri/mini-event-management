import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  buildExportHeaders,
  columnName,
  csvCell,
  dateToExcelSerial,
  financeCell,
  safeFilename,
  xmlText,
} from "../src/lib/exports/xlsx.js";
import {
  buildCommitteeWorkbook,
  buildMembersWorkbook,
  buildProcurementWorkbook,
  buildScheduleWorkbook,
  buildTasksWorkbook,
} from "../src/lib/exports/workbooks-core.js";
import {
  buildFinanceWorkbook,
  prepareFinanceExportData,
} from "../src/lib/exports/finance-workbook.js";
import {
  EXPORT_CONFIGS,
  mapCommitteeRows,
  mapProcurementRows,
  mapScheduleRows,
  mapTaskRows,
} from "../src/lib/exports/event-export-config.js";

/** Parse store-only (compression method 0) ZIP buffers produced by zip(). */
function unzipEntries(buffer) {
  const entries = {};
  let offset = 0;
  while (offset + 30 <= buffer.length) {
    const signature = buffer.readUInt32LE(offset);
    if (signature !== 0x04034b50) break;
    const method = buffer.readUInt16LE(offset + 8);
    assert.equal(method, 0, "ZIP entry must use store method");
    const compressedSize = buffer.readUInt32LE(offset + 18);
    const uncompressedSize = buffer.readUInt32LE(offset + 22);
    const nameLength = buffer.readUInt16LE(offset + 26);
    const extraLength = buffer.readUInt16LE(offset + 28);
    assert.equal(compressedSize, uncompressedSize);
    const nameStart = offset + 30;
    const name = buffer.subarray(nameStart, nameStart + nameLength).toString("utf8");
    const dataStart = nameStart + nameLength + extraLength;
    entries[name] = buffer.subarray(dataStart, dataStart + compressedSize).toString("utf8");
    offset = dataStart + compressedSize;
  }
  const eocdOffset = buffer.indexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]), offset);
  assert.ok(eocdOffset >= offset, "ZIP end-of-central-directory record must exist");
  return entries;
}

const EXPECTED_SINGLE_SHEET_FILES = [
  "[Content_Types].xml",
  "_rels/.rels",
  "xl/workbook.xml",
  "xl/_rels/workbook.xml.rels",
  "xl/styles.xml",
  "xl/worksheets/sheet1.xml",
  "xl/worksheets/_rels/sheet1.xml.rels",
  "xl/tables/table1.xml",
];

test("export core helpers escape XML, guard CSV formulas, and compute Excel serial dates", () => {
  assert.equal(xmlText('A & <B> "C"\x00\x0B'), "A &amp; &lt;B&gt; &quot;C&quot;");
  assert.equal(columnName(0), "A");
  assert.equal(columnName(25), "Z");
  assert.equal(columnName(26), "AA");
  assert.equal(dateToExcelSerial("2026-12-21"), Math.floor(Date.UTC(2026, 11, 21) / 86400000) + 25569);
  assert.equal(dateToExcelSerial("not-a-date"), null);
  assert.equal(csvCell("=SUM(A1:A2)"), `"'=SUM(A1:A2)"`);
  assert.equal(csvCell('+cmd|"ok"'), `"'` + `+cmd|""ok"""`);
  assert.equal(csvCell("-100"), `"'-100"`);
  assert.equal(csvCell("@evil"), `"'@evil"`);
  assert.equal(safeFilename("Seminar Nasional & Expo 2026!"), "Seminar-Nasional-Expo-2026");
  assert.equal(
    buildExportHeaders({ contentType: "text/csv", filename: "a.csv" })["Cache-Control"],
    "private, no-store"
  );
  assert.equal(
    financeCell("B6", { formula: "B16", cachedValue: 1500 }, 8),
    '<c r="B6" s="8"><f>B16</f><v>1500</v></c>'
  );
  assert.equal(
    financeCell("A17", { formula: 'IF(A1=B1,"OK","FAIL")', cachedValue: "OK" }, 26),
    '<c r="A17" s="26" t="str"><f>IF(A1=B1,&quot;OK&quot;,&quot;FAIL&quot;)</f><v>OK</v></c>'
  );
});

test("export regex and dynamic finance range rules remain valid in extracted modules", () => {
  const xlsxSource = fs.readFileSync(path.resolve("src/lib/exports/xlsx.js"), "utf8");
  const financeSource = fs.readFileSync(path.resolve("src/lib/exports/finance-workbook.js"), "utf8");

  assert.equal(xlsxSource.includes("/^(\\\\d{4})-(\\\\d{2})-(\\\\d{2})/"), false, "double-escaped regex must not exist");
  assert.equal(xlsxSource.includes("/^(\\d{4})-(\\d{2})-(\\d{2})/"), true, "valid date regex must exist");
  assert.equal(financeSource.includes("const txRangeEnd = Math.max(lastRow, 1000);"), true, "finance range must scale past 1000 rows");
});

test("buildMembersWorkbook and buildCommitteeWorkbook produce valid single-sheet XLSX packages", () => {
  const membersZip = unzipEntries(
    buildMembersWorkbook([{ full_name: 'Siti & "Rani"', contact: "081234567890", account_email: "siti@example.com" }])
  );
  assert.deepEqual(Object.keys(membersZip).sort(), [...EXPECTED_SINGLE_SHEET_FILES].sort());
  assert.match(membersZip["xl/workbook.xml"], /name="Data Anggota"/);
  assert.match(membersZip["xl/tables/table1.xml"], /name="MemberData"/);
  assert.match(membersZip["xl/worksheets/sheet1.xml"], /Siti &amp; &quot;Rani&quot;/);
  assert.match(membersZip["xl/worksheets/sheet1.xml"], /081234567890/);
  assert.match(membersZip["xl/styles.xml"], /numFmtId="49"/);

  const committeeRows = mapCommitteeRows([
    {
      member: { full_name: "Andi <PIC>", contact: "08111111" },
      division: "Acara",
      position_title: "Ketua",
      responsibility: "Koordinasi panggung",
    },
  ]);
  const committeeZip = unzipEntries(buildCommitteeWorkbook(committeeRows));
  assert.deepEqual(Object.keys(committeeZip).sort(), [...EXPECTED_SINGLE_SHEET_FILES].sort());
  assert.match(committeeZip["xl/workbook.xml"], /name="Susunan Panitia"/);
  assert.match(committeeZip["xl/tables/table1.xml"], /name="CommitteeData"[^>]*ref="A1:E2"/);
  assert.match(committeeZip["xl/tables/table1.xml"], /showRowStripes="0"/);
  assert.match(committeeZip["xl/worksheets/sheet1.xml"], /Andi &lt;PIC&gt;/);

  const emptyCommitteeZip = unzipEntries(buildCommitteeWorkbook([]));
  assert.match(emptyCommitteeZip["xl/worksheets/sheet1.xml"], /<row r="2">/);
});

test("buildScheduleWorkbook, buildTasksWorkbook, and buildProcurementWorkbook format dates, times, numbers, and rules", () => {
  const scheduleZip = unzipEntries(
    buildScheduleWorkbook(
      mapScheduleRows([
        {
          item_date: "2026-12-21",
          start_time: "8:05:00",
          end_time: "09:30:00",
          title: "Pembukaan & Sambutan",
          location: "Aula Utama",
          pic: { full_name: "Budi" },
          notes: "Cek mic",
          sort_order: 2,
        },
      ])
    )
  );
  assert.match(scheduleZip["xl/workbook.xml"], /name="Rundown Acara"/);
  assert.match(scheduleZip["xl/tables/table1.xml"], /name="ScheduleData"/);
  assert.match(scheduleZip["xl/worksheets/sheet1.xml"], /08:05 - 09:30/);
  assert.match(scheduleZip["xl/worksheets/sheet1.xml"], /Pembukaan &amp; Sambutan/);
  assert.match(scheduleZip["xl/worksheets/sheet1.xml"], new RegExp(`<v>${dateToExcelSerial("2026-12-21")}</v>`));
  assert.match(scheduleZip["xl/worksheets/sheet1.xml"], /<c r="G2" s="5"><v>2<\/v><\/c>/);
  assert.match(scheduleZip["xl/worksheets/sheet1.xml"], /<autoFilter ref="A1:G2"\/>/);

  const tasksZip = unzipEntries(
    buildTasksWorkbook(
      mapTaskRows([
        {
          title: "Cetak Banner",
          description: "Ukuran 3x1m",
          assignee: null,
          due_date: "2026-12-20",
          priority: "high",
          status: "todo",
          notes: "Segera",
        },
      ])
    )
  );
  assert.match(tasksZip["xl/workbook.xml"], /name="Daftar Tugas"/);
  assert.match(tasksZip["xl/tables/table1.xml"], /name="TaskData"/);
  assert.match(tasksZip["xl/worksheets/sheet1.xml"], /Belum ditentukan/);
  assert.match(tasksZip["xl/worksheets/sheet1.xml"], /Tinggi/);
  assert.match(tasksZip["xl/worksheets/sheet1.xml"], /Belum mulai/);
  assert.match(tasksZip["xl/worksheets/sheet1.xml"], /TODAY\(\)/);
  assert.match(tasksZip["xl/styles.xml"], /<dxfs count="7">/);

  const procurementZip = unzipEntries(
    buildProcurementWorkbook(
      mapProcurementRows([
        {
          name: "Sound System",
          specification: "2000W",
          quantity: 2,
          unit: "paket",
          est_unit_price: 750000,
          actual_unit_price: null,
          pic: { full_name: "Dina" },
          status: "ordered",
          supplier: "CV Audio",
          notes: "DP 50%",
        },
      ])
    )
  );
  assert.match(procurementZip["xl/workbook.xml"], /name="Pengadaan"/);
  assert.match(procurementZip["xl/tables/table1.xml"], /name="ProcurementData"[^>]*ref="A1:J2"/);
  assert.match(procurementZip["xl/worksheets/sheet1.xml"], /<v>750000<\/v>/);
  assert.match(procurementZip["xl/worksheets/sheet1.xml"], /Dipesan/);
  assert.match(procurementZip["xl/styles.xml"], /numFmtId="164"/);
});

test("prepareFinanceExportData and buildFinanceWorkbook aggregate summary, uncategorized items, and formulas", () => {
  const { financeRows, summary, categoryRows } = prepareFinanceExportData({
    event: { target_budget: 5000000 },
    categories: [{ id: "cat-1", name: "Konsumsi", planned_amount: 2000000 }],
    transactions: [
      {
        type: "income",
        trx_date: "2026-12-01",
        description: "Sponsor Utama",
        amount: 3000000,
        category_id: null,
        category: null,
        recorder: { full_name: "Eka" },
        reference: "SP-01",
      },
      {
        type: "expense",
        trx_date: "2026-12-05",
        description: "Snack rapat",
        amount: 400000,
        category_id: "cat-1",
        category: { name: "Konsumsi" },
        recorder: null,
        reference: "",
      },
      {
        type: "expense",
        trx_date: "2026-12-06",
        description: "Biaya tak terduga",
        amount: 100000,
        category_id: null,
        category: null,
        recorder: { full_name: "Eka" },
        reference: "Nota",
      },
    ],
    procurementItems: [
      { category_id: "cat-1", procurement_type: "purchase", status: "ordered", quantity: 2, est_unit_price: 250000 },
      { category_id: "cat-1", procurement_type: "borrow", status: "ordered", quantity: 5, est_unit_price: 100000 },
    ],
  });

  assert.equal(summary.income, 3000000);
  assert.equal(summary.expense, 500000);
  assert.equal(summary.commitment, 500000);
  assert.equal(summary.categoryBudget, 2000000);
  assert.equal(summary.remaining, 1000000);
  assert.equal(summary.cashBalance, 2500000);
  assert.equal(summary.transactionCount, 3);
  assert.equal(categoryRows.length, 2);
  assert.equal(categoryRows[1].name, "Tanpa kategori");
  assert.equal(categoryRows[1].actual, 100000);
  assert.equal(financeRows[1].recorder_name, "Tidak diketahui");
  assert.equal(EXPORT_CONFIGS.members.eventScoped, false);

  const financeZip = unzipEntries(buildFinanceWorkbook(financeRows, summary, categoryRows));
  assert.ok(financeZip["xl/worksheets/sheet1.xml"]);
  assert.ok(financeZip["xl/worksheets/sheet2.xml"]);
  assert.match(financeZip["xl/workbook.xml"], /name="Ringkasan"/);
  assert.match(financeZip["xl/workbook.xml"], /name="Riwayat Transaksi"/);
  assert.match(financeZip["xl/workbook.xml"], /fullCalcOnLoad="1"/);
  assert.match(financeZip["xl/tables/table1.xml"], /name="FinanceData"[^>]*ref="A1:G4"/);
  assert.match(financeZip["xl/worksheets/sheet1.xml"], /SUMIFS\('Riwayat Transaksi'!\$D\$2:\$D\$1000/);
  assert.match(financeZip["xl/worksheets/sheet1.xml"], /COUNTA\('Riwayat Transaksi'!\$A\$2:\$A\$1000\)/);
  assert.match(financeZip["xl/worksheets/sheet1.xml"], /Total per kategori sesuai dengan total pengeluaran/);
});
