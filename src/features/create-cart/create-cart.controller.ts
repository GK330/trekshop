import { Router } from 'express';
import type { CreateCartUseCase } from './create-cart.use-case';

/** POST /carts */
export function createCartRouter(useCase: CreateCartUseCase): Router {
  const router = Router();

  router.post('/carts', async (_req, res) => {
    const cart = await useCase.execute();
    res.status(201).json({ cart });
  });

  return router;
}
