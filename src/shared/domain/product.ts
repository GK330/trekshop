import type { Cents } from './money';

export interface Product {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly priceCents: Cents;
  /** Quantité disponible. 0 = hors stock (R2). */
  readonly stock: number;
}

export function isInStock(product: Product): boolean {
  return product.stock > 0;
}
