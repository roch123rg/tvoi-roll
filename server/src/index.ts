import Fastify from 'fastify';
import cors from '@fastify/cors';
import multipart from '@fastify/multipart';
import staticPlugin from '@fastify/static';
import 'dotenv/config';
import { initDb } from './db.js';
import { startBot } from './bot.js';
import { menuRoutes } from './routes/menu.js';
import { orderRoutes } from './routes/orders.js';
import { promoRoutes } from './routes/promos.js';
import { adminRoutes } from './routes/admin.js';
import path from 'path';

const app = Fastify({ logger: true });

await app.register(cors, { origin: true });
await app.register(multipart);
await app.register(staticPlugin, { root: path.join(process.cwd(), 'uploads'), prefix: '/uploads/' });

await app.register(menuRoutes);
await app.register(orderRoutes);
await app.register(promoRoutes);
await app.register(adminRoutes);

app.get('/health', async () => ({ ok: true }));

async function start() {
  await initDb();
  await startBot();
  await app.listen({ port: Number(process.env.PORT) || 3000, host: '0.0.0.0' });
  console.log('Сервер запущен');
}

start();
