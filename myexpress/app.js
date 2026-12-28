import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import cookieParser from 'cookie-parser';
import logger from 'morgan';
import sqlite3 from 'sqlite3';

import indexRouter from './routes/index.js';
import usersRouter from './routes/users.js';

var __dirname = path.dirname(fileURLToPath(import.meta.url));

// 開啟資料庫；檔案不存在時會回報錯誤，不會自動建立空的資料庫
var dbPath = path.join(__dirname, 'db', 'sqlite.db');
var db = new sqlite3.Database(dbPath, sqlite3.OPEN_READWRITE, function (err) {
  if (err) {
    console.error('無法開啟資料庫：' + err.message);
  } else {
    console.log('成功開啟資料庫：' + dbPath);
  }
});

var app = express();

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/', indexRouter);
app.use('/users', usersRouter);

// 查詢所有物價資料，依日期由舊到新排序
app.get('/api/prices', function (req, res) {
  db.all('SELECT * FROM product_prices ORDER BY date ASC, id ASC', function (err, rows) {
    if (err) {
      console.error('查詢資料失敗：' + err.message);
      return res.status(500).json({ error: '查詢資料失敗' });
    }
    res.json(rows);
  });
});

// 新增一筆物價資料，回傳文字訊息
app.post('/api/insert', function (req, res) {
  var date = String(req.body.date ?? '').trim();
  var productName = String(req.body.product_name ?? '').trim();
  var priceText = String(req.body.price ?? '').trim();

  res.type('text');

  if (!date || !productName || !priceText) {
    return res.status(400).send('新增失敗：日期、商品名稱和價格都必須填寫');
  }

  var price = Number(priceText);
  if (!Number.isFinite(price)) {
    return res.status(400).send('新增失敗：價格必須是數字');
  }

  db.run(
    'INSERT INTO product_prices (date, product_name, price) VALUES (?, ?, ?)',
    [date, productName, price],
    function (err) {
      if (err) {
        console.error('新增資料失敗：' + err.message);
        return res.status(500).send('新增失敗：資料庫發生錯誤');
      }
      res.send('新增成功');
    }
  );
});

export default app;
