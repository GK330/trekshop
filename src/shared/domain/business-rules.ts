/**
 * Paramètres des règles métier de TrekShop, centralisés en un seul endroit.
 * Tous les montants sont en centimes d'euro (voir ADR 0003).
 */

/** R3 : nombre maximal d'articles (somme des quantités) dans un panier. */
export const CART_MAX_ITEMS = 5;

/** R3 : montant maximal d'un panier (sous-total avant remise). */
export const CART_MAX_AMOUNT_CENTS = 500_00;

/** R4 : codes promo connus. Un seul code par panier. */
export const DISCOUNT_CODES: Readonly<Record<string, DiscountCodeRule>> = {
  RANDO10: { percent: 10, minSubtotalCents: 50_00 },
};

export interface DiscountCodeRule {
  /** Pourcentage de remise appliqué au sous-total. */
  readonly percent: number;
  /** Sous-total minimal (inclus) pour que la remise s'applique. */
  readonly minSubtotalCents: number;
}

/** R6 : frais de port standard. */
export const SHIPPING_FEE_CENTS = 4_90;

/** R6 : seuil (inclus, montant après remise) à partir duquel le port est offert. */
export const FREE_SHIPPING_THRESHOLD_CENTS = 100_00;

/** R9 : délai d'annulation d'une commande après paiement (inclus). */
export const CANCELLATION_WINDOW_MS = 24 * 60 * 60 * 1000;
