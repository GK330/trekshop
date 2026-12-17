import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { createApp } from './app';
import { ConsoleMailer } from './infrastructure/mail/console.mailer';
import { SimulatedPaymentGateway } from './infrastructure/payment/simulated-payment.gateway';
import { seedCatalogIfEmpty } from './infrastructure/seed-catalog';
import { openDatabase } from './infrastructure/sqlite/database';
import { SqliteCartRepository } from './infrastructure/sqlite/sqlite-cart.repository';
import { SqliteOrderRepository } from './infrastructure/sqlite/sqlite-order.repository';
import { SqliteProductRepository } from './infrastructure/sqlite/sqlite-product.repository';
import { SystemClock, UuidGenerator } from './infrastructure/system/system';

const PORT = Number(process.env.PORT ?? 3000);
const DB_PATH = process.env.DB_PATH ?? 'data/trekshop.db';

if (DB_PATH !== ':memory:') {
  mkdirSync(dirname(DB_PATH), { recursive: true });
}
const db = openDatabase(DB_PATH);
const products = new SqliteProductRepository(db);
await seedCatalogIfEmpty(products);

const app = createApp({
  products,
  carts: new SqliteCartRepository(db),
  orders: new SqliteOrderRepository(db),
  payment: new SimulatedPaymentGateway(),
  mailer: new ConsoleMailer(),
  clock: new SystemClock(),
  ids: new UuidGenerator(),
});

app.listen(PORT, () => {
  console.info(`TrekShop API démarrée sur http://localhost:${PORT} (base : ${DB_PATH})`);
});
