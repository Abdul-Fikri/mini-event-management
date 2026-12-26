export const FINANCE_ERROR_MESSAGES = {
  category_in_use:
    "Kategori tidak dapat dihapus karena masih digunakan oleh transaksi. Ubah atau hapus transaksi terkait terlebih dahulu.",
  procurement_managed:
    "Transaksi ini dibuat dari Pengadaan dan dikelola dari sana. Edit atau hapus item Pengadaan terkait agar pencatatan tetap sinkron.",
  sponsor_managed:
    "Transaksi ini dibuat dari penerimaan Sponsor dan dikelola dari halaman Sponsor Event agar pencatatan tetap sinkron.",
};

const SCOPE_ALLOWED_ERRORS = {
  all: new Set(["category_in_use", "procurement_managed", "sponsor_managed"]),
  categories: new Set(["category_in_use"]),
  transactions: new Set(["procurement_managed", "sponsor_managed"]),
  commitments: new Set(),
};

export function getFinanceErrorMessage(errorCode, scope = "all") {
  if (!errorCode) return "";
  const allowed = SCOPE_ALLOWED_ERRORS[scope] ?? SCOPE_ALLOWED_ERRORS.all;
  if (!allowed.has(errorCode)) return "";
  return FINANCE_ERROR_MESSAGES[errorCode] ?? "";
}

export function getTransactionSourceMeta(transaction) {
  const linkedToProcurement = Boolean(transaction?.procurement_item_id);
  const historicalProcurement =
    !linkedToProcurement &&
    String(transaction?.reference ?? "").startsWith("Pengadaan otomatis");
  const fromProcurement = linkedToProcurement || historicalProcurement;
  const fromSponsor = Boolean(transaction?.sponsor_receipt_id);
  const isReadOnly = linkedToProcurement || fromSponsor;

  const sourceLabel = fromProcurement
    ? "Sumber: Pengadaan"
    : fromSponsor
      ? "Sumber: Sponsor"
      : "Input manual";

  const managedLabel = linkedToProcurement
    ? "Dikelola dari Pengadaan"
    : fromSponsor
      ? "Dikelola dari Sponsor"
      : "";

  const managedPathSuffix = linkedToProcurement
    ? "/pengadaan"
    : fromSponsor
      ? "/sponsors"
      : "";

  return {
    linkedToProcurement,
    historicalProcurement,
    fromProcurement,
    fromSponsor,
    isReadOnly,
    sourceLabel,
    managedLabel,
    managedPathSuffix,
  };
}

export function summarizeEventFinance({
  targetBudget = 0,
  categories = [],
  transactions = [],
  commitments = [],
}) {
  const income = transactions
    .filter((item) => item.type === "income")
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const expense = transactions
    .filter((item) => item.type === "expense")
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const planned = categories.reduce(
    (sum, category) => sum + Number(category.planned_amount || 0),
    0
  );
  const purchaseCommitments = commitments.filter(
    (item) => (item.procurement_type ?? "purchase") === "purchase"
  );
  const committed = purchaseCommitments.reduce(
    (sum, item) =>
      sum +
      (item.est_unit_price == null
        ? 0
        : Number(item.est_unit_price) * Number(item.quantity || 0)),
    0
  );
  const unpricedCommitments = purchaseCommitments.filter(
    (item) => item.est_unit_price == null
  ).length;
  const remainingAfterCommitment = planned - expense - committed;
  const cash = income - expense;

  const expenseByCategory = new Map();
  const commitmentByCategory = new Map();

  transactions
    .filter((item) => item.type === "expense" && item.category_id)
    .forEach((item) => {
      expenseByCategory.set(
        item.category_id,
        (expenseByCategory.get(item.category_id) ?? 0) + Number(item.amount || 0)
      );
    });

  purchaseCommitments
    .filter((item) => item.category_id && item.est_unit_price != null)
    .forEach((item) => {
      commitmentByCategory.set(
        item.category_id,
        (commitmentByCategory.get(item.category_id) ?? 0) +
          Number(item.est_unit_price) * Number(item.quantity || 0)
      );
    });

  return {
    targetBudget: Number(targetBudget || 0),
    income,
    expense,
    planned,
    committed,
    unpricedCommitments,
    remainingAfterCommitment,
    cash,
    expenseByCategory,
    commitmentByCategory,
  };
}
