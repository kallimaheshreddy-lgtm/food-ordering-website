const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = path.resolve(__dirname, '../../data');
const DB_PATH = path.join(DATA_DIR, 'foodie_hub.sqlite');

let db = null;

function formatSqliteDateTime(date) {
  return date.toISOString().slice(0, 19).replace('T', ' ');
}

function normalizeParam(param) {
  if (param === undefined) return null;
  if (param instanceof Date) return formatSqliteDateTime(param);
  if (typeof param === 'boolean') return param ? 1 : 0;
  return param;
}

function translateSql(sql) {
  let out = sql;

  // Cart item upserts
  out = out.replace(
    /ON DUPLICATE KEY UPDATE\s+quantity\s*=\s*LEAST\(\s*quantity\s*\+\s*VALUES\(quantity\)\s*,\s*25\s*\)/i,
    'ON CONFLICT(user_id, food_item_id) DO UPDATE SET quantity = MIN(quantity + excluded.quantity, 25)'
  );
  out = out.replace(
    /ON DUPLICATE KEY UPDATE\s+quantity\s*=\s*VALUES\(quantity\)/i,
    'ON CONFLICT(user_id, food_item_id) DO UPDATE SET quantity = excluded.quantity'
  );

  // INSERT IGNORE
  out = out.replace(/INSERT\s+IGNORE\s+INTO/gi, 'INSERT OR IGNORE INTO');

  // Date/time functions
  out = out.replace(/\bNOW\(\)/gi, "datetime('now')");
  out = out.replace(/\bCURDATE\(\)/gi, "date('now')");

  return out;
}

function toPlainRow(row) {
  if (!row || typeof row !== 'object') return row;
  return { ...row };
}

