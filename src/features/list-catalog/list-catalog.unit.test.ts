import { describe, expect, it } from 'vitest';
import { aProduct, InMemoryProductRepository } from '../../../test/fakes';
import { ListCatalogUseCase } from './list-catalog.use-case';

function givenCatalog() {
  const products = new InMemoryProductRepository([
    aProduct({ id: 'tent', category: 'bivouac', priceCents: 299_00 }),
    aProduct({ id: 'lamp', category: 'accessoires', priceCents: 24_50 }),
    aProduct({ id: 'bag', category: 'sacs', priceCents: 64_90 }),
    aProduct({ id: 'poles', category: 'accessoires', priceCents: 39_90, stock: 0 }),
  ]);
  return new ListCatalogUseCase(products);
}

describe('ListCatalog', () => {
  describe('R1 - catalogue triable par prix et filtrable par catégorie', () => {
    it('Given un catalogue, When je trie par prix croissant, Then les produits sont du moins cher au plus cher', async () => {
      // Given
      const listCatalog = givenCatalog();
      // When
      const result = await listCatalog.execute({ sort: 'price_asc' });
      // Then
      expect(result.map((p) => p.id)).toEqual(['lamp', 'poles', 'bag', 'tent']);
    });

    it('Given un catalogue, When je trie par prix décroissant, Then les produits sont du plus cher au moins cher', async () => {
      // Given
      const listCatalog = givenCatalog();
      // When
      const result = await listCatalog.execute({ sort: 'price_desc' });
      // Then
      expect(result.map((p) => p.id)).toEqual(['tent', 'bag', 'poles', 'lamp']);
    });

    it('Given un catalogue, When je filtre sur "accessoires", Then seuls les accessoires sont retournés', async () => {
      // Given
      const listCatalog = givenCatalog();
      // When
      const result = await listCatalog.execute({ category: 'accessoires' });
      // Then
      expect(result.map((p) => p.id).sort()).toEqual(['lamp', 'poles']);
    });

    it('Given un catalogue, When je filtre et trie en même temps, Then le filtre et le tri sont combinés', async () => {
      // Given
      const listCatalog = givenCatalog();
      // When
      const result = await listCatalog.execute({ category: 'ACCESSOIRES', sort: 'price_desc' });
      // Then
      expect(result.map((p) => p.id)).toEqual(['poles', 'lamp']);
    });

    it('Given un catalogue, When je filtre sur une catégorie inconnue, Then la liste est vide', async () => {
      // Given
      const listCatalog = givenCatalog();
      // When
      const result = await listCatalog.execute({ category: 'kayak' });
      // Then
      expect(result).toEqual([]);
    });
  });

  describe('R2 - un produit hors stock est affiché', () => {
    it('Given un produit à stock 0, When je liste le catalogue, Then il est présent et marqué indisponible', async () => {
      // Given
      const listCatalog = givenCatalog();
      // When
      const result = await listCatalog.execute();
      // Then
      const poles = result.find((p) => p.id === 'poles');
      expect(poles).toMatchObject({ stock: 0, available: false });
      expect(result.filter((p) => p.available)).toHaveLength(3);
    });
  });
});
