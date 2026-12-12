import { FastifyInstance } from 'fastify';
import { pool } from '../db.js';

export async function promoRoutes(app: FastifyInstance) {
  app.post('/promo/check', async (req, reply) => {
    const { code, subtotal } = req.body as { code: string; subtotal: number };
    const { rows } = await pool.query(
      `SELECT * FROM promos WHERE code=$1 AND is_active=TRUE`,
      [code.toUpperCase()]
    );
    const promo = rows[0];
    if (!promo) return reply.code(400).send({ error: 'Промокод не найден' });
    if (promo.expires_at && new Date(promo.expires_at) < new Date())
      return reply.code(400).send({ error: 'Промокод истёк' });
    if (promo.max_uses && promo.used_count >= promo.max_uses)
      return reply.code(400).send({ error: 'Лимит промокода исчерпан' });
    if (subtotal < promo.min_sum)
      return reply.code(400).send({ error: `Минимальная сумма ${promo.min_sum} ₽` });

    const discount = promo.type === 'percent'
      ? Math.round(subtotal * promo.value / 100)
      : Math.min(promo.value, subtotal);

    return { discount, type: promo.type, value: promo.value };
  });
}