function ensureSchema(database) {
  database.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      clerk_user_id TEXT DEFAULT NULL UNIQUE,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT DEFAULT NULL,
      password_hash TEXT NOT NULL,
      avatar_url TEXT DEFAULT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      last_login_at TEXT DEFAULT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      is_active INTEGER NOT NULL DEFAULT 1,
      last_login_at TEXT DEFAULT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      slug TEXT NOT NULL UNIQUE,
      description TEXT DEFAULT NULL,
      image_url TEXT NOT NULL,
      display_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS food_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL,
      price REAL NOT NULL,
      original_price REAL DEFAULT NULL,
      image_url TEXT NOT NULL,
      is_veg INTEGER NOT NULL DEFAULT 1,
      is_popular INTEGER NOT NULL DEFAULT 0,
      is_bestseller INTEGER NOT NULL DEFAULT 0,
      is_available INTEGER NOT NULL DEFAULT 1,
      rating_avg REAL NOT NULL DEFAULT 4.50,
      rating_count INTEGER NOT NULL DEFAULT 0,
      prep_time_mins INTEGER NOT NULL DEFAULT 20,
      calories INTEGER DEFAULT NULL,
      serving_size TEXT DEFAULT '1 Serving',
      spice_level TEXT NOT NULL DEFAULT 'Medium',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (category_id) REFERENCES categories(id) ON UPDATE CASCADE ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      food_item_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, food_item_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE,
      FOREIGN KEY (food_item_id) REFERENCES food_items(id) ON UPDATE CASCADE ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS addresses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      label TEXT NOT NULL DEFAULT 'Home',
      recipient_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      address_line1 TEXT NOT NULL,
      address_line2 TEXT DEFAULT NULL,
      landmark TEXT DEFAULT NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL DEFAULT 'Karnataka',
      pincode TEXT NOT NULL,
      is_default INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS coupons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      description TEXT DEFAULT NULL,
      discount_type TEXT NOT NULL DEFAULT 'percentage',
      discount_value REAL NOT NULL,
      min_order_amount REAL NOT NULL DEFAULT 0.00,
      max_discount_amount REAL DEFAULT NULL,
      usage_limit INTEGER DEFAULT NULL,
      used_count INTEGER NOT NULL DEFAULT 0,
      expires_at TEXT DEFAULT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL,
      address_id INTEGER DEFAULT NULL,
      coupon_id INTEGER DEFAULT NULL,
      coupon_code TEXT DEFAULT NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      delivery_address TEXT NOT NULL,
      city TEXT NOT NULL,
      pincode TEXT NOT NULL,
      special_instructions TEXT DEFAULT NULL,
      subtotal REAL NOT NULL,
      delivery_charge REAL NOT NULL DEFAULT 0.00,
      discount_amount REAL NOT NULL DEFAULT 0.00,
      grand_total REAL NOT NULL,
      payment_method TEXT NOT NULL DEFAULT 'COD',
      payment_status TEXT NOT NULL DEFAULT 'Pending',
      order_status TEXT NOT NULL DEFAULT 'Pending',
      cancellation_reason TEXT DEFAULT NULL,
      cancelled_at TEXT DEFAULT NULL,
      estimated_delivery_at TEXT DEFAULT NULL,
      delivered_at TEXT DEFAULT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT,
      FOREIGN KEY (address_id) REFERENCES addresses(id) ON UPDATE CASCADE ON DELETE SET NULL,
      FOREIGN KEY (coupon_id) REFERENCES coupons(id) ON UPDATE CASCADE ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      food_item_id INTEGER DEFAULT NULL,
      item_name TEXT NOT NULL,
      item_image TEXT DEFAULT NULL,
      is_veg INTEGER NOT NULL DEFAULT 1,
      unit_price REAL NOT NULL,
      quantity INTEGER NOT NULL,
      line_total REAL NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (order_id) REFERENCES orders(id) ON UPDATE CASCADE ON DELETE CASCADE,
      FOREIGN KEY (food_item_id) REFERENCES food_items(id) ON UPDATE CASCADE ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      payment_method TEXT NOT NULL,
      gateway_name TEXT NOT NULL DEFAULT 'FoodiePay Sandbox',
      transaction_ref TEXT NOT NULL UNIQUE,
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'INR',
      status TEXT NOT NULL DEFAULT 'Pending',
      upi_handle_masked TEXT DEFAULT NULL,
      payment_notes TEXT DEFAULT NULL,
      paid_at TEXT DEFAULT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (order_id) REFERENCES orders(id) ON UPDATE CASCADE ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS wishlists (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      food_item_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, food_item_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE,
      FOREIGN KEY (food_item_id) REFERENCES food_items(id) ON UPDATE CASCADE ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER DEFAULT NULL,
      food_item_id INTEGER DEFAULT NULL,
      reviewer_name TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
      comment TEXT NOT NULL,
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_approved INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL,
      FOREIGN KEY (food_item_id) REFERENCES food_items(id) ON UPDATE CASCADE ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      used_at TEXT DEFAULT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS order_otps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      email TEXT NOT NULL,
      otp_hash TEXT NOT NULL,
      verification_token_hash TEXT DEFAULT NULL UNIQUE,
      attempts INTEGER NOT NULL DEFAULT 0,
      expires_at TEXT NOT NULL,
      verified_at TEXT DEFAULT NULL,
      used_at TEXT DEFAULT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE
    );
  `);
  // Lightweight migration: add clerk_user_id if upgrading an existing local SQLite file
  const userCols = database.prepare('PRAGMA table_info(users)').all();
  if (!userCols.some((c) => c.name === 'clerk_user_id')) {
    database.exec('ALTER TABLE users ADD COLUMN clerk_user_id TEXT DEFAULT NULL');
    database.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_clerk_id ON users(clerk_user_id)');
  }
}

function seedFromSqlFile(database) {
  const catCount = database.prepare('SELECT COUNT(*) AS cnt FROM categories').get().cnt;
  if (catCount === 0) {
    const sqlFile = path.resolve(__dirname, '../../../database/foodie_hub.sql');
    const rawSql = fs.readFileSync(sqlFile, 'utf8');
    // Extract ONLY the INSERT INTO statements from foodie_hub.sql so both MySQL & SQLite stay in sync!
    const insertBlocks = rawSql.match(/INSERT INTO\s+(categories|food_items|coupons|reviews)[\s\S]*?;/gi) || [];
    for (const block of insertBlocks) {
      database.exec(block);
    }
  }

  const adminCount = database.prepare('SELECT COUNT(*) AS cnt FROM admins').get().cnt;
  if (adminCount === 0) {
    const adminName = process.env.SEED_ADMIN_NAME || 'Foodie Hub Admin';
    const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@foodiehub.in').toLowerCase();
    const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@FoodieHub2026';
    const hash = bcrypt.hashSync(adminPassword, 10);
    database
      .prepare('INSERT OR IGNORE INTO admins (full_name, email, password_hash, role, is_active) VALUES (?, ?, ?, ?, 1)')
      .run(adminName, adminEmail, hash, 'super_admin');
  }

  const userCount = database.prepare('SELECT COUNT(*) AS cnt FROM users').get().cnt;
  if (userCount === 0) {
    const customerName = process.env.SEED_CUSTOMER_NAME || 'Aarav Sharma';
    const customerEmail = (process.env.SEED_CUSTOMER_EMAIL || 'aarav@foodiehub.in').toLowerCase();
    const customerPassword = process.env.SEED_CUSTOMER_PASSWORD || 'Customer@2026';
    const hash = bcrypt.hashSync(customerPassword, 10);
    const res = database
      .prepare('INSERT INTO users (full_name, email, phone, password_hash, is_active) VALUES (?, ?, ?, ?, 1)')
      .run(customerName, customerEmail, '9876543210', hash);
    const userId = Number(res.lastInsertRowid);

    database
      .prepare(
        `INSERT INTO addresses
         (user_id, label, recipient_name, phone, address_line1, address_line2, landmark, city, state, pincode, is_default)
         VALUES (?, 'Home', ?, '9876543210', '42 Indiranagar 100 Feet Road', 'Flat 3B, Oakwood Residency', 'Near CMH Metro', 'Bengaluru', 'Karnataka', '560038', 1)`
      )
      .run(userId, customerName);

    const orderRes = database
      .prepare(
        `INSERT INTO orders
         (order_number, user_id, customer_name, customer_phone, delivery_address, city, pincode,
          subtotal, delivery_charge, discount_amount, grand_total, payment_method, payment_status,
          order_status, delivered_at)
         VALUES ('FH-DEMO-1001', ?, ?, '9876543210', '42 Indiranagar 100 Feet Road, Flat 3B, Oakwood Residency',
          'Bengaluru', '560038', 648.00, 0.00, 100.00, 548.00, 'UPI', 'Paid', 'Delivered', datetime('now'))`
      )
      .run(userId, customerName);
    const orderId = Number(orderRes.lastInsertRowid);

    database
      .prepare(
        `INSERT INTO order_items (order_id, food_item_id, item_name, item_image, is_veg, unit_price, quantity, line_total)
         VALUES
         (?, 9, 'Hyderabadi Chicken Dum Biryani', 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=900&q=80', 0, 349.00, 1, 349.00),
         (?, 1, 'Classic Margherita Pizza', 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=900&q=80', 1, 299.00, 1, 299.00)`
      )
      .run(orderId, orderId);

    database
      .prepare(
        `INSERT INTO payments (order_id, user_id, payment_method, gateway_name, transaction_ref, amount, status, upi_handle_masked, paid_at)
         VALUES (?, ?, 'UPI', 'FoodiePay Sandbox', 'FP-UPI-DEMO1001', 548.00, 'Success', 'aa***@okaxis', datetime('now'))`
      )
      .run(orderId, userId);
  }
}

