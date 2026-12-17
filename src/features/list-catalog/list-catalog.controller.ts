import { Router } from 'express';
import { ValidationError } from '../../shared/domain/errors';
import { optionalQueryString } from '../../shared/http/validation';
import type { CatalogSort, ListCatalogUseCase } from './list-catalog.use-case';

const SORTS: readonly CatalogSort[] = ['price_asc', 'price_desc'];

/** GET /products?category=<catégorie>&sort=price_asc|price_desc */
export function listCatalogRouter(useCase: ListCatalogUseCase): Router {
  const router = Router();

  router.get('/products', async (req, res) => {
    const category = optionalQueryString(req.query.category, 'category');
    const sort = optionalQueryString(req.query.sort, 'sort');
    if (sort !== undefined && !isCatalogSort(sort)) {
      throw new ValidationError(`Le paramètre "sort" doit valoir ${SORTS.join(' ou ')}`);
    }

    const products = await useCase.execute({ category, sort });
    res.json({ products });
  });

  return router;
}

function isCatalogSort(value: string): value is CatalogSort {
  return (SORTS as readonly string[]).includes(value);
}
