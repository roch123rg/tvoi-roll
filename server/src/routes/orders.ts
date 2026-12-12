import { FastifyInstance } from 'fastify';
import { pool } from '../db.js';
import { verifyInitData } from '../auth.js';
import { notifyAdmins } from '../bot.js';

export async function orderRoutes(app: FastifyInstance) {
  app.post('/order', async (req, reply) => {
    const initData = req.headers['x-init-data'] as string;
    const user = verifyInitData(initData || '');
    if (!user) return reply.code(401).send({ error: 'Не авторизован' });

    const { point_id, delivery_type, address, phone, name, items, promo_code } = req.body as any;

    const subtotal = items.reduce((s: number, i: any) => s + i.price * i.qty, 0);
    let discount = 0;
    if (promo_code) {
      const { rows } = await pool.query('SELECT * FROM promos WHERE code=$1 AND is_active=TRUE', [promo_code.toUpperCase()]);
      const promo = rows[0];
      if (promo) {
        discount = promo.type === 'percent'
          ? Math.round(subtotal * promo.value / 100)
          : Math.min(promo.value, subtotal);
        await pool.query('UPDATE promos SET used_count=used_count+1 WHERE id=$1', [promo.id]);
      }
    }
    const afterDiscount = subtotal - discount;
    const delivery_fee = delivery_type === 'delivery' && afterDiscount < 4000 ? 600 : 0;
    const total = afterDiscount + delivery_fee;

    const { rows } = await pool.query(
      `INSERT INTO orders (user_id, username, point_id, delivery_type, address, phone, name, items, subtotal, discount, delivery_fee, total, promo_code, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'awaiting_payment') RETURNING *`,
      [user.id, user.username, point_id, delivery_type, address, phone, name, JSON.stringify(items), subtotal, discount, delivery_fee, total, promo_code]
    );
    const order = rows[0];
    const text = `🔔 Новый заказ #${order.id}\nТочка: ${point_id}\nТип: ${delivery_type === 'pickup' ? 'Самовывоз' : 'Доставка'}\nСумма: ${total} ₽\nОжидает подтверждения оплаты`;
    await notifyAdmins(text, order.id);
    return order;
  });

  app.get('/my-orders', async (req, reply) => {
    const user = verifyInitData(req.headers['x-init-data'] as string || '');
    if (!user) return reply.code(401).send({ error: 'Не авторизован' });
    const { rows } = await pool.query('SELECT * FROM orders WHERE user_id=$1 ORDER BY id DESC', [user.id]);
    return rows;
  });
}
