export function formatAmount(amount: number, showDecimals = true) {
  const digits = showDecimals ? 2 : 0;
  return amount.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
