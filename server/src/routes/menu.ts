import { FastifyInstance } from 'fastify';
import { pool } from '../db.js';

export async function menuRoutes(app: FastifyInstance) {
  app.get('/points', async () => {
    const { rows } = await pool.query('SELECT * FROM points WHERE is_active=TRUE ORDER BY id');
    return rows;
  });

  app.get('/menu', async (req) => {
    const { point_id } = req.query as { point_id?: string };
    let sql = `SELECT p.*, c.name AS category FROM products p
      LEFT JOIN categories c ON c.id=p.category_id
      WHERE p.is_active=TRUE`;
    const params: any[] = [];
    if (point_id) {
      sql += ` AND p.id IN (SELECT product_id FROM product_points WHERE point_id=$1)`;
      params.push(point_id);
    }
    sql += ' ORDER BY c.sort_order, p.id';
    const { rows } = await pool.query(sql, params);
    return rows;
  });
}
