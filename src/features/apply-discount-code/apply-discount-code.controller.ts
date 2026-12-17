import { Router } from 'express';
import { asObject, requireString } from '../../shared/http/validation';
import type { ApplyDiscountCodeUseCase } from './apply-discount-code.use-case';

/** POST /carts/:cartId/discount-code  { "code": string } */
export function applyDiscountCodeRouter(useCase: ApplyDiscountCodeUseCase): Router {
  const router = Router();

  router.post('/carts/:cartId/discount-code', async (req, res) => {
    const body = asObject(req.body);
    const cart = await useCase.execute({
      cartId: req.params.cartId,
      code: requireString(body, 'code'),
    });
    res.json({ cart });
  });

  return router;
}
