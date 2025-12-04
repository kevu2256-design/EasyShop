const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const sqlite3 = require('sqlite3').verbose();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 5000;
const SECRET = 'easyshop-secret-key-2024';

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

const db = new sqlite3.Database('./easyshop.db', (err) => {
  if (err) console.error(err);
  else console.log('Database connected');
});

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    isAdmin INTEGER DEFAULT 0
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    price REAL NOT NULL,
    image TEXT,
    category TEXT,
    stock INTEGER DEFAULT 0
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS cart (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER,
    productId INTEGER,
    quantity INTEGER DEFAULT 1,
    FOREIGN KEY(userId) REFERENCES users(id),
    FOREIGN KEY(productId) REFERENCES products(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER,
    total REAL,
    status TEXT DEFAULT 'pending',
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(userId) REFERENCES users(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    orderId INTEGER,
    productId INTEGER,
    quantity INTEGER,
    price REAL,
    FOREIGN KEY(orderId) REFERENCES orders(id),
    FOREIGN KEY(productId) REFERENCES products(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    productId INTEGER,
    userId INTEGER,
    rating INTEGER,
    comment TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(productId) REFERENCES products(id),
    FOREIGN KEY(userId) REFERENCES users(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS addresses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER,
    name TEXT,
    street TEXT,
    city TEXT,
    zip TEXT,
    country TEXT,
    isDefault INTEGER DEFAULT 0,
    FOREIGN KEY(userId) REFERENCES users(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS payment_methods (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER,
    type TEXT,
    cardNumber TEXT,
    cardHolder TEXT,
    expiryDate TEXT,
    isDefault INTEGER DEFAULT 0,
    FOREIGN KEY(userId) REFERENCES users(id)
  )`);

  db.get("SELECT * FROM users WHERE username = 'zdkte'", async (err, row) => {
    if (!row) {
      const hash = await bcrypt.hash('Lenamax5475', 10);
      db.run("INSERT INTO users (username, password, isAdmin) VALUES (?, ?, 1)", ['zdkte', hash]);
      console.log('Admin user created: zdkte / Lenamax5475');
    }
  });
});

const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });
  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
};

const adminAuth = (req, res, next) => {
  if (!req.user.isAdmin) return res.status(403).json({ error: 'Admin only' });
  next();
};

app.post('/api/register', async (req, res) => {
  const { username, password } = req.body;
  const hash = await bcrypt.hash(password, 10);
  db.run("INSERT INTO users (username, password) VALUES (?, ?)", [username, hash], function(err) {
    if (err) return res.status(400).json({ error: 'Username exists' });
    res.json({ message: 'User registered' });
  });
});

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  db.get("SELECT * FROM users WHERE username = ?", [username], async (err, user) => {
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const token = jwt.sign({ id: user.id, username: user.username, isAdmin: user.isAdmin }, SECRET);
    res.json({ token, user: { id: user.id, username: user.username, isAdmin: user.isAdmin } });
  });
});

app.get('/api/products', (req, res) => {
  const { category, search, sort } = req.query;
  let query = "SELECT p.*, COALESCE(AVG(r.rating), 0) as avgRating, COUNT(r.id) as reviewCount FROM products p LEFT JOIN reviews r ON p.id = r.productId";
  let params = [];
  let conditions = [];

  if (category && category !== 'all') {
    conditions.push("p.category = ?");
    params.push(category);
  }

  if (search) {
    conditions.push("(p.name LIKE ? OR p.description LIKE ?)");
    params.push(`%${search}%`, `%${search}%`);
  }

  if (conditions.length > 0) {
    query += " WHERE " + conditions.join(" AND ");
  }

  query += " GROUP BY p.id";

  if (sort === 'price_asc') query += " ORDER BY p.price ASC";
  else if (sort === 'price_desc') query += " ORDER BY p.price DESC";
  else if (sort === 'rating') query += " ORDER BY avgRating DESC";
  else query += " ORDER BY p.id DESC";

  db.all(query, params, (err, products) => {
    res.json(products || []);
  });
});

app.get('/api/categories', (req, res) => {
  db.all("SELECT DISTINCT category FROM products WHERE category IS NOT NULL", (err, categories) => {
    res.json(categories || []);
  });
});

app.get('/api/products/:id', (req, res) => {
  db.get("SELECT p.*, COALESCE(AVG(r.rating), 0) as avgRating, COUNT(r.id) as reviewCount FROM products p LEFT JOIN reviews r ON p.id = r.productId WHERE p.id = ? GROUP BY p.id", [req.params.id], (err, product) => {
    if (!product) return res.status(404).json({ error: 'Product not found' });
    db.all("SELECT r.*, u.username FROM reviews r JOIN users u ON r.userId = u.id WHERE r.productId = ? ORDER BY r.createdAt DESC", [req.params.id], (err, reviews) => {
      res.json({ ...product, reviews: reviews || [] });
    });
  });
});

app.post('/api/products', auth, adminAuth, upload.single('image'), (req, res) => {
  const { name, description, price, category, stock } = req.body;
  const image = req.file ? `/uploads/${req.file.filename}` : null;
  db.run("INSERT INTO products (name, description, price, image, category, stock) VALUES (?, ?, ?, ?, ?, ?)",
    [name, description, price, image, category, stock || 0], function(err) {
      if (err) return res.status(400).json({ error: err.message });
      res.json({ id: this.lastID, message: 'Product created' });
    });
});

app.put('/api/products/:id', auth, adminAuth, upload.single('image'), (req, res) => {
  const { name, description, price, category, stock } = req.body;
  let query = "UPDATE products SET name = ?, description = ?, price = ?, category = ?, stock = ?";
  let params = [name, description, price, category, stock];
  
  if (req.file) {
    query += ", image = ?";
    params.push(`/uploads/${req.file.filename}`);
  }
  
  query += " WHERE id = ?";
  params.push(req.params.id);
  
  db.run(query, params, (err) => {
    if (err) return res.status(400).json({ error: err.message });
    res.json({ message: 'Product updated' });
  });
});

app.delete('/api/products/:id', auth, adminAuth, (req, res) => {
  db.run("DELETE FROM products WHERE id = ?", [req.params.id], (err) => {
    if (err) return res.status(400).json({ error: err.message });
    res.json({ message: 'Product deleted' });
  });
});

app.get('/api/cart', auth, (req, res) => {
  db.all(`SELECT c.*, p.name, p.price, p.image, p.stock FROM cart c 
          JOIN products p ON c.productId = p.id 
          WHERE c.userId = ?`, [req.user.id], (err, items) => {
    res.json(items || []);
  });
});

app.post('/api/cart', auth, (req, res) => {
  const { productId, quantity } = req.body;
  db.get("SELECT * FROM cart WHERE userId = ? AND productId = ?", [req.user.id, productId], (err, item) => {
    if (item) {
      db.run("UPDATE cart SET quantity = quantity + ? WHERE id = ?", [quantity || 1, item.id], (err) => {
        res.json({ message: 'Cart updated' });
      });
    } else {
      db.run("INSERT INTO cart (userId, productId, quantity) VALUES (?, ?, ?)", 
        [req.user.id, productId, quantity || 1], (err) => {
          res.json({ message: 'Added to cart' });
        });
    }
  });
});

app.put('/api/cart/:id', auth, (req, res) => {
  const { quantity } = req.body;
  db.run("UPDATE cart SET quantity = ? WHERE id = ? AND userId = ?", 
    [quantity, req.params.id, req.user.id], (err) => {
      res.json({ message: 'Cart updated' });
    });
});

app.delete('/api/cart/:id', auth, (req, res) => {
  db.run("DELETE FROM cart WHERE id = ? AND userId = ?", [req.params.id, req.user.id], (err) => {
    res.json({ message: 'Removed from cart' });
  });
});

app.post('/api/orders', auth, (req, res) => {
  const { addressId, paymentMethodId } = req.body;
  db.all("SELECT c.*, p.price, p.stock FROM cart c JOIN products p ON c.productId = p.id WHERE c.userId = ?", 
    [req.user.id], (err, items) => {
      if (!items || items.length === 0) return res.status(400).json({ error: 'Cart is empty' });
      
      // Prüfe Lagerbestand
      for (let item of items) {
        if (item.quantity > item.stock) {
          return res.status(400).json({ error: `Nicht genug Lagerbestand für ${item.name}` });
        }
      }
      
      const total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      
      db.run("INSERT INTO orders (userId, total, status) VALUES (?, ?, ?)", [req.user.id, total, 'Bestätigt'], function(err) {
        const orderId = this.lastID;
        const stmt = db.prepare("INSERT INTO order_items (orderId, productId, quantity, price) VALUES (?, ?, ?, ?)");
        
        // Reduziere Lagerbestand für jedes Produkt
        items.forEach(item => {
          stmt.run(orderId, item.productId, item.quantity, item.price);
          db.run("UPDATE products SET stock = stock - ? WHERE id = ?", [item.quantity, item.productId]);
        });
        stmt.finalize();
        
        db.run("DELETE FROM cart WHERE userId = ?", [req.user.id]);
        res.json({ orderId, total, message: 'Order placed' });
      });
    });
});

app.get('/api/orders', auth, (req, res) => {
  db.all("SELECT * FROM orders WHERE userId = ? ORDER BY createdAt DESC", [req.user.id], (err, orders) => {
    res.json(orders || []);
  });
});

app.get('/api/orders/:id', auth, (req, res) => {
  db.get("SELECT * FROM orders WHERE id = ? AND userId = ?", [req.params.id, req.user.id], (err, order) => {
    if (!order) return res.status(404).json({ error: 'Order not found' });
    db.all(`SELECT oi.*, p.name, p.image FROM order_items oi 
            JOIN products p ON oi.productId = p.id 
            WHERE oi.orderId = ?`, [req.params.id], (err, items) => {
      res.json({ ...order, items });
    });
  });
});

app.post('/api/reviews', auth, (req, res) => {
  const { productId, rating, comment } = req.body;
  db.run("INSERT INTO reviews (productId, userId, rating, comment) VALUES (?, ?, ?, ?)",
    [productId, req.user.id, rating, comment], function(err) {
      if (err) return res.status(400).json({ error: err.message });
      res.json({ id: this.lastID, message: 'Review added' });
    });
});

app.get('/api/addresses', auth, (req, res) => {
  db.all("SELECT * FROM addresses WHERE userId = ?", [req.user.id], (err, addresses) => {
    res.json(addresses || []);
  });
});

app.post('/api/addresses', auth, (req, res) => {
  const { name, street, city, zip, country, isDefault } = req.body;
  if (isDefault) {
    db.run("UPDATE addresses SET isDefault = 0 WHERE userId = ?", [req.user.id]);
  }
  db.run("INSERT INTO addresses (userId, name, street, city, zip, country, isDefault) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [req.user.id, name, street, city, zip, country, isDefault ? 1 : 0], function(err) {
      if (err) return res.status(400).json({ error: err.message });
      res.json({ id: this.lastID, message: 'Address added' });
    });
});

app.get('/api/payment-methods', auth, (req, res) => {
  db.all("SELECT id, type, cardNumber, cardHolder, expiryDate, isDefault FROM payment_methods WHERE userId = ?", [req.user.id], (err, methods) => {
    res.json(methods || []);
  });
});

app.post('/api/payment-methods', auth, (req, res) => {
  const { type, cardNumber, cardHolder, expiryDate, isDefault } = req.body;
  const maskedCard = cardNumber.slice(-4).padStart(cardNumber.length, '*');
  if (isDefault) {
    db.run("UPDATE payment_methods SET isDefault = 0 WHERE userId = ?", [req.user.id]);
  }
  db.run("INSERT INTO payment_methods (userId, type, cardNumber, cardHolder, expiryDate, isDefault) VALUES (?, ?, ?, ?, ?, ?)",
    [req.user.id, type, maskedCard, cardHolder, expiryDate, isDefault ? 1 : 0], function(err) {
      if (err) return res.status(400).json({ error: err.message });
      res.json({ id: this.lastID, message: 'Payment method added' });
    });
});

if (!fs.existsSync('uploads')) fs.mkdirSync('uploads');

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
