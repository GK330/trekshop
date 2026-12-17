import { isInStock, type Product } from '../../shared/domain/product';
import type { ProductRepository } from '../../shared/ports';

export type CatalogSort = 'price_asc' | 'price_desc';

export interface ListCatalogQuery {
  readonly category?: string;
  readonly sort?: CatalogSort;
}

export interface CatalogItem extends Product {
  /** R2 : un produit hors stock est affiché mais marqué indisponible. */
  readonly available: boolean;
}

/**
 * R1 : catalogue triable par prix et filtrable par catégorie.
 * R2 : les produits hors stock restent affichés (available = false).
 */
export class ListCatalogUseCase {
  constructor(private readonly products: ProductRepository) {}

  async execute(query: ListCatalogQuery = {}): Promise<CatalogItem[]> {
    const all = await this.products.findAll();

    const category = query.category?.trim().toLowerCase();
    const filtered = category ? all.filter((p) => p.category.toLowerCase() === category) : all;

    const sorted = query.sort ? [...filtered].sort(byPrice(query.sort)) : filtered;

    return sorted.map((product) => ({ ...product, available: isInStock(product) }));
  }
}

function byPrice(sort: CatalogSort): (a: Product, b: Product) => number {
  return sort === 'price_asc'
    ? (a, b) => a.priceCents - b.priceCents
    : (a, b) => b.priceCents - a.priceCents;
}
