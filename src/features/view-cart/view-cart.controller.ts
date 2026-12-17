import { Router } from 'express';
import type { ViewCartUseCase } from './view-cart.use-case';

/** GET /carts/:cartId */
export function viewCartRouter(useCase: ViewCartUseCase): Router {
  const router = Router();

  router.get('/carts/:cartId', async (req, res) => {
    const cart = await useCase.execute({ cartId: req.params.cartId });
    res.json({ cart });
  });

  return router;
}
