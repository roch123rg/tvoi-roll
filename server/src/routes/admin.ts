import { FastifyInstance } from 'fastify';
import { pool } from '../db.js';
import { verifyInitData } from '../auth.js';
import fs from 'fs';
import path from 'path';

declare module 'fastify' {
  interface FastifyRequest {
    admin?: { telegram_id: number; role: string };
  }
}

async function requireAdmin(req: any, reply: any) {
  const user = verifyInitData(req.headers['x-init-data'] as string || '');
  if (!user) return reply.code(401).send({ error: 'Не авторизован' });
  const { rows } = await pool.query('SELECT * FROM admins WHERE telegram_id=$1', [user.id]);
  if (!rows[0]) return reply.code(403).send({ error: 'Нет доступа' });
  req.admin = rows[0];
}

export async function adminRoutes(app: FastifyInstance) {
  app.addHook('preHandler', requireAdmin);

  app.get('/admin/products', async () => {
    const { rows } = await pool.query('SELECT * FROM products ORDER BY id DESC');
    return rows;
  });

  app.post('/admin/products', async (req) => {
    const { category_id, name, description, price, photo_url } = req.body as any;
    const { rows } = await pool.query(
      'INSERT INTO products (category_id, name, description, price, photo_url) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [category_id, name, description, price, photo_url]
    );
    return rows[0];
  });

  app.put('/admin/products/:id', async (req) => {
    const { id } = req.params as any;
    const { category_id, name, description, price, photo_url, is_active } = req.body as any;
    const { rows } = await pool.query(
      'UPDATE products SET category_id=$1,name=$2,description=$3,price=$4,photo_url=$5,is_active=$6 WHERE id=$7 RETURNING *',
      [category_id, name, description, price, photo_url, is_active, id]
    );
    return rows[0];
  });

  app.delete('/admin/products/:id', async (req) => {
    await pool.query('DELETE FROM products WHERE id=$1', [(req.params as any).id]);
    return { ok: true };
  });

  app.post('/admin/upload', async (req, reply) => {
    const data = await req.file();
    if (!data) return reply.code(400).send({ error: 'Нет файла' });
    const ext = path.extname(data.filename);
    const fname = `${Date.now()}${ext}`;
    const dir = path.join(process.cwd(), 'uploads');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir);
    const buf = await data.toBuffer();
    fs.writeFileSync(path.join(dir, fname), buf);
    return { url: `/uploads/${fname}` };
  });

  app.get('/admin/promos', async () => {
    const { rows } = await pool.query('SELECT * FROM promos ORDER BY id DESC');
    return rows;
  });

  app.post('/admin/promos', async (req) => {
    const { code, type, value, min_sum, max_uses, expires_at } = req.body as any;
    const { rows } = await pool.query(
      'INSERT INTO promos (code,type,value,min_sum,max_uses,expires_at) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',
      [code.toUpperCase(), type, value, min_sum || 0, max_uses, expires_at]
    );
    return rows[0];
  });

  app.delete('/admin/promos/:id', async (req) => {
    await pool.query('DELETE FROM promos WHERE id=$1', [(req.params as any).id]);
    return { ok: true };
  });

  app.get('/admin/orders', async () => {
    const { rows } = await pool.query('SELECT * FROM orders ORDER BY id DESC');
    return rows;
  });

  app.put('/admin/orders/:id/status', async (req) => {
    const { status } = req.body as any;
    await pool.query('UPDATE orders SET status=$1, updated_at=NOW() WHERE id=$2', [status, (req.params as any).id]);
    return { ok: true };
  });

  app.get('/admin/admins', async () => {
    const { rows } = await pool.query('SELECT * FROM admins');
    return rows;
  });

  app.post('/admin/admins', async (req, reply) => {
    if (req.admin?.role !== 'super_admin') return reply.code(403).send({ error: 'Только super_admin' });
    const { telegram_id, role } = req.body as any;
    await pool.query('INSERT INTO admins (telegram_id, role) VALUES ($1,$2) ON CONFLICT (telegram_id) DO UPDATE SET role=$2', [telegram_id, role || 'admin']);
    return { ok: true };
  });

  app.delete('/admin/admins/:id', async (req, reply) => {
    if (req.admin?.role !== 'super_admin') return reply.code(403).send({ error: 'Только super_admin' });
    await pool.query('DELETE FROM admins WHERE telegram_id=$1', [(req.params as any).id]);
    return { ok: true };
  });
}
