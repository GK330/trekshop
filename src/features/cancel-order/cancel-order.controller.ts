import { Router } from 'express';
import type { CancelOrderUseCase } from './cancel-order.use-case';

/** POST /orders/:orderId/cancel */
export function cancelOrderRouter(useCase: CancelOrderUseCase): Router {
  const router = Router();

  router.post('/orders/:orderId/cancel', async (req, res) => {
    const order = await useCase.execute({ orderId: req.params.orderId });
    res.json({ order });
  });

  return router;
}
