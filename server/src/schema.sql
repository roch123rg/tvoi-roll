CREATE TABLE IF NOT EXISTS points (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  work_hours TEXT,
  is_active BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  sort_order INT DEFAULT 0
);

CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  category_id INT REFERENCES categories(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC(10,2) NOT NULL,
  photo_url TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS product_points (
  product_id INT REFERENCES products(id) ON DELETE CASCADE,
  point_id INT REFERENCES points(id) ON DELETE CASCADE,
  PRIMARY KEY (product_id, point_id)
);

CREATE TABLE IF NOT EXISTS promos (
  id SERIAL PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL CHECK (type IN ('percent','fixed')),
  value NUMERIC(10,2) NOT NULL,
  min_sum NUMERIC(10,2) DEFAULT 0,
  max_uses INT,
  used_count INT DEFAULT 0,
  expires_at TIMESTAMP,
  is_active BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS admins (
  telegram_id BIGINT PRIMARY KEY,
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('super_admin','admin')),
  added_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL,
  username TEXT,
  point_id INT REFERENCES points(id),
  delivery_type TEXT NOT NULL CHECK (delivery_type IN ('pickup','delivery')),
  address TEXT,
  phone TEXT NOT NULL,
  name TEXT,
  items JSONB NOT NULL,
  subtotal NUMERIC(10,2) NOT NULL,
  discount NUMERIC(10,2) DEFAULT 0,
  delivery_fee NUMERIC(10,2) DEFAULT 0,
  total NUMERIC(10,2) NOT NULL,
  promo_code TEXT,
  status TEXT NOT NULL DEFAULT 'awaiting_payment',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

INSERT INTO points (name, address, work_hours) VALUES
('Любимово', 'Краснодар, мкр. Любимово, д. 16', '11:00–23:00'),
('Позднякова', 'Краснодар, ул. Летчика Позднякова, 2, стр. А', '11:00–23:00')
ON CONFLICT DO NOTHING;

INSERT INTO admins (telegram_id, role) VALUES (7377016932, 'super_admin')
ON CONFLICT DO NOTHING;
