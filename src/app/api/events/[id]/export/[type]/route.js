import { requireEventAccess } from "@/lib/auth";
import {
  EXPORT_CONFIGS,
  mapCommitteeRows,
  mapProcurementRows,
  mapScheduleRows,
  mapTaskRows,
} from "@/lib/exports/event-export-config";
import {
  buildFinanceWorkbook,
  prepareFinanceExportData,
} from "@/lib/exports/finance-workbook";
import {
  buildCommitteeWorkbook,
  buildMembersWorkbook,
  buildProcurementWorkbook,
  buildScheduleWorkbook,
  buildTasksWorkbook,
} from "@/lib/exports/workbooks-core";
import {
  XLSX_CONTENT_TYPE,
  buildExportHeaders,
  csvCell,
  safeFilename,
} from "@/lib/exports/xlsx";

function xlsxResponse(eventName, suffix, workbook) {
  return new Response(workbook, {
    headers: buildExportHeaders({
      contentType: XLSX_CONTENT_TYPE,
      filename: `${safeFilename(eventName)}-${suffix}`,
    }),
  });
}

export async function GET(_request, { params }) {
  const { id, type } = await params;
  const config = EXPORT_CONFIGS[type];
  if (!config) {
    return new Response("Jenis ekspor tidak ditemukan.", { status: 404 });
  }

  const access = await requireEventAccess(id);
  if (!access) {
    return new Response("Event tidak ditemukan.", { status: 404 });
  }
  if (type === "members" && access.role !== "owner") {
    return new Response("Ekspor data anggota grup hanya tersedia untuk Owner.", {
      status: 403,
    });
  }

  const { groupId, supabase } = access;
  const { data: event, error: eventError } = await supabase
    .from("events")
    .select("id,name,target_budget")
    .eq("id", id)
    .eq("group_id", groupId)
    .maybeSingle();
  if (eventError || !event) {
    return new Response("Event tidak ditemukan.", { status: 404 });
  }

  const { data, error } = await config.query(supabase, id, groupId);
  if (error) {
    console.error("[event-csv-export]", type, error.code, error.message);
    return new Response("Data gagal diekspor.", { status: 500 });
  }

  if (type === "members") {
    return xlsxResponse(event.name, config.xlsxSuffix, buildMembersWorkbook(data ?? []));
  }
  if (type === "committee") {
    return xlsxResponse(
      event.name,
      config.xlsxSuffix,
      buildCommitteeWorkbook(mapCommitteeRows(data ?? []))
    );
  }
  if (type === "schedule") {
    return xlsxResponse(
      event.name,
      config.xlsxSuffix,
      buildScheduleWorkbook(mapScheduleRows(data ?? []))
    );
  }
  if (type === "finance") {
    const [budgetResult, procurementResult] = await Promise.all([
      supabase
        .from("budget_categories")
        .select("id,name,planned_amount")
        .eq("event_id", id)
        .eq("group_id", groupId)
        .order("name"),
      supabase
        .from("procurement_items")
        .select("category_id,status,quantity,est_unit_price,procurement_type")
        .eq("event_id", id)
        .eq("group_id", groupId),
    ]);
    if (budgetResult.error || procurementResult.error) {
      const queryError = budgetResult.error ?? procurementResult.error;
      console.error("[event-finance-export]", queryError.code, queryError.message);
      return new Response("Ringkasan keuangan gagal diekspor.", { status: 500 });
    }
    const { financeRows, summary, categoryRows } = prepareFinanceExportData({
      event,
      transactions: data ?? [],
      categories: budgetResult.data ?? [],
      procurementItems: procurementResult.data ?? [],
    });
    return xlsxResponse(
      event.name,
      config.xlsxSuffix,
      buildFinanceWorkbook(financeRows, summary, categoryRows)
    );
  }
  if (type === "procurement") {
    return xlsxResponse(
      event.name,
      config.xlsxSuffix,
      buildProcurementWorkbook(mapProcurementRows(data ?? []))
    );
  }
  if (type === "tasks") {
    return xlsxResponse(
      event.name,
      config.xlsxSuffix,
      buildTasksWorkbook(mapTaskRows(data ?? []))
    );
  }

  const rows = [config.headers, ...(data ?? []).map(config.map)];
  const csv = "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
  return new Response(csv, {
    headers: buildExportHeaders({
      contentType: "text/csv; charset=utf-8",
      filename: `${safeFilename(event.name)}-${config.filename}.csv`,
    }),
  });
}
