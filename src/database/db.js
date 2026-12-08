import * as SQLite from 'expo-sqlite';
import * as Crypto from 'expo-crypto';

// Senhas nunca são salvas em texto puro: hash SHA-256
export const hashPassword = (pwd) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, pwd);
const PUBLIC_FIELDS = 'id, name, email, role, photo';

let db;

// Abre o banco e cria as tabelas + dados iniciais (seed)
export async function initDB() {
  db = await SQLite.openDatabaseAsync('saborexpress_v2.db');
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'cliente', photo TEXT);
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, description TEXT, price REAL NOT NULL,
      promo_price REAL, category TEXT NOT NULL, emoji TEXT, image TEXT, active INTEGER DEFAULT 1);
    CREATE TABLE IF NOT EXISTS coupons (
      id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT UNIQUE NOT NULL, percent REAL NOT NULL, active INTEGER DEFAULT 1);
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, items TEXT, subtotal REAL, fee REAL,
      discount REAL, total REAL, address TEXT, lat REAL, lng REAL, payment TEXT,
      status TEXT DEFAULT 'PENDENTE', courier_id INTEGER, photo TEXT,
      rating_order INTEGER, rating_courier INTEGER, comment TEXT,
      created_at TEXT DEFAULT (datetime('now','localtime')));
  `);

  const { c } = await db.getFirstAsync('SELECT COUNT(*) as c FROM users');
  if (c === 0) await seed();
}

async function seed() {
  const users = [
    ['Cliente Teste', 'cliente@app.com', '123456', 'cliente'],
    ['Cozinha', 'cozinha@app.com', '123456', 'cozinha'],
    ['Entregador João', 'entregador@app.com', '123456', 'entregador'],
    ['Administrador', 'admin@app.com', '123456', 'admin'],
  ];
  const hash = await hashPassword('123456');
  for (const [n, e, , r] of users) await db.runAsync('INSERT INTO users (name,email,password,role) VALUES (?,?,?,?)', [n, e, hash, r]);

  const products = [
    ['X-Burguer Artesanal', 'Pão brioche, blend 180g, cheddar e bacon', 32.9, 27.9, 'Lanches', '🍔'],
    ['Smash Duplo', 'Dois smash 90g, queijo prato e molho da casa', 29.9, null, 'Lanches', '🍔'],
    ['Pizza Calabresa', 'Média, 6 fatias, calabresa e cebola', 49.9, null, 'Pizzas', '🍕'],
    ['Pizza Marguerita', 'Média, molho de tomate, mussarela e manjericão', 46.9, 39.9, 'Pizzas', '🍕'],
    ['Batata Frita', 'Porção 400g com cheddar e bacon', 24.9, null, 'Porções', '🍟'],
    ['Frango Crocante', '10 tiras de frango empanado', 27.9, null, 'Porções', '🍗'],
    ['Refrigerante Lata', '350ml - Coca, Guaraná ou Fanta', 6.5, null, 'Bebidas', '🥤'],
    ['Suco Natural', '500ml - laranja, limão ou maracujá', 9.9, null, 'Bebidas', '🧃'],
    ['Brownie', 'Brownie de chocolate com sorvete', 16.9, null, 'Sobremesas', '🍫'],
  ];
  for (const p of products)
    await db.runAsync('INSERT INTO products (name,description,price,promo_price,category,emoji) VALUES (?,?,?,?,?,?)', p);

  await db.runAsync("INSERT INTO coupons (code,percent) VALUES ('BEMVINDO10',10),('UTFPR20',20)");
}

export const getDB = () => db;

// ---------- Usuários ----------
export async function findUser(email, password) {
  return db.getFirstAsync(`SELECT ${PUBLIC_FIELDS} FROM users WHERE email=? AND password=?`,
    [email.trim().toLowerCase(), await hashPassword(password)]);
}

export async function createUser(name, email, password) {
  const r = await db.runAsync("INSERT INTO users (name,email,password,role) VALUES (?,?,?,'cliente')",
    [name.trim(), email.trim().toLowerCase(), await hashPassword(password)]);
  return db.getFirstAsync(`SELECT ${PUBLIC_FIELDS} FROM users WHERE id=?`, [r.lastInsertRowId]);
}

export const updateUserPhoto = (id, photo) => db.runAsync('UPDATE users SET photo=? WHERE id=?', [photo, id]);

// ---------- Produtos ----------
export const getProducts = (onlyActive = true) =>
  db.getAllAsync(`SELECT * FROM products ${onlyActive ? 'WHERE active=1' : ''} ORDER BY category, name`);

export async function saveProduct(p) {
  const v = [p.name, p.description, p.price, p.promo_price || null, p.category, p.emoji || '🍽️', p.image || null];
  if (p.id) return db.runAsync('UPDATE products SET name=?,description=?,price=?,promo_price=?,category=?,emoji=?,image=? WHERE id=?', [...v, p.id]);
  return db.runAsync('INSERT INTO products (name,description,price,promo_price,category,emoji,image) VALUES (?,?,?,?,?,?,?)', v);
}

export const toggleProduct = (id, active) => db.runAsync('UPDATE products SET active=? WHERE id=?', [active ? 1 : 0, id]);

// ---------- Cupons ----------
export const getCoupons = () => db.getAllAsync('SELECT * FROM coupons ORDER BY id DESC');
export const findCoupon = (code) => db.getFirstAsync('SELECT * FROM coupons WHERE code=? AND active=1', [code.trim().toUpperCase()]);
export const addCoupon = (code, percent) => db.runAsync('INSERT INTO coupons (code,percent) VALUES (?,?)', [code.trim().toUpperCase(), percent]);
export const toggleCoupon = (id, active) => db.runAsync('UPDATE coupons SET active=? WHERE id=?', [active ? 1 : 0, id]);

// ---------- Pedidos ----------
export async function createOrder(o) {
  const r = await db.runAsync(
    'INSERT INTO orders (user_id,items,subtotal,fee,discount,total,address,lat,lng,payment) VALUES (?,?,?,?,?,?,?,?,?,?)',
    [o.user_id, JSON.stringify(o.items), o.subtotal, o.fee, o.discount, o.total, o.address, o.lat, o.lng, o.payment]);
  return r.lastInsertRowId;
}

const parse = (rows) => rows.map((r) => ({ ...r, items: JSON.parse(r.items || '[]') }));

export const getOrdersByUser = async (uid) => parse(await db.getAllAsync('SELECT * FROM orders WHERE user_id=? ORDER BY id DESC', [uid]));
export const getOrdersByStatus = async (statuses) =>
  parse(await db.getAllAsync(`SELECT o.*, u.name as client FROM orders o LEFT JOIN users u ON u.id=o.user_id
    WHERE status IN (${statuses.map(() => '?').join(',')}) ORDER BY o.id`, statuses));
export const getAllOrders = async () =>
  parse(await db.getAllAsync('SELECT o.*, u.name as client FROM orders o LEFT JOIN users u ON u.id=o.user_id ORDER BY o.id DESC'));
export const getOrder = async (id) => parse([await db.getFirstAsync(
  `SELECT o.*, c.name as courier FROM orders o LEFT JOIN users c ON c.id=o.courier_id WHERE o.id=?`, [id])])[0];

export const updateStatus = (id, status, extra = {}) =>
  db.runAsync('UPDATE orders SET status=?, courier_id=COALESCE(?,courier_id), photo=COALESCE(?,photo) WHERE id=?',
    [status, extra.courier_id ?? null, extra.photo ?? null, id]);

export const rateOrder = (id, ro, rc, comment) =>
  db.runAsync('UPDATE orders SET rating_order=?, rating_courier=?, comment=? WHERE id=?', [ro, rc, comment, id]);
