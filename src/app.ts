import express, { type Express } from 'express';
import { addToCartRouter } from './features/add-to-cart/add-to-cart.controller';
import { AddToCartUseCase } from './features/add-to-cart/add-to-cart.use-case';
import { applyDiscountCodeRouter } from './features/apply-discount-code/apply-discount-code.controller';
import { ApplyDiscountCodeUseCase } from './features/apply-discount-code/apply-discount-code.use-case';
import { cancelOrderRouter } from './features/cancel-order/cancel-order.controller';
import { CancelOrderUseCase } from './features/cancel-order/cancel-order.use-case';
import { checkoutRouter } from './features/checkout/checkout.controller';
import { CheckoutUseCase } from './features/checkout/checkout.use-case';
import { createCartRouter } from './features/create-cart/create-cart.controller';
import { CreateCartUseCase } from './features/create-cart/create-cart.use-case';
import { listCatalogRouter } from './features/list-catalog/list-catalog.controller';
import { ListCatalogUseCase } from './features/list-catalog/list-catalog.use-case';
import { viewCartRouter } from './features/view-cart/view-cart.controller';
import { ViewCartUseCase } from './features/view-cart/view-cart.use-case';
import { errorHandler } from './shared/http/error-handler';
import type {
  CartRepository,
  Clock,
  IdGenerator,
  Mailer,
  OrderRepository,
  PaymentGateway,
  ProductRepository,
} from './shared/ports';

/** Toutes les implémentations concrètes dont l'application a besoin. */
export interface AppDependencies {
  readonly products: ProductRepository;
  readonly carts: CartRepository;
  readonly orders: OrderRepository;
  readonly payment: PaymentGateway;
  readonly mailer: Mailer;
  readonly clock: Clock;
  readonly ids: IdGenerator;
}

/**
 * Composition root : instancie chaque use case avec ses dépendances
 * et branche le contrôleur de chaque slice. Aucune logique métier ici.
 */
export function createApp(deps: AppDependencies): Express {
  const { products, carts, orders, payment, mailer, clock, ids } = deps;
  const app = express();
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use(listCatalogRouter(new ListCatalogUseCase(products)));
  app.use(createCartRouter(new CreateCartUseCase(carts, ids)));
  app.use(viewCartRouter(new ViewCartUseCase(carts)));
  app.use(addToCartRouter(new AddToCartUseCase(carts, products)));
  app.use(applyDiscountCodeRouter(new ApplyDiscountCodeUseCase(carts)));
  app.use(
    checkoutRouter(new CheckoutUseCase(carts, products, orders, payment, mailer, clock, ids)),
  );
  app.use(cancelOrderRouter(new CancelOrderUseCase(orders, products, payment, clock)));

  app.use(errorHandler);
  return app;
}
