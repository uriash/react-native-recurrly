const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Parse a user-typed price using the device's separators (expo-localization's decimalSeparator /
 * digitGroupingSeparator). Returns null unless the text is a positive number with at most 2 decimals,
 * written either without grouping ("1000.50") or with correct groups of 3 ("1,000.50").
 * So "12,50" on an en-US device is rejected rather than read as 1250.
 *
 * ponytail: no Intl here on purpose — Hermes lacks Intl.NumberFormat#formatToParts, which
 * @internationalized/number needs, and it crashed the modal.
 */
export const parsePrice = (input: string, decimal = ".", group = ","): number | null => {
  const text = input.replace(/\s/g, "");
  const d = escape(decimal);
  // Whitespace group separators (fr-FR etc.) are already stripped, so only the ungrouped form applies.
  const grouped = group.trim() && group !== decimal ? `|\\d{1,3}(?:${escape(group)}\\d{3})+` : "";
  if (!new RegExp(`^(?:\\d+${grouped})(?:${d}\\d{1,2})?$`).test(text)) return null;

  const value = Number(text.split(group).join("").replace(decimal, "."));
  return value > 0 ? value : null;
};
