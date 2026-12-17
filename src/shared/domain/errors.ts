/**
 * Erreurs métier. Le use case lève ces erreurs ; la couche HTTP les traduit
 * en codes de statut (voir src/shared/http/error-handler.ts).
 */

export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'PRODUCT_NOT_FOUND'
  | 'CART_NOT_FOUND'
  | 'ORDER_NOT_FOUND'
  | 'OUT_OF_STOCK'
  | 'INSUFFICIENT_STOCK'
  | 'CART_MAX_ITEMS_EXCEEDED'
  | 'CART_MAX_AMOUNT_EXCEEDED'
  | 'CART_ALREADY_ORDERED'
  | 'INVALID_DISCOUNT_CODE'
  | 'DISCOUNT_CODE_ALREADY_APPLIED'
  | 'DISCOUNT_MIN_AMOUNT_NOT_REACHED'
  | 'INVALID_EMAIL'
  | 'EMPTY_CART'
  | 'PAYMENT_REFUSED'
  | 'ORDER_ALREADY_CANCELLED'
  | 'CANCELLATION_WINDOW_EXPIRED'
  | 'REFUND_FAILED';

export type ErrorKind = 'validation' | 'not_found' | 'business_rule' | 'payment_refused';

export abstract class AppError extends Error {
  abstract readonly kind: ErrorKind;

  constructor(
    readonly code: ErrorCode,
    message: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

/** Requête mal formée (type, champ manquant…). */
export class ValidationError extends AppError {
  readonly kind = 'validation';

  constructor(message: string) {
    super('VALIDATION_ERROR', message);
  }
}

/** Ressource inexistante. */
export class NotFoundError extends AppError {
  readonly kind = 'not_found';
}

/** Une règle métier (R1 à R9) interdit l'opération. */
export class BusinessRuleError extends AppError {
  readonly kind = 'business_rule';
}

/** R7 : le prestataire de paiement a refusé le paiement. */
export class PaymentRefusedError extends AppError {
  readonly kind = 'payment_refused';

  constructor(readonly reason: string) {
    super('PAYMENT_REFUSED', `Paiement refusé : ${reason}`);
  }
}
