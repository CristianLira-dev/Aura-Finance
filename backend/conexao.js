import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();
const env = globalThis.process?.env ?? {};
const DB_NAME = env.MYSQL_DATABASE || "aura_finance";

const adminPool = mysql.createPool({
  host: env.MYSQL_HOST || "localhost",
  user: env.MYSQL_USER || "root",
  password: env.MYSQL_PASSWORD || "",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

const pool = mysql.createPool({
  host: env.MYSQL_HOST || "localhost",
  user: env.MYSQL_USER || "root",
  password: env.MYSQL_PASSWORD || "",
  database: DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

async function ensureDatabaseExists() {
  await adminPool.query(
    "CREATE DATABASE IF NOT EXISTS `" + DB_NAME + "` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
  );
}

async function initDatabase() {
  await ensureDatabaseExists();

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS transactions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      userId INT NOT NULL,
      type VARCHAR(255) NOT NULL,
      amount VARCHAR(255) NOT NULL,
      description VARCHAR(255) NOT NULL,
      category VARCHAR(255) NOT NULL,
      date DATE DEFAULT NULL,
      referenceMonth DATE DEFAULT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'PAID',
      sourceScheduleId VARCHAR(255) DEFAULT NULL,
      paidAt DATETIME DEFAULT NULL,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS scheduled_transactions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      userId INT NOT NULL,
      type VARCHAR(255) NOT NULL,
      amount VARCHAR(255) NOT NULL,
      description VARCHAR(255) NOT NULL,
      category VARCHAR(255) NOT NULL,
      nextDate DATE DEFAULT NULL,
      nextReferenceMonth DATE DEFAULT NULL,
      scheduleMode VARCHAR(32) NOT NULL DEFAULT 'FIXED_DATE',
      recurrence VARCHAR(255) NOT NULL,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS investment_boxes (
      id INT AUTO_INCREMENT PRIMARY KEY,
      userId INT NOT NULL,
      name VARCHAR(255) NOT NULL,
      amount VARCHAR(255) NOT NULL,
      cdiPercent VARCHAR(255) NOT NULL,
      lastYieldAppliedAt DATE DEFAULT NULL,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
}

initDatabase().catch((error) => {
  console.error("❌ Falha ao inicializar o banco de dados MySQL:", error.message);
});

export default pool;
