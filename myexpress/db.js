import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import sqlite3 from 'sqlite3';

const __filename = fileURLToPath(import.meta.url);
const dbDir = path.join(path.dirname(__filename), 'db');
const dbPath = path.join(dbDir, 'sqlite.db');

const seedPrices = [
  ['2024-12-19', 'Winxvideo AI 終身版', 25.95],
  ['2025-05-26', 'Winxvideo AI 終身版', 29.95],
  ['2026-06-26', 'Winxvideo AI 終身版', 37.95],
  ['2026-12-04', 'Winxvideo AI 終身版', 37.95],
  ['2026-12-28', 'Winxvideo AI 終身版', 54.95],
];

// 開啟資料庫，檔案不存在時 sqlite3 會自動建立（但不會建立資料夾）
function openDatabase() {
  fs.mkdirSync(dbDir, { recursive: true });
  return new Promise((resolve, reject) => {
    const database = new sqlite3.Database(dbPath, (err) => {
      if (err) reject(err);
      else resolve(database);
    });
  });
}

// 執行不回傳資料的 SQL，回傳受影響的筆數
export function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve(this.changes);
    });
  });
}

// 執行查詢，回傳所有資料列
export function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

let db;
try {
  db = await openDatabase();
  console.log(`成功開啟資料庫：${dbPath}`);
} catch (err) {
  console.error(`無法開啟資料庫：${err.message}`);
  throw err;
}

await run(`
  CREATE TABLE IF NOT EXISTS product_prices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    product_name TEXT NOT NULL,
    price REAL NOT NULL
  )
`);

// 同一天同商品的資料已存在時不新增
let inserted = 0;
for (const [date, productName, price] of seedPrices) {
  inserted += await run(
    `INSERT INTO product_prices (date, product_name, price)
     SELECT ?, ?, ?
     WHERE NOT EXISTS (
       SELECT 1 FROM product_prices WHERE date = ? AND product_name = ?
     )`,
    [date, productName, price, date, productName]
  );
}
console.log(`新增 ${inserted} 筆資料`);

// 直接執行 node db.js 時，列出所有資料並關閉資料庫
if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  console.table(await all('SELECT * FROM product_prices ORDER BY id'));
  db.close();
}

export default db;
