import { Router } from 'express';
import { asObject, requireString } from '../../shared/http/validation';
import type { CheckoutUseCase } from './checkout.use-case';

/** POST /carts/:cartId/checkout  { "email": string, "paymentToken": string } */
export function checkoutRouter(useCase: CheckoutUseCase): Router {
  const router = Router();

  router.post('/carts/:cartId/checkout', async (req, res) => {
    const body = asObject(req.body);
    const order = await useCase.execute({
      cartId: req.params.cartId,
      email: requireString(body, 'email'),
      paymentToken: requireString(body, 'paymentToken'),
    });
    res.status(201).json({ order });
  });

  return router;
}
