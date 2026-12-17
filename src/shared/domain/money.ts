/** Montant en centimes d'euro (entier). Voir ADR 0003. */
export type Cents = number;

/** Formate un montant pour l'affichage : 1490 → "14,90 €". */
export function formatEuros(cents: Cents): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  const euros = Math.floor(abs / 100);
  const rest = String(abs % 100).padStart(2, '0');
  return `${sign}${euros},${rest} €`;
}
