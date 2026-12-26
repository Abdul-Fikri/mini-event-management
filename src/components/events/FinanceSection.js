"use client";

import Link from "next/link";
import { useState } from "react";
import { deleteBudgetCategory, deleteTransaction } from "@/actions/finance";
import { ConfirmDeleteButton } from "@/components/ui/ConfirmDeleteButton";
import { Alert } from "@/components/ui/Alert";
import BudgetCategoryForm from "@/components/events/BudgetCategoryForm";
import TransactionForm from "@/components/events/TransactionForm";
import ListPagination from "@/components/ui/ListPagination";
import Modal from "@/components/ui/Modal";
import {
  getFinanceErrorMessage,
  getTransactionSourceMeta,
  summarizeEventFinance,
} from "@/lib/events/finance";

const PAGE_SIZE = 5;
const currency = (value) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(value ?? 0));
const dateFmt = (value) => new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" }).format(new Date(value + "T00:00:00"));

function PageSummary({ startIndex, visibleCount, total, label }) {
  if (!total) return <p className="text-xs text-zinc-500">Belum ada {label}.</p>;
  return <p className="text-xs text-zinc-500" aria-live="polite">Menampilkan {startIndex + 1}–{startIndex + visibleCount} dari {total} {label}.</p>;
}

export default function FinanceSection({
  eventId,
  targetBudget,
  categories,
  transactions,
  members,
  recorderMembers = members,
  commitments = [],
  financeError = "",
  standaloneView = null,
  eventBasePath = `/events/${eventId}`,
}) {
  const [categoryPage, setCategoryPage] = useState(1);
  const [transactionPage, setTransactionPage] = useState(1);
  const [commitmentPage, setCommitmentPage] = useState(1);
  const [activeForm, setActiveForm] = useState(null);

  const {
    income,
    expense,
    planned,
    committed,
    unpricedCommitments,
    remainingAfterCommitment,
    cash,
    expenseByCategory,
    commitmentByCategory,
  } = summarizeEventFinance({ targetBudget, categories, transactions, commitments });
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const memberById = new Map(members.map((member) => [member.id, member]));
  const errorAlert = getFinanceErrorMessage(financeError, standaloneView ?? "all");

  const basePath = `${eventBasePath}/keuangan`;
  const returnTo = standaloneView ? `${basePath}/${standaloneView}` : basePath;
  const categoryTotalPages = Math.max(1, Math.ceil(categories.length / PAGE_SIZE));
  const transactionTotalPages = Math.max(1, Math.ceil(transactions.length / PAGE_SIZE));
  const commitmentTotalPages = Math.max(1, Math.ceil(commitments.length / PAGE_SIZE));
  const currentCategoryPage = Math.min(categoryPage, categoryTotalPages);
  const currentTransactionPage = Math.min(transactionPage, transactionTotalPages);
  const currentCommitmentPage = Math.min(commitmentPage, commitmentTotalPages);
  const categoryStart = (currentCategoryPage - 1) * PAGE_SIZE;
  const transactionStart = (currentTransactionPage - 1) * PAGE_SIZE;
  const commitmentStart = (currentCommitmentPage - 1) * PAGE_SIZE;
  const visibleCategories = categories.slice(categoryStart, categoryStart + PAGE_SIZE);
  const visibleTransactions = transactions.slice(transactionStart, transactionStart + PAGE_SIZE);
  const visibleCommitments = commitments.slice(commitmentStart, commitmentStart + PAGE_SIZE);

  const categoryCards = (rows) => rows.map((category) => {
    const actual = expenseByCategory.get(category.id) ?? 0;
    const categoryCommitment = commitmentByCategory.get(category.id) ?? 0;
    const remaining = Number(category.planned_amount) - actual - categoryCommitment;
    const used = transactions.some((item) => item.category_id === category.id);
    const hasCommitments = commitments.some((item) => item.category_id === category.id);
    const deleteMessage = used
      ? "Kategori ini memiliki transaksi terkait dan tidak dapat dihapus selama transaksi tersebut masih ada."
      : hasCommitments
        ? "Kategori ini dipakai item pengadaan berstatus Dipesan. Jika kategori dihapus, item tersebut akan menjadi Tanpa kategori. Lanjutkan?"
        : "Hapus kategori anggaran ini?";

    return (
      <article key={category.id} className="management-card p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h4 className="font-medium">{category.name}</h4>
            <p className="mt-1 text-sm text-zinc-600">
              Rencana: {currency(category.planned_amount)} · Aktual: {currency(actual)} · Komitmen: {currency(categoryCommitment)} · Sisa: <span className={remaining < 0 ? "font-semibold text-red-700" : "font-medium"}>{currency(remaining)}</span>
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:pl-3">
            <button
              type="button"
              onClick={() => setActiveForm({ type: "category", mode: "edit", data: category })}
              className="inline-flex items-center justify-center rounded-xl border border-[#D7E6F5] bg-white px-3.5 py-2 text-sm font-semibold text-[#407BB0] transition-colors hover:bg-[#F0F5FA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#407BB0]"
            >
              Edit
            </button>
            <form action={deleteBudgetCategory}>
              <input type="hidden" name="event_id" value={eventId} />
              <input type="hidden" name="return_to" value={returnTo} />
              <input type="hidden" name="category_id" value={category.id} />
              <ConfirmDeleteButton message={deleteMessage}>Hapus</ConfirmDeleteButton>
            </form>
          </div>
        </div>
      </article>
    );
  });

  const transactionCards = (rows) => rows.map((transaction) => {
    const {
      historicalProcurement,
      fromProcurement,
      fromSponsor,
      isReadOnly,
      sourceLabel,
      managedLabel,
      managedPathSuffix,
    } = getTransactionSourceMeta(transaction);

    return (
      <article key={transaction.id} className="management-card p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="font-medium">{transaction.description}</h4>
              <span className={`rounded-full px-2 py-0.5 text-xs ${transaction.type === "income" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>{transaction.type === "income" ? "Pemasukan" : "Pengeluaran"}</span>
              <span className={`rounded-full px-2 py-0.5 text-xs ${fromProcurement ? "bg-blue-50 text-blue-700" : fromSponsor ? "bg-emerald-50 text-emerald-700" : "bg-zinc-100 text-zinc-600"}`}>{sourceLabel}</span>
            </div>
            <p className={`mt-1 font-semibold ${transaction.type === "income" ? "text-emerald-700" : ""}`}>{currency(transaction.amount)}</p>
            <p className="mt-1 text-xs text-zinc-500">{dateFmt(transaction.trx_date)} · {categoryById.get(transaction.category_id)?.name ?? "Tanpa kategori"} · {memberById.get(transaction.recorded_by)?.full_name ?? "Pencatat tidak ditentukan"}</p>
            {transaction.reference ? <p className="mt-1 text-xs text-zinc-500">Referensi: {transaction.reference}</p> : null}
            {isReadOnly ? (
              <Link className="mt-2 inline-block text-xs font-semibold text-[#407BB0] hover:text-[#32628E] hover:underline" href={`${eventBasePath}${managedPathSuffix}`}>{managedLabel} →</Link>
            ) : historicalProcurement ? (
              <p className="mt-2 text-xs text-zinc-500">Item Pengadaan asal sudah dihapus; transaksi tetap dipertahankan sebagai riwayat keuangan.</p>
            ) : null}
          </div>
          {!isReadOnly ? (
            <div className="flex shrink-0 items-center gap-2 sm:pl-3">
              <button
                type="button"
                onClick={() => setActiveForm({ type: "transaction", mode: "edit", data: transaction })}
                className="inline-flex items-center justify-center rounded-xl border border-[#D7E6F5] bg-white px-3.5 py-2 text-sm font-semibold text-[#407BB0] transition-colors hover:bg-[#F0F5FA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#407BB0]"
              >
                Edit
              </button>
              <form action={deleteTransaction}>
                <input type="hidden" name="event_id" value={eventId} />
                <input type="hidden" name="return_to" value={returnTo} />
                <input type="hidden" name="transaction_id" value={transaction.id} />
                <ConfirmDeleteButton message={`Hapus transaksi "${transaction.description}"?`}>Hapus</ConfirmDeleteButton>
              </form>
            </div>
          ) : <span className="self-start text-xs text-zinc-500">{managedLabel}</span>}
        </div>
      </article>
    );
  });

  const formModal = (
    <Modal
      open={Boolean(activeForm)}
      onClose={() => setActiveForm(null)}
      title={activeForm?.type === "category"
        ? activeForm.mode === "edit" ? "Edit kategori anggaran" : "Tambah kategori anggaran"
        : activeForm?.mode === "edit" ? "Edit transaksi keuangan" : "Tambah transaksi manual"}
      description={activeForm?.type === "category"
        ? "Atur nama kategori dan rencana anggaran event."
        : "Catat pemasukan atau pengeluaran aktual event."}
      size="md"
    >
      {activeForm?.type === "category" ? (
        <BudgetCategoryForm key={activeForm.data?.id ?? "new-budget-category"} eventId={eventId} category={activeForm.data ?? null} returnTo={returnTo} />
      ) : activeForm?.type === "transaction" ? (
        <TransactionForm key={activeForm.data?.id ?? "new-finance-transaction"} eventId={eventId} categories={categories} members={recorderMembers} transaction={activeForm.data ?? null} returnTo={returnTo} />
      ) : null}
    </Modal>
  );

  const commitmentCards = (rows) => rows.map((item) => (
    <div key={item.id} className="flex flex-wrap items-start justify-between gap-3 border-t border-amber-100 pt-3 text-sm">
      <div>
        <p className="font-medium">{item.name}</p>
        <p className="text-xs text-zinc-600">{Number(item.quantity)} {item.unit ?? "unit"} · {categoryById.get(item.category_id)?.name ?? "Tanpa kategori"}</p>
        <Link className="mt-1 inline-block text-xs font-semibold text-[#407BB0] hover:text-[#32628E] hover:underline" href={`${eventBasePath}/pengadaan`}>Lihat item Pengadaan →</Link>
      </div>
      <p className="font-medium tabular-nums">{item.est_unit_price == null ? "Estimasi belum diisi" : currency(Number(item.est_unit_price) * Number(item.quantity))}</p>
    </div>
  ));

  if (standaloneView === "categories") {
    return (
      <section className="management-panel space-y-5 p-5 sm:p-6">
        <div>
          <Link href={basePath} className="management-link text-sm hover:underline">← Kembali ke Keuangan</Link>
          <h2 className="mt-2 text-xl font-semibold">Semua kategori anggaran</h2>
          <p className="text-sm text-zinc-600">Kelola kategori dan pantau anggaran, pengeluaran aktual, serta komitmen per kategori.</p>
        </div>
        {errorAlert ? <Alert>{errorAlert}</Alert> : null}
        {categories.length ? <><PageSummary startIndex={categoryStart} visibleCount={visibleCategories.length} total={categories.length} label="kategori" /><div className="space-y-3">{categoryCards(visibleCategories)}</div><ListPagination currentPage={currentCategoryPage} totalPages={categoryTotalPages} onPageChange={setCategoryPage} /></> : <p className="management-empty p-5 text-center text-sm text-[#64748B]">Belum ada kategori anggaran.</p>}
        {formModal}
      </section>
    );
  }

  if (standaloneView === "transactions") {
    return (
      <section className="management-panel space-y-5 p-5 sm:p-6">
        <div>
          <Link href={basePath} className="management-link text-sm hover:underline">← Kembali ke Keuangan</Link>
          <h2 className="mt-2 text-xl font-semibold">Semua riwayat transaksi</h2>
          <p className="text-sm text-zinc-600">Seluruh pemasukan dan pengeluaran aktual event. Transaksi yang berasal dari Pengadaan tetap dikelola melalui Pengadaan.</p>
        </div>
        {errorAlert ? <Alert>{errorAlert}</Alert> : null}
        {transactions.length ? <><PageSummary startIndex={transactionStart} visibleCount={visibleTransactions.length} total={transactions.length} label="transaksi" /><div className="space-y-3">{transactionCards(visibleTransactions)}</div><ListPagination currentPage={currentTransactionPage} totalPages={transactionTotalPages} onPageChange={setTransactionPage} /></> : <p className="management-empty p-5 text-center text-sm text-[#64748B]">Belum ada transaksi keuangan.</p>}
        {formModal}
      </section>
    );
  }

  if (standaloneView === "commitments") {
    return (
      <section className="management-panel space-y-5 p-5 sm:p-6">
        <div>
          <Link href={basePath} className="management-link text-sm hover:underline">← Kembali ke Keuangan</Link>
          <h2 className="mt-2 text-xl font-semibold">Semua komitmen pengadaan</h2>
          <p className="text-sm text-zinc-600">Barang berstatus Dipesan yang menjadi estimasi komitmen anggaran, bukan pengeluaran aktual.</p>
        </div>
        {commitments.length ? <><PageSummary startIndex={commitmentStart} visibleCount={visibleCommitments.length} total={commitments.length} label="komitmen" /><div className="space-y-2">{commitmentCards(visibleCommitments)}</div><ListPagination currentPage={currentCommitmentPage} totalPages={commitmentTotalPages} onPageChange={setCommitmentPage} />{unpricedCommitments ? <p className="text-xs text-amber-900">{unpricedCommitments} item belum memiliki estimasi harga sehingga belum masuk total komitmen.</p> : null}</> : <p className="management-empty p-5 text-center text-sm text-[#64748B]">Belum ada item berstatus Dipesan.</p>}
      </section>
    );
  }

  return (
    <section className="management-panel space-y-5 p-5 sm:p-6">
      <div><h2 className="text-lg font-semibold">Anggaran dan keuangan</h2><p className="text-sm text-zinc-600">Pantau seluruh pemasukan, pengeluaran aktual, dan komitmen pembelian dari Pengadaan dalam satu pencatatan.</p></div>
      {errorAlert ? <Alert>{errorAlert}</Alert> : null}

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        <div className="management-stat p-3"><p className="text-xs text-zinc-500">Target anggaran event</p><p className="mt-1 font-semibold">{currency(targetBudget)}</p></div>
        <div className="management-stat p-3"><p className="text-xs text-zinc-500">Total anggaran kategori</p><p className="mt-1 font-semibold">{currency(planned)}</p></div>
        <div className="management-stat p-3"><p className="text-xs text-zinc-500">Pengeluaran aktual</p><p className="mt-1 font-semibold">{currency(expense)}</p><p className="text-xs text-zinc-500">Termasuk pembelian dari Pengadaan</p></div>
        <div className="rounded-md bg-amber-50 p-3"><p className="text-xs text-amber-800">Komitmen pengadaan</p><p className="mt-1 font-semibold">{currency(committed)}</p><p className="text-xs text-amber-800">Item berstatus Dipesan, berdasarkan estimasi</p></div>
        <div className={`rounded-md p-3 ${remainingAfterCommitment < 0 ? "bg-red-50" : "bg-zinc-50"}`}><p className="text-xs text-zinc-500">Sisa setelah komitmen</p><p className={`mt-1 font-semibold ${remainingAfterCommitment < 0 ? "text-red-700" : ""}`}>{currency(remainingAfterCommitment)}</p><p className="text-xs text-zinc-500">Anggaran kategori − aktual − komitmen</p></div>
        <div className="management-stat p-3"><p className="text-xs text-zinc-500">Total pemasukan</p><p className="mt-1 font-semibold text-emerald-700">{currency(income)}</p></div>
        <div className="management-stat p-3"><p className="text-xs text-zinc-500">Saldo kas</p><p className={`mt-1 font-semibold ${cash < 0 ? "text-red-700" : ""}`}>{currency(cash)}</p><p className="text-xs text-zinc-500">Pemasukan − pengeluaran aktual</p></div>
      </div>

      <details className="rounded-xl border border-amber-100 bg-amber-50/50 p-4">
        <summary className="cursor-pointer text-sm font-semibold text-amber-900">Rincian komitmen pengadaan ({commitments.length} item)</summary>
        <p className="mt-2 text-xs text-zinc-600">Komitmen adalah barang yang sudah dipesan tetapi belum berstatus Sudah dibeli. Nilainya belum mengurangi saldo kas dan belum dihitung sebagai pengeluaran aktual.</p>
        {commitments.length ? (
          <>
            <div className="mt-3 flex justify-end"><Link href={`${basePath}/commitments`} className="text-xs font-semibold text-[#407BB0] hover:text-[#32628E] hover:underline">Lihat semua komitmen →</Link></div>
            <PageSummary startIndex={commitmentStart} visibleCount={visibleCommitments.length} total={commitments.length} label="komitmen" />
            <div className="mt-2 space-y-2">{commitmentCards(visibleCommitments)}</div>
            <ListPagination currentPage={currentCommitmentPage} totalPages={commitmentTotalPages} onPageChange={setCommitmentPage} />
          </>
        ) : <p className="mt-2 text-sm text-zinc-600">Belum ada item berstatus Dipesan. Item yang dipesan akan muncul di sini sebagai komitmen, bukan pengeluaran aktual.</p>}
        {unpricedCommitments ? <p className="mt-2 text-xs text-amber-900">{unpricedCommitments} item belum memiliki estimasi harga sehingga belum masuk total komitmen.</p> : null}
      </details>

      <div className="space-y-4 border-t border-[#EEF2F6] pt-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h3 className="font-semibold">Kategori anggaran</h3><p className="text-sm text-zinc-600">Bandingkan batas biaya dengan pengeluaran aktual dan komitmen pembelian per kategori.</p></div>
          {categories.length > 0 ? <Link href={`${basePath}/categories`} className="shrink-0 management-link text-sm hover:underline">Lihat semua kategori</Link> : null}
        </div>
        {categories.length ? <><PageSummary startIndex={categoryStart} visibleCount={visibleCategories.length} total={categories.length} label="kategori" /><div className="space-y-3">{categoryCards(visibleCategories)}</div><ListPagination currentPage={currentCategoryPage} totalPages={categoryTotalPages} onPageChange={setCategoryPage} /></> : <p className="management-empty p-5 text-center text-sm text-[#64748B]">Belum ada kategori anggaran.</p>}
        <button type="button" onClick={() => setActiveForm({ type: "category", mode: "add" })} className="rounded-xl bg-[#407BB0] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#32628E]">+ Tambah kategori anggaran</button>
      </div>

      <div className="space-y-4 border-t border-[#EEF2F6] pt-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h3 className="font-semibold">Riwayat transaksi</h3><p className="text-sm text-zinc-600">Semua pemasukan dan pengeluaran aktual tercatat di sini. Pembelian berstatus Sudah dibeli dari Pengadaan masuk otomatis, jadi jangan input ulang secara manual.</p></div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setActiveForm({ type: "transaction", mode: "add" })} className="rounded-xl bg-[#407BB0] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#32628E]">+ Tambah transaksi manual</button>
            {transactions.length > 0 ? <Link href={`${basePath}/transactions`} className="shrink-0 management-link text-sm hover:underline">Lihat semua transaksi</Link> : null}
          </div>
        </div>
        {transactions.length ? <><PageSummary startIndex={transactionStart} visibleCount={visibleTransactions.length} total={transactions.length} label="transaksi" /><div className="space-y-3">{transactionCards(visibleTransactions)}</div><ListPagination currentPage={currentTransactionPage} totalPages={transactionTotalPages} onPageChange={setTransactionPage} /></> : <p className="management-empty p-5 text-center text-sm text-[#64748B]">Belum ada transaksi keuangan.</p>}
        
      </div>
      {formModal}
    </section>
  );
}
