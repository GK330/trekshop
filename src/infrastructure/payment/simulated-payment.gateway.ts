import { randomUUID } from 'node:crypto';
import type { ChargeRequest, ChargeResult, PaymentGateway, RefundResult } from '../../shared/ports';

/** Jetons de test reconnus par la passerelle simulée (voir docs/guide/api.md). */
export const ACCEPTED_TOKEN = 'tok_accepted';
export const REFUSED_TOKEN = 'tok_refused';

/**
 * Passerelle de paiement simulée, utilisée tant qu'aucun prestataire réel n'est branché.
 * Pour brancher un vrai prestataire : écrire une autre classe qui implémente PaymentGateway
 * et l'injecter dans src/server.ts. Aucun use case n'est à modifier.
 */
export class SimulatedPaymentGateway implements PaymentGateway {
  async charge(request: ChargeRequest): Promise<ChargeResult> {
    if (request.paymentToken === ACCEPTED_TOKEN) {
      return { status: 'ACCEPTED', transactionId: `sim_${randomUUID()}` };
    }
    if (request.paymentToken === REFUSED_TOKEN) {
      return { status: 'REFUSED', reason: 'carte refusée par la banque' };
    }
    return { status: 'REFUSED', reason: 'jeton de paiement inconnu' };
  }

  async refund(): Promise<RefundResult> {
    return { status: 'REFUNDED' };
  }
}
