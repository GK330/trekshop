/**
 * Ports (interfaces) dont dépendent les use cases.
 * Les implémentations concrètes vivent dans src/infrastructure (production)
 * et dans test/fakes (tests). Voir ADR 0002.
 */
import type { Cart } from '../domain/cart';
import type { Cents } from '../domain/money';
import type { Order } from '../domain/order';
import type { Product } from '../domain/product';

export interface ProductRepository {
  findAll(): Promise<Product[]>;
  findById(id: string): Promise<Product | null>;
  save(product: Product): Promise<void>;
}

export interface CartRepository {
  findById(id: string): Promise<Cart | null>;
  save(cart: Cart): Promise<void>;
}

export interface OrderRepository {
  findById(id: string): Promise<Order | null>;
  save(order: Order): Promise<void>;
}

export interface ChargeRequest {
  readonly amountCents: Cents;
  readonly paymentToken: string;
  /** Référence métier transmise au prestataire (id du panier). */
  readonly reference: string;
}

export type ChargeResult =
  | { readonly status: 'ACCEPTED'; readonly transactionId: string }
  | { readonly status: 'REFUSED'; readonly reason: string };

export type RefundResult =
  { readonly status: 'REFUNDED' } | { readonly status: 'FAILED'; readonly reason: string };

export interface PaymentGateway {
  charge(request: ChargeRequest): Promise<ChargeResult>;
  refund(transactionId: string, amountCents: Cents): Promise<RefundResult>;
}

export interface Email {
  readonly to: string;
  readonly subject: string;
  readonly body: string;
}

export interface Mailer {
  send(email: Email): Promise<void>;
}

export interface Clock {
  now(): Date;
}

export interface IdGenerator {
  generate(): string;
}
