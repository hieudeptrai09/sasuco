const vndFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat("vi-VN");

export function formatVnd(value?: number | null): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return vndFormatter.format(value);
}

export function formatNumber(value?: number | null): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return numberFormatter.format(value);
}

/** 0.8734 → "87,3%" */
export function formatPercent(ratio?: number | null, digits = 1): string {
  if (ratio === null || ratio === undefined || Number.isNaN(ratio)) return "—";
  return `${(ratio * 100).toFixed(digits).replace(".", ",")}%`;
}

export function formatScore(value?: number | null): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return value.toFixed(1).replace(".", ",");
}

/** Bỏ dấu tiếng Việt để tìm kiếm/so sánh không phân biệt dấu. */
export function removeVietnameseTones(str: string): string {
  return str
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
}

/** So khớp tìm kiếm không phân biệt hoa thường và dấu. */
export function matchSearch(haystack: string, needle: string): boolean {
  if (!needle.trim()) return true;
  return removeVietnameseTones(haystack)
    .toLowerCase()
    .includes(removeVietnameseTones(needle).toLowerCase().trim());
}

/** "Nguyễn Văn An" → "NA" */
export function initialsOf(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (
    parts[0].charAt(0) + parts[parts.length - 1].charAt(0)
  ).toUpperCase();
}

export function slugifyFilename(str: string): string {
  return removeVietnameseTones(str)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
