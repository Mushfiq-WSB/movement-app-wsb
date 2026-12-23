import * as XLSX from "xlsx";
import type { Report } from "./supabase";
import { daysBetween, monthRange } from "./dates";
import { STATUSES } from "./supabase";

const weekday = (iso: string) =>
  new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { weekday: "long" });

const lateText = (r: Report) => (r.late_work ? "Yes" : "");

/**
 * Builds the monthly workbook: Summary, All Entries (name-wise) and one sheet per developer.
 * For the running month the range stops at today (e.g. 1-20 Dec if downloaded on 20 Dec).
 */
export function downloadMonthlyReport(month: string, reports: Report[], developers: string[]) {
  const { first, last } = monthRange(month);
  const days = daysBetween(first, last);
  const inRange = reports.filter((r) => r.report_date >= first && r.report_date <= last);

  const names = Array.from(new Set([...developers, ...inRange.map((r) => r.developer_name)]));
  const wb = XLSX.utils.book_new();

  // 1) Summary
  const summary = names.map((name) => {
    const mine = inRange.filter((r) => r.developer_name === name);
    const row: Record<string, string | number> = { Developer: name };
    for (const s of STATUSES) row[s] = mine.filter((r) => r.status === s).length;
    row["Worked late / late meeting"] = mine.filter((r) => r.late_work).length;
    row["Days reported"] = mine.length;
    row["Days not reported"] = days.length - mine.length;
    return row;
  });
  const wsSum = XLSX.utils.json_to_sheet(summary);
  XLSX.utils.sheet_add_aoa(
    wsSum,
    [[], [`Period: ${first} to ${last} (${days.length} days)`], [`Generated: ${new Date().toLocaleString("en-GB")}`]],
    { origin: -1 }
  );
  wsSum["!cols"] = [{ wch: 16 }, ...STATUSES.map(() => ({ wch: 14 })), { wch: 24 }, { wch: 14 }, { wch: 18 }];
  XLSX.utils.book_append_sheet(wb, wsSum, "Summary");

  // 2) All entries, name-wise then date-wise
  const sorted = [...inRange].sort(
    (a, b) => a.developer_name.localeCompare(b.developer_name) || a.report_date.localeCompare(b.report_date)
  );
  const all = sorted.map((r) => ({
    Developer: r.developer_name,
    Date: r.report_date,
    Day: weekday(r.report_date),
    Status: r.status,
    Tasks: r.tasks || "",
    "Reason / Note": r.reason || "",
    "Worked late / late meeting": lateText(r),
    "Late work details": r.late_work_note || "",
  }));
  const wsAll = XLSX.utils.json_to_sheet(all.length ? all : [{ Developer: "No entries in this period" }]);
  wsAll["!cols"] = [{ wch: 14 }, { wch: 12 }, { wch: 11 }, { wch: 15 }, { wch: 60 }, { wch: 40 }, { wch: 12 }, { wch: 40 }];
  XLSX.utils.book_append_sheet(wb, wsAll, "All Entries");

  // 3) One sheet per developer, every day of the period (missing days marked)
  for (const name of names) {
    const map = new Map(inRange.filter((r) => r.developer_name === name).map((r) => [r.report_date, r]));
    const rows = days.map((d) => {
      const r = map.get(d);
      return {
        Date: d,
        Day: weekday(d),
        Status: r ? r.status : "No report",
        Tasks: r?.tasks || "",
        "Reason / Note": r?.reason || "",
        "Worked late / late meeting": r ? lateText(r) : "",
        "Late work details": r?.late_work_note || "",
      };
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    ws["!cols"] = [{ wch: 12 }, { wch: 11 }, { wch: 15 }, { wch: 60 }, { wch: 40 }, { wch: 12 }, { wch: 40 }];
    XLSX.utils.book_append_sheet(wb, ws, name.replace(/[\\/?*\[\]:]/g, "").slice(0, 31) || "Developer");
  }

  const fileName = `Web_Soft_BD_Task_Report_${month}_upto_${last}.xlsx`;
  XLSX.writeFile(wb, fileName, { compression: true });
  return fileName;
}
