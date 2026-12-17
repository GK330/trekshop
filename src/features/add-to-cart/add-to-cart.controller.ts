import { Router } from 'express';
import { asObject, requirePositiveInteger, requireString } from '../../shared/http/validation';
import type { AddToCartUseCase } from './add-to-cart.use-case';

/** POST /carts/:cartId/items  { "productId": string, "quantity": entier >= 1 } */
export function addToCartRouter(useCase: AddToCartUseCase): Router {
  const router = Router();

  router.post('/carts/:cartId/items', async (req, res) => {
    const body = asObject(req.body);
    const cart = await useCase.execute({
      cartId: req.params.cartId,
      productId: requireString(body, 'productId'),
      quantity: requirePositiveInteger(body, 'quantity'),
    });
    res.json({ cart });
  });

  return router;
}
