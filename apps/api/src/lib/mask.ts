/**
 * Masks a user's display name for PDPA-safe public responses.
 * Example: "สมชาย" -> "ส***ย", "John Doe" -> "J***e"
 */
export function maskDisplayName(name: string | null | undefined): string {
  const trimmed = (name ?? "").trim();
  if (!trimmed) return "ผู้ใช้งาน";
  const chars = Array.from(trimmed);
  if (chars.length <= 2) {
    return `${chars[0]}*`;
  }
  return `${chars[0]}***${chars[chars.length - 1]}`;
}

export function normalizeTaxId(taxId: string | null | undefined): string | null {
  if (!taxId) return null;
  const digits = taxId.replace(/\D/g, "");
  return digits.length > 0 ? digits : null;
}
