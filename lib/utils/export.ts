import { dayjs, ISO_DATE } from "./date";
import { slugifyFilename } from "./format";

export interface SheetData {
  name: string;
  rows: Record<string, unknown>[];
}

/** "Danh sách học viên" → "danh-sach-hoc-vien_2026-08-18" */
export function buildFilename(base: string): string {
  return `${slugifyFilename(base)}_${dayjs().format(ISO_DATE)}`;
}

/**
 * Xuất một hoặc nhiều sheet ra file .xlsx.
 * `xlsx` được import động để không nằm trong bundle khởi động.
 */
export async function exportToExcel(
  sheets: SheetData[],
  filename: string,
): Promise<void> {
  const XLSX = await import("xlsx");
  const book = XLSX.utils.book_new();

  for (const sheet of sheets) {
    const rows = sheet.rows.length > 0 ? sheet.rows : [{ "(không có dữ liệu)": "" }];
    const worksheet = XLSX.utils.json_to_sheet(rows);
    worksheet["!cols"] = autoColumnWidths(rows);
    XLSX.utils.book_append_sheet(book, worksheet, safeSheetName(sheet.name));
  }

  XLSX.writeFile(book, `${filename}.xlsx`);
}

/** Excel giới hạn tên sheet 31 ký tự và cấm các ký tự : / ? * [ ] */
const INVALID_SHEET_CHARS = [":", "/", "?", "*", "[", "]"];

function safeSheetName(name: string): string {
  let out = name;
  for (const ch of INVALID_SHEET_CHARS) out = out.split(ch).join(" ");
  return out.slice(0, 31) || "Sheet";
}

function autoColumnWidths(rows: Record<string, unknown>[]) {
  const headers = Object.keys(rows[0] ?? {});
  return headers.map((header) => {
    const longest = rows.reduce((max, row) => {
      const len = String(row[header] ?? "").length;
      return len > max ? len : max;
    }, header.length);
    return { wch: Math.min(Math.max(longest + 2, 10), 45) };
  });
}

/**
 * Xuất CSV có BOM UTF-8 để Excel trên Windows đọc đúng tiếng Việt.
 */
export function exportToCsv(
  rows: Record<string, unknown>[],
  filename: string,
): void {
  if (rows.length === 0) {
    throw new Error("Không có dữ liệu để xuất.");
  }

  const headers = Object.keys(rows[0]);
  const lines = [
    headers.map(escapeCsv).join(","),
    ...rows.map((row) => headers.map((h) => escapeCsv(row[h])).join(",")),
  ];

  // BOM giúp Excel nhận diện UTF-8
  const BOM = "\ufeff";
  const blob = new Blob([BOM + lines.join("\r\n")], {
    type: "text/csv;charset=utf-8;",
  });
  downloadBlob(blob, `${filename}.csv`);
}

function escapeCsv(value: unknown): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
