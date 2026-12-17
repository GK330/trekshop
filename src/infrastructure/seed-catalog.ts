import type { Product } from '../shared/domain/product';
import type { ProductRepository } from '../shared/ports';

/** Catalogue de démonstration, inséré au démarrage si la table est vide. */
export const DEMO_CATALOG: readonly Product[] = [
  {
    id: 'boots-alpine',
    name: 'Chaussures Alpine GTX',
    category: 'chaussures',
    priceCents: 149_90,
    stock: 8,
  },
  {
    id: 'boots-trail',
    name: 'Chaussures Trail Light',
    category: 'chaussures',
    priceCents: 89_00,
    stock: 0,
  },
  { id: 'bag-30l', name: 'Sac à dos 30 L', category: 'sacs', priceCents: 64_90, stock: 12 },
  { id: 'bag-50l', name: 'Sac à dos 50 L', category: 'sacs', priceCents: 119_00, stock: 4 },
  {
    id: 'poles-carbon',
    name: 'Bâtons carbone (paire)',
    category: 'accessoires',
    priceCents: 39_90,
    stock: 20,
  },
  {
    id: 'headlamp',
    name: 'Lampe frontale 400 lm',
    category: 'accessoires',
    priceCents: 24_50,
    stock: 30,
  },
  {
    id: 'tent-2p',
    name: 'Tente 2 places ultralight',
    category: 'bivouac',
    priceCents: 299_00,
    stock: 3,
  },
];

export async function seedCatalogIfEmpty(products: ProductRepository): Promise<void> {
  if ((await products.findAll()).length > 0) return;
  for (const product of DEMO_CATALOG) {
    await products.save(product);
  }
}
