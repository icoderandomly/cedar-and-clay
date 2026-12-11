export function formatCurrency(amount) {
  const numeric = Number(amount || 0);
  const hasDecimals = Math.round(numeric * 100) % 100 !== 0;
  return `₹${numeric.toLocaleString('en-IN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2
  })}`;
}
