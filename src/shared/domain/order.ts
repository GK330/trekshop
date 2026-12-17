import type { CartLine, CartTotals } from './cart';

export type OrderStatus = 'PAID' | 'CANCELLED';

export interface Order {
  readonly id: string;
  readonly cartId: string;
  readonly email: string;
  readonly lines: readonly CartLine[];
  readonly totals: CartTotals;
  readonly status: OrderStatus;
  readonly transactionId: string;
  readonly paidAt: Date;
  readonly cancelledAt: Date | null;
  /** R8 : false si l'envoi de la facture a échoué (la commande reste payée). */
  readonly invoiceSent: boolean;
}
