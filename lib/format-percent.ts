// Formats a percent with an explicit sign and 2 decimals, like +12.30%.
export function formatSignedPercent(value: number): string {
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`
}
