// Formats a percent with an explicit sign and 2 decimals, like +12.30%.
export function formatSignedPercent(value: number): string {
  const rounded = value.toFixed(2)
  if (Number(rounded) === 0) return "+0.00%"
  return `${value >= 0 ? "+" : ""}${rounded}%`
}