function getSqliteDb() {
  if (db) return db;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  db = new DatabaseSync(DB_PATH);
  ensureSchema(db);
  seedFromSqlFile(db);
  return db;
}

function executeSqlite(sql, params = []) {
  const database = getSqliteDb();
  const translated = translateSql(sql);
  const cleanParams = params.map(normalizeParam);
  const stmt = database.prepare(translated);
  const isRead = /^\s*(SELECT|PRAGMA|WITH)\b/i.test(translated);

  if (isRead) {
    return stmt.all(...cleanParams).map(toPlainRow);
  }

  const info = stmt.run(...cleanParams);
  return {
    insertId: Number(info.lastInsertRowid),
    affectedRows: Number(info.changes),
  };
}

async function withSqliteTransaction(callback) {
  const database = getSqliteDb();
  database.exec('BEGIN IMMEDIATE');
  try {
    const conn = {
      execute: async (sql, params = []) => [executeSqlite(sql, params)],
    };
    const result = await callback(conn);
    database.exec('COMMIT');
    return result;
  } catch (err) {
    database.exec('ROLLBACK');
    throw err;
  }
}

function closeSqlite() {
  if (db) {
    db.close();
    db = null;
  }
}

module.exports = {
  DB_PATH,
  getSqliteDb,
  executeSqlite,
  withSqliteTransaction,
  closeSqlite,
};
