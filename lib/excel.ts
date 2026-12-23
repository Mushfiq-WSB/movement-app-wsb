import * as XLSX from "xlsx";
import type { Movement } from "./supabase";
import { monthRange, prettyTime, weekday } from "./dates";

const sheetName = (s: string) => s.replace(/[\\/?*\[\]:]/g, "").slice(0, 31) || "Sheet";

function registerRows(rows: Movement[]) {
  return rows.map((r) => ({
    Date: r.movement_date,
    Day: weekday(r.movement_date),
    Name: r.full_name || "",
    Designation: r.designation || "",
    Type: r.movement_type,
    Place: r.place || "",
    Purpose: r.purpose,
    "Out Time": prettyTime(r.out_time),
    "Return Time": prettyTime(r.return_time),
    Remarks: r.remarks || "",
  }));
}
const COLS = [{ wch: 11 }, { wch: 6 }, { wch: 22 }, { wch: 20 }, { wch: 22 }, { wch: 22 }, { wch: 40 }, { wch: 10 }, { wch: 11 }, { wch: 36 }];

/**
 * Monthly movement report. One person: Register + Summary.
 * Several people: Summary, All Entries and one sheet per person.
 */
export function downloadMonthlyExcel(month: string, rows: Movement[], fileLabel: string) {
  const { first, last } = monthRange(month);
  const sorted = [...rows].sort(
    (a, b) => a.movement_date.localeCompare(b.movement_date) || (a.full_name || "").localeCompare(b.full_name || "")
  );
  const people = Array.from(new Set(sorted.map((r) => r.user_id)));
  const types = Array.from(new Set(sorted.map((r) => r.movement_type))).sort();
  const wb = XLSX.utils.book_new();

  // Summary
  const summary = people.map((uid) => {
    const mine = sorted.filter((r) => r.user_id === uid);
    const row: Record<string, string | number> = {
      Name: mine[mine.length - 1]?.full_name || "",
      Designation: mine[mine.length - 1]?.designation || "",
    };
    for (const t of types) row[t] = mine.filter((r) => r.movement_type === t).length;
    row["Total entries"] = mine.length;
    return row;
  });
  const wsSum = XLSX.utils.json_to_sheet(summary.length ? summary : [{ Name: "No entries in this month" }]);
  XLSX.utils.sheet_add_aoa(
    wsSum,
    [[], ["Web Soft BD - Movement Register"], [`Period: ${first} to ${last}`], [`Generated: ${new Date().toLocaleString("en-GB")}`]],
    { origin: -1 }
  );
  wsSum["!cols"] = [{ wch: 22 }, { wch: 20 }, ...types.map(() => ({ wch: 16 })), { wch: 13 }];

  const wsAll = XLSX.utils.json_to_sheet(sorted.length ? registerRows(sorted) : [{ Date: "No entries in this month" }]);
  wsAll["!cols"] = COLS;

  if (people.length <= 1) {
    XLSX.utils.book_append_sheet(wb, wsAll, "Register");
    XLSX.utils.book_append_sheet(wb, wsSum, "Summary");
  } else {
    XLSX.utils.book_append_sheet(wb, wsSum, "Summary");
    XLSX.utils.book_append_sheet(wb, wsAll, "All Entries");
    const used = new Set<string>();
    for (const uid of people) {
      const mine = sorted.filter((r) => r.user_id === uid);
      let name = sheetName(mine[mine.length - 1]?.full_name || "Staff");
      while (used.has(name)) name = sheetName(name.slice(0, 28) + "_" + used.size);
      used.add(name);
      const ws = XLSX.utils.json_to_sheet(registerRows(mine));
      ws["!cols"] = COLS;
      XLSX.utils.book_append_sheet(wb, ws, name);
    }
  }

  const safe = fileLabel.replace(/[^A-Za-z0-9 _-]/g, "").trim().replace(/\s+/g, "_") || "All";
  const fileName = `Movement_Register_${safe}_${month}.xlsx`;
  XLSX.writeFile(wb, fileName, { compression: true });
  return fileName;
}
