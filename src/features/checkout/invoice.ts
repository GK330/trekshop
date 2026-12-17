import { formatEuros } from '../../shared/domain/money';
import type { Order } from '../../shared/domain/order';
import type { Email } from '../../shared/ports';

/** R8 : construit l'email de facture envoyé après un paiement accepté. */
export function buildInvoiceEmail(order: Order): Email {
  const lines = order.lines.map(
    (l) => `- ${l.productName} x${l.quantity} : ${formatEuros(l.unitPriceCents * l.quantity)}`,
  );
  const { subtotalCents, discountCents, shippingCents, totalCents } = order.totals;

  return {
    to: order.email,
    subject: `TrekShop - Facture de la commande ${order.id}`,
    body: [
      `Merci pour votre commande ${order.id}.`,
      '',
      ...lines,
      '',
      `Sous-total : ${formatEuros(subtotalCents)}`,
      `Remise : ${formatEuros(-discountCents)}`,
      `Frais de port : ${formatEuros(shippingCents)}`,
      `Total payé : ${formatEuros(totalCents)}`,
      '',
      'Vous pouvez annuler cette commande dans les 24 heures suivant le paiement.',
    ].join('\n'),
  };
}
