export const purchasedStatuses = new Set(["purchased", "ready"]);

export function getLinkedExpenseStatusError(status, hasLinkedExpense, values) {
  if (!hasLinkedExpense || purchasedStatuses.has(status)) return null;
  return {
    message:
      "Pembelian ini sudah tercatat sebagai pengeluaran. Status tidak dapat dikembalikan ke Belum dimulai, Diminta, Dipesan, atau Tidak diperlukan; gunakan Sudah dibeli atau Siap digunakan.",
    values,
  };
}

export function validateTypeAndExpense(parsed, hasLinkedExpense, values) {
  const isPurchase = parsed.procurement_type === "purchase";
  if (!isPurchase) {
    if (hasLinkedExpense) {
      return {
        message:
          "Item yang sudah terhubung ke Keuangan tidak dapat diubah menjadi Peminjaman atau Inventaris.",
        values,
      };
    }
    if (["ordered", "purchased"].includes(parsed.status)) {
      return {
        message:
          "Status Dipesan/Sudah dibeli hanya berlaku untuk jenis Pembelian.",
        errors: { status: "Pilih status yang sesuai dengan jenis pengadaan." },
        values,
      };
    }
    return null;
  }

  const shouldSync = purchasedStatuses.has(parsed.status) || hasLinkedExpense;
  if (!shouldSync) return null;
  if (!parsed.actual_unit_price || parsed.actual_unit_price <= 0) {
    return {
      message:
        "Isi harga aktual lebih dari Rp0 sebelum item berstatus Sudah dibeli atau Siap digunakan.",
      errors: {
        actual_unit_price:
          "Harga aktual wajib lebih dari Rp0 agar tercatat di Keuangan.",
      },
      values,
    };
  }

  const total = Math.round(parsed.actual_unit_price * parsed.quantity);
  if (!Number.isSafeInteger(total) || total <= 0) {
    return {
      message:
        "Total pembelian tidak valid. Periksa jumlah dan harga aktual.",
      errors: {
        actual_unit_price:
          "Total pembelian harus lebih dari Rp0 dan tidak melebihi batas nominal.",
      },
      values,
    };
  }
  return null;
}
