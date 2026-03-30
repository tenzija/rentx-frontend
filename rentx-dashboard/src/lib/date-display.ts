const DEFAULT_DATE_FALLBACK = "N/A";
const UNIX_MILLISECONDS_THRESHOLD = 1_000_000_000_000;

function padToTwoDigits(value: number) {
  return String(value).padStart(2, "0");
}

function formatDateLabelFromDate(date: Date) {
  const day = padToTwoDigits(date.getDate());
  const month = padToTwoDigits(date.getMonth() + 1);
  const year = date.getFullYear();
  return `DATE (${day}/${month}/${year})`;
}

function parseFiniteNumber(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }

  if (typeof value === "bigint") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!/^-?\d+(?:\.\d+)?$/.test(trimmed)) return null;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function unixDateFrom(value: unknown): Date | null {
  const parsed = parseFiniteNumber(value);
  if (parsed == null || parsed <= 0) return null;

  const milliseconds =
    Math.abs(parsed) >= UNIX_MILLISECONDS_THRESHOLD ? parsed : parsed * 1000;
  const date = new Date(milliseconds);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

export function formatDateLabelFromUnix(value: unknown, fallback = DEFAULT_DATE_FALLBACK) {
  const date = unixDateFrom(value);
  if (!date) return fallback;
  return formatDateLabelFromDate(date);
}

export function formatDateLabel(value: unknown, fallback = DEFAULT_DATE_FALLBACK) {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return fallback;
    return formatDateLabelFromDate(value);
  }

  const unixDate = unixDateFrom(value);
  if (unixDate) return formatDateLabelFromDate(unixDate);

  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (!trimmed) return fallback;

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return fallback;
  return formatDateLabelFromDate(parsed);
}
