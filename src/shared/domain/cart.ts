import {
  DISCOUNT_CODES,
  FREE_SHIPPING_THRESHOLD_CENTS,
  SHIPPING_FEE_CENTS,
} from './business-rules';
import type { Cents } from './money';

export type CartStatus = 'OPEN' | 'ORDERED';

export interface CartLine {
  readonly productId: string;
  readonly productName: string;
  /** Prix unitaire figé au moment de l'ajout au panier. */
  readonly unitPriceCents: Cents;
  readonly quantity: number;
}

export interface Cart {
  readonly id: string;
  readonly status: CartStatus;
  readonly lines: readonly CartLine[];
  /** R4 : un seul code promo par panier. */
  readonly discountCode: string | null;
}

export interface CartTotals {
  readonly itemCount: number;
  readonly subtotalCents: Cents;
  readonly discountCents: Cents;
  readonly shippingCents: Cents;
  readonly totalCents: Cents;
}

export interface CartView extends Cart {
  readonly totals: CartTotals;
}

export function emptyCart(id: string): Cart {
  return { id, status: 'OPEN', lines: [], discountCode: null };
}

export function countItems(lines: readonly CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}

export function subtotalOf(lines: readonly CartLine[]): Cents {
  return lines.reduce((sum, line) => sum + line.unitPriceCents * line.quantity, 0);
}

/**
 * Calcule les montants du panier.
 * - R4 : la remise du code s'applique si le sous-total atteint le minimum du code.
 * - R6 : port offert dès 100 € (montant APRÈS remise), sinon 4,90 €. Panier vide : pas de port.
 * Arrondi : la remise est arrondie au centime le plus proche.
 */
export function computeTotals(lines: readonly CartLine[], discountCode: string | null): CartTotals {
  const subtotalCents = subtotalOf(lines);
  const rule = discountCode ? DISCOUNT_CODES[discountCode] : undefined;
  const discountCents =
    rule && subtotalCents >= rule.minSubtotalCents
      ? Math.round((subtotalCents * rule.percent) / 100)
      : 0;
  const afterDiscount = subtotalCents - discountCents;
  const shippingCents =
    lines.length === 0 || afterDiscount >= FREE_SHIPPING_THRESHOLD_CENTS ? 0 : SHIPPING_FEE_CENTS;

  return {
    itemCount: countItems(lines),
    subtotalCents,
    discountCents,
    shippingCents,
    totalCents: afterDiscount + shippingCents,
  };
}

export function toCartView(cart: Cart): CartView {
  return { ...cart, totals: computeTotals(cart.lines, cart.discountCode) };
}
