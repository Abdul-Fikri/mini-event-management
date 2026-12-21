const PROCUREMENT_STATUS_LABELS = {
  requested: "Diminta",
  ordered: "Dipesan",
  purchased: "Sudah dibeli",
  ready: "Siap digunakan",
};

const TASK_PRIORITY_LABELS = {
  low: "Rendah",
  medium: "Sedang",
  high: "Tinggi",
};

const TASK_STATUS_LABELS = {
  todo: "Belum mulai",
  in_progress: "Sedang dikerjakan",
  done: "Selesai",
  blocked: "Terhambat",
};

export const EXPORT_CONFIGS = {
  members: {
    filename: "anggota-panitia",
    xlsxSuffix: "data-anggota.xlsx",
    headers: ["Nama", "Kontak"],
    map: (row) => [row.full_name, row.contact],
    query: (db, _eventId, groupId) =>
      db
        .from("members")
        .select("full_name,contact,account_email")
        .eq("group_id", groupId)
        .order("full_name"),
    eventScoped: false,
  },
  committee: {
    filename: "susunan-panitia",
    xlsxSuffix: "susunan-panitia.xlsx",
    headers: ["Nama anggota", "Kontak", "Divisi", "Jabatan", "Tanggung jawab"],
    map: (row) => [
      row.member?.full_name,
      row.member?.contact,
      row.division,
      row.position_title,
      row.responsibility,
    ],
    query: (db, eventId, groupId) =>
      db
        .from("event_members")
        .select("division,position_title,responsibility,member:members(full_name,contact)")
        .eq("event_id", eventId)
        .eq("group_id", groupId)
        .order("created_at"),
  },
  schedule: {
    filename: "rundown",
    xlsxSuffix: "rundown.xlsx",
    headers: ["Tanggal", "Waktu mulai", "Waktu selesai", "Agenda", "Lokasi", "PIC", "Catatan", "Urutan"],
    map: (row) => [
      row.item_date,
      row.start_time,
      row.end_time,
      row.title,
      row.location,
      row.pic?.full_name,
      row.notes,
      row.sort_order,
    ],
    query: (db, eventId, groupId) =>
      db
        .from("schedule_items")
        .select("item_date,start_time,end_time,title,location,notes,sort_order,pic:members!schedule_items_pic_member_id_group_id_fkey(full_name)")
        .eq("event_id", eventId)
        .eq("group_id", groupId)
        .order("item_date")
        .order("start_time")
        .order("sort_order"),
  },
  tasks: {
    filename: "daftar-tugas",
    xlsxSuffix: "daftar-tugas.xlsx",
    headers: ["Tugas", "Deskripsi", "PIC", "Deadline", "Prioritas", "Status", "Catatan"],
    map: (row) => [
      row.title,
      row.description,
      row.assignee?.full_name,
      row.due_date,
      row.priority,
      row.status,
      row.notes,
    ],
    query: (db, eventId, groupId) =>
      db
        .from("tasks")
        .select("title,description,due_date,priority,status,notes,assignee:members!tasks_assigned_to_group_id_fkey(full_name)")
        .eq("event_id", eventId)
        .eq("group_id", groupId)
        .order("due_date")
        .order("created_at"),
  },
  procurement: {
    filename: "pengadaan",
    xlsxSuffix: "pengadaan.xlsx",
    headers: [
      "Nama kebutuhan",
      "Spesifikasi",
      "Jumlah",
      "Satuan",
      "Estimasi harga satuan",
      "Harga aktual satuan",
      "PIC",
      "Status",
      "Supplier",
      "Catatan",
    ],
    map: (row) => [
      row.name,
      row.specification,
      row.quantity,
      row.unit,
      row.est_unit_price,
      row.actual_unit_price,
      row.pic?.full_name,
      row.status,
      row.supplier,
      row.notes,
    ],
    query: (db, eventId, groupId) =>
      db
        .from("procurement_items")
        .select("name,specification,quantity,unit,est_unit_price,actual_unit_price,status,supplier,notes,pic:members!procurement_items_pic_member_id_group_id_fkey(full_name)")
        .eq("event_id", eventId)
        .eq("group_id", groupId)
        .order("created_at"),
  },
  finance: {
    filename: "transaksi-keuangan",
    xlsxSuffix: "transaksi-keuangan.xlsx",
    headers: ["Jenis", "Tanggal", "Deskripsi", "Nominal", "Kategori", "Dicatat oleh", "Referensi"],
    map: (row) => [
      row.type === "income" ? "Pemasukan" : "Pengeluaran",
      row.trx_date,
      row.description,
      row.amount,
      row.category?.name,
      row.recorder?.full_name,
      row.reference,
    ],
    query: (db, eventId, groupId) =>
      db
        .from("transactions")
        .select("type,trx_date,description,amount,reference,category:budget_categories!transactions_category_id_event_id_fkey(name),recorder:members!transactions_recorded_by_group_id_fkey(full_name)")
        .eq("event_id", eventId)
        .eq("group_id", groupId)
        .order("trx_date", { ascending: false })
        .order("created_at", { ascending: false }),
  },
};

export function mapCommitteeRows(data = []) {
  return data.map((row) => ({
    member_name: row.member?.full_name,
    contact: row.member?.contact,
    division: row.division,
    position_title: row.position_title,
    responsibility: row.responsibility,
  }));
}

export function mapScheduleRows(data = []) {
  return data.map((item) => ({
    item_date: item.item_date,
    start_time: item.start_time,
    end_time: item.end_time,
    title: item.title,
    location: item.location,
    pic_name: item.pic?.full_name,
    notes: item.notes,
    sort_order: item.sort_order,
  }));
}

export function mapProcurementRows(data = []) {
  return data.map((item) => ({
    name: item.name,
    specification: item.specification,
    quantity: item.quantity,
    unit: item.unit,
    est_unit_price: item.est_unit_price == null ? "" : Number(item.est_unit_price),
    actual_unit_price: item.actual_unit_price == null ? "" : Number(item.actual_unit_price),
    pic_name: item.pic?.full_name ?? "Belum ditentukan",
    status_label: PROCUREMENT_STATUS_LABELS[item.status] ?? item.status,
    supplier: item.supplier,
    notes: item.notes,
  }));
}

export function mapTaskRows(data = []) {
  return data.map((task) => ({
    title: task.title,
    description: task.description,
    assignee_name: task.assignee?.full_name ?? "Belum ditentukan",
    due_date: task.due_date,
    priority_label: TASK_PRIORITY_LABELS[task.priority] ?? task.priority,
    status_label: TASK_STATUS_LABELS[task.status] ?? task.status,
    notes: task.notes,
  }));
}
