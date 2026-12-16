const INTEGER_DRAFT_PATTERN = /^\d*$/;
const DECIMAL_DRAFT_PATTERN = /^\d*\.?\d*$/;

/**
 * Checks whether a raw input string is an acceptable in-progress numeric draft.
 * Empty string ("") and incomplete decimals (".", "3.") are allowed while editing
 * so users can backspace the last digit without an undeletable "0" reappearing.
 */
export function isValidNumericDraft(raw: string, allowDecimal: boolean): boolean {
  return allowDecimal ? DECIMAL_DRAFT_PATTERN.test(raw) : INTEGER_DRAFT_PATTERN.test(raw);
}

/**
 * Parses a numeric draft into a finite number when complete, or null when the
 * draft is empty / incomplete (e.g. "" or ".").
 */
export function parseNumericDraft(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed === '.') {
    return null;
  }
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Resolves the final numeric value on blur, falling back when the user leaves
 * the input empty or incomplete.
 */
export function resolveNumericBlur(raw: string, fallback: number): number {
  return parseNumericDraft(raw) ?? fallback;
}
