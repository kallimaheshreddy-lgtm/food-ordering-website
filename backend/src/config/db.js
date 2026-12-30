const mysql = require('mysql2/promise');
const { config } = require('./env');
const sqliteAdapter = require('./sqliteAdapter');

const poolOptions = {
  host: config.db.host,
  port: config.db.port,
  user: config.db.user,
  password: config.db.password,
  database: config.db.name,
  waitForConnections: true,
  connectionLimit: 12,
  maxIdle: 6,
  idleTimeout: 60000,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
  decimalNumbers: true,
  timezone: 'Z',
  connectTimeout: 4000,
};

if (config.db.ssl) {
  poolOptions.ssl = config.db.sslCa
    ? { ca: config.db.sslCa, rejectUnauthorized: true }
    : { rejectUnauthorized: true };
}

const pool = mysql.createPool(poolOptions);

// Default to MySQL in production; auto-switch to local persistent SQLite in dev if MySQL is unavailable
let activeEngine = process.env.DB_CLIENT === 'sqlite' ? 'sqlite' : 'mysql';
let initialized = false;

async function initDatabase() {
  if (initialized) return activeEngine;

  if (process.env.DB_CLIENT === 'sqlite') {
    sqliteAdapter.getSqliteDb();
    activeEngine = 'sqlite';
    initialized = true;
    return activeEngine;
  }

  try {
    const connection = await pool.getConnection();
    try {
      await connection.ping();
      activeEngine = 'mysql';
      initialized = true;
      return activeEngine;
    } finally {
      connection.release();
    }
  } catch (err) {
    if (!config.isProduction && process.env.DB_CLIENT !== 'mysql') {
      sqliteAdapter.getSqliteDb();
      activeEngine = 'sqlite';
      initialized = true;
      console.log(
        `[INFO] MySQL not reachable (${err.code || err.message}).\n` +
          `       Using persistent local SQLite database at ${sqliteAdapter.DB_PATH}\n` +
          '       (To use MySQL instead, start MySQL, import database/foodie_hub.sql, and restart.)'
      );
      return activeEngine;
    }
    throw err;
  }
}

function getActiveEngine() {
  return activeEngine;
}

async function query(sql, params = []) {
  if (!initialized) await initDatabase();
  if (activeEngine === 'sqlite') {
    return sqliteAdapter.executeSqlite(sql, params);
  }
  const [rows] = await pool.execute(sql, params);
  return rows;
}

async function withTransaction(callback) {
  if (!initialized) await initDatabase();
  if (activeEngine === 'sqlite') {
    return sqliteAdapter.withSqliteTransaction(callback);
  }
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await callback(connection);
    await connection.commit();
    return result;
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function testConnection() {
  if (!initialized) await initDatabase();
  if (activeEngine === 'sqlite') {
    sqliteAdapter.getSqliteDb().prepare('SELECT 1').get();
    return 'sqlite';
  }
  const connection = await pool.getConnection();
  try {
    await connection.ping();
    return 'mysql';
  } finally {
    connection.release();
  }
}

async function closeDatabase() {
  sqliteAdapter.closeSqlite();
  await pool.end().catch(() => {});
}

module.exports = {
  pool,
  initDatabase,
  getActiveEngine,
  query,
  withTransaction,
  testConnection,
  closeDatabase,
};
