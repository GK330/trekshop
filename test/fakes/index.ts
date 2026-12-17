/**
 * Fakes : implémentations en mémoire des ports, pour les tests unitaires des use cases
 * (et pour isoler paiement / mail / horloge dans les tests e2e).
 * Ils respectent les mêmes interfaces que les implémentations de production.
 */
import type { Cart, CartLine } from '../../src/shared/domain/cart';
import type { Order } from '../../src/shared/domain/order';
import type { Product } from '../../src/shared/domain/product';
import type {
  CartRepository,
  ChargeRequest,
  ChargeResult,
  Clock,
  Email,
  IdGenerator,
  Mailer,
  OrderRepository,
  PaymentGateway,
  ProductRepository,
  RefundResult,
} from '../../src/shared/ports';

export class InMemoryProductRepository implements ProductRepository {
  private readonly items = new Map<string, Product>();

  constructor(initial: readonly Product[] = []) {
    initial.forEach((p) => this.items.set(p.id, p));
  }

  async findAll(): Promise<Product[]> {
    return [...this.items.values()];
  }

  async findById(id: string): Promise<Product | null> {
    return this.items.get(id) ?? null;
  }

  async save(product: Product): Promise<void> {
    this.items.set(product.id, product);
  }

  /** Accès synchrone pratique pour les assertions (Then). */
  stockOf(id: string): number | undefined {
    return this.items.get(id)?.stock;
  }
}

export class InMemoryCartRepository implements CartRepository {
  private readonly items = new Map<string, Cart>();

  constructor(initial: readonly Cart[] = []) {
    initial.forEach((c) => this.items.set(c.id, c));
  }

  async findById(id: string): Promise<Cart | null> {
    return this.items.get(id) ?? null;
  }

  async save(cart: Cart): Promise<void> {
    this.items.set(cart.id, cart);
  }

  get(id: string): Cart | undefined {
    return this.items.get(id);
  }
}

export class InMemoryOrderRepository implements OrderRepository {
  private readonly items = new Map<string, Order>();

  constructor(initial: readonly Order[] = []) {
    initial.forEach((o) => this.items.set(o.id, o));
  }

  async findById(id: string): Promise<Order | null> {
    return this.items.get(id) ?? null;
  }

  async save(order: Order): Promise<void> {
    this.items.set(order.id, order);
  }

  all(): Order[] {
    return [...this.items.values()];
  }
}

/** Passerelle de paiement pilotable : on choisit si elle accepte ou refuse. */
export class FakePaymentGateway implements PaymentGateway {
  readonly charges: ChargeRequest[] = [];
  readonly refunds: { transactionId: string; amountCents: number }[] = [];
  private nextCharge: ChargeResult = { status: 'ACCEPTED', transactionId: 'tx-1' };
  private nextRefund: RefundResult = { status: 'REFUNDED' };

  willAccept(transactionId = 'tx-1'): this {
    this.nextCharge = { status: 'ACCEPTED', transactionId };
    return this;
  }

  willRefuse(reason = 'carte refusée'): this {
    this.nextCharge = { status: 'REFUSED', reason };
    return this;
  }

  willFailRefund(reason = 'prestataire indisponible'): this {
    this.nextRefund = { status: 'FAILED', reason };
    return this;
  }

  async charge(request: ChargeRequest): Promise<ChargeResult> {
    this.charges.push(request);
    return this.nextCharge;
  }

  async refund(transactionId: string, amountCents: number): Promise<RefundResult> {
    this.refunds.push({ transactionId, amountCents });
    return this.nextRefund;
  }
}

export class FakeMailer implements Mailer {
  readonly sent: Email[] = [];
  private failing = false;

  willFail(): this {
    this.failing = true;
    return this;
  }

  async send(email: Email): Promise<void> {
    if (this.failing) throw new Error('SMTP indisponible');
    this.sent.push(email);
  }
}

export class FakeClock implements Clock {
  constructor(private current: Date = new Date('2026-06-01T10:00:00.000Z')) {}

  now(): Date {
    return new Date(this.current);
  }

  advanceBy(ms: number): void {
    this.current = new Date(this.current.getTime() + ms);
  }
}

export class SequentialIdGenerator implements IdGenerator {
  private counter = 0;

  constructor(private readonly prefix = 'id') {}

  generate(): string {
    this.counter += 1;
    return `${this.prefix}-${this.counter}`;
  }
}

// ---------- Builders de données de test ----------

export function aProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 'p-1',
    name: 'Sac à dos 30 L',
    category: 'sacs',
    priceCents: 60_00,
    stock: 10,
    ...overrides,
  };
}

export function aCartLine(overrides: Partial<CartLine> = {}): CartLine {
  return {
    productId: 'p-1',
    productName: 'Sac à dos 30 L',
    unitPriceCents: 60_00,
    quantity: 1,
    ...overrides,
  };
}

export function aCart(overrides: Partial<Cart> = {}): Cart {
  return { id: 'cart-1', status: 'OPEN', lines: [], discountCode: null, ...overrides };
}

export const HOUR_MS = 60 * 60 * 1000;
