export function formatCurrency(
  amount: number,
  currency: string = "INR"
): string {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
    }).format(amount);
  } catch {
    // Fallback if Intl/currency not available
    const prefix = currency === "INR" ? "₹" : `${currency} `;
    return `${prefix}${amount.toFixed(2)}`;
  }
}

export function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString("en-IN");
  } catch {
    return iso;
  }
}
