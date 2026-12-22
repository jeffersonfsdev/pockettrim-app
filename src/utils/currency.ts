/**
 * Converts integer cents (e.g. 2550) to formatted BRL string ("R$ 25,50").
 */
export function formatCurrency(cents: number): string {
  const safeCents = Number.isFinite(cents) ? Math.round(cents) : 0;
  const isNegative = safeCents < 0;
  const abs = Math.abs(safeCents);
  const reais = Math.floor(abs / 100);
  const centavos = abs % 100;
  const formattedReais = reais.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const formattedCentavos = centavos.toString().padStart(2, '0');
  return `${isNegative ? '-' : ''}R$ ${formattedReais},${formattedCentavos}`;
}

/**
 * Parses a user-entered BRL string (e.g. "25,50" or "25.50" or "25") into integer cents.
 */
export function parseCurrencyToCents(input: string): number {
  const cleaned = input.replace(/[^\d.,]/g, '').trim();
  if (!cleaned) return 0;

  // Handle Brazilian comma decimal separator
  if (cleaned.includes(',')) {
    const parts = cleaned.split(',');
    const intPart = parts[0].replace(/\./g, '') || '0';
    const decPart = (parts[1] || '').slice(0, 2).padEnd(2, '0');
    return parseInt(intPart, 10) * 100 + parseInt(decPart, 10);
  }

  // Handle dot if used as decimal separator
  if (cleaned.includes('.')) {
    const parts = cleaned.split('.');
    if (parts[parts.length - 1].length <= 2) {
      const intPart = parts.slice(0, -1).join('') || '0';
      const decPart = parts[parts.length - 1].padEnd(2, '0');
      return parseInt(intPart, 10) * 100 + parseInt(decPart, 10);
    }
    return parseInt(cleaned.replace(/\./g, ''), 10) * 100;
  }

  return parseInt(cleaned, 10) * 100;
}

/**
 * Formats integer cents to plain editable string without "R$ " (e.g. 2550 -> "25,50").
 */
export function centsToInputString(cents: number): string {
  if (!cents) return '';
  const reais = Math.floor(cents / 100);
  const centavos = cents % 100;
  return `${reais},${centavos.toString().padStart(2, '0')}`;
}
