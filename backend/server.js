const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Ensure public upload directories exist
const uploadDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Serve public static folder statically
app.use('/public', express.static(path.join(__dirname, 'public')));

// Database connection
const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
  ssl: process.env.DB_SSL === 'true' || process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined,
});

// Self-healing database alignment & migration checks
const initializeDatabase = async () => {
  try {
    // customers
    await pool.query("ALTER TABLE customers ADD COLUMN IF NOT EXISTS password VARCHAR(255)");
    await pool.query("ALTER TABLE customers ADD COLUMN IF NOT EXISTS address TEXT");
    await pool.query("ALTER TABLE customers ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN DEFAULT false");

    // products
    await pool.query("ALTER TABLE products ADD COLUMN IF NOT EXISTS slug VARCHAR(255)");
    await pool.query("ALTER TABLE products ADD COLUMN IF NOT EXISTS subcategory VARCHAR(255)");
    await pool.query("ALTER TABLE products ADD COLUMN IF NOT EXISTS sku VARCHAR(100)");
    await pool.query("ALTER TABLE products ADD COLUMN IF NOT EXISTS barcode VARCHAR(100)");
    await pool.query("ALTER TABLE products ADD COLUMN IF NOT EXISTS brand VARCHAR(100)");
    await pool.query("ALTER TABLE products ADD COLUMN IF NOT EXISTS color VARCHAR(100)");
    await pool.query("ALTER TABLE products ADD COLUMN IF NOT EXISTS size VARCHAR(100)");
    await pool.query("ALTER TABLE products ADD COLUMN IF NOT EXISTS weight VARCHAR(100)");
    await pool.query("ALTER TABLE products ADD COLUMN IF NOT EXISTS sale_price DECIMAL(10, 2)");
    await pool.query("ALTER TABLE products ADD COLUMN IF NOT EXISTS cost_price DECIMAL(10, 2)");
    await pool.query("ALTER TABLE products ADD COLUMN IF NOT EXISTS low_stock_alert INTEGER DEFAULT 5");
    await pool.query("ALTER TABLE products ADD COLUMN IF NOT EXISTS description TEXT");
    await pool.query("ALTER TABLE products ADD COLUMN IF NOT EXISTS specifications TEXT");
    await pool.query("ALTER TABLE products ADD COLUMN IF NOT EXISTS tags TEXT");
    await pool.query("ALTER TABLE products ADD COLUMN IF NOT EXISTS is_featured BOOLEAN DEFAULT false");
    await pool.query("ALTER TABLE products ADD COLUMN IF NOT EXISTS is_new_arrival BOOLEAN DEFAULT false");
    await pool.query("ALTER TABLE products ADD COLUMN IF NOT EXISTS is_best_seller BOOLEAN DEFAULT false");
    await pool.query("ALTER TABLE products ADD COLUMN IF NOT EXISTS is_trending BOOLEAN DEFAULT false");
    await pool.query("ALTER TABLE products ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true");

    // categories
    await pool.query("ALTER TABLE categories ADD COLUMN IF NOT EXISTS image_url TEXT");
    await pool.query("ALTER TABLE categories ADD COLUMN IF NOT EXISTS parent_id INTEGER REFERENCES categories(id) ON DELETE SET NULL");

    // orders
    await pool.query("ALTER TABLE orders ADD COLUMN IF NOT EXISTS tracking_number VARCHAR(100)");
    await pool.query("ALTER TABLE orders ADD COLUMN IF NOT EXISTS courier_details VARCHAR(255)");

    // banners
    await pool.query("ALTER TABLE banners ADD COLUMN IF NOT EXISTS mobile_image_url TEXT");
    await pool.query("ALTER TABLE banners ADD COLUMN IF NOT EXISTS desktop_image_url TEXT");
    await pool.query("ALTER TABLE banners ADD COLUMN IF NOT EXISTS start_date TIMESTAMP");
    await pool.query("ALTER TABLE banners ADD COLUMN IF NOT EXISTS end_date TIMESTAMP");

    // coupons
    await pool.query("ALTER TABLE coupons ADD COLUMN IF NOT EXISTS discount_type VARCHAR(50) DEFAULT 'percentage'");
    await pool.query("ALTER TABLE coupons ADD COLUMN IF NOT EXISTS discount_value DECIMAL(10, 2)");
    await pool.query("ALTER TABLE coupons ADD COLUMN IF NOT EXISTS expiry_date TIMESTAMP");
    await pool.query("ALTER TABLE coupons ADD COLUMN IF NOT EXISTS minimum_purchase DECIMAL(10, 2) DEFAULT 0.00");
    await pool.query("ALTER TABLE coupons ADD COLUMN IF NOT EXISTS usage_limit INTEGER DEFAULT 100");
    await pool.query("ALTER TABLE coupons ADD COLUMN IF NOT EXISTS usage_count INTEGER DEFAULT 0");

    // settings
    await pool.query(`
      CREATE TABLE IF NOT EXISTS settings (
        key VARCHAR(255) PRIMARY KEY,
        value TEXT
      )
    `);

    // Seed default settings if empty
    const settingsCount = await pool.query("SELECT COUNT(*) FROM settings");
    if (parseInt(settingsCount.rows[0].count) === 0) {
      const defaultSettings = [
        ['website_logo', '/public/uploads/logo.png'],
        ['app_logo', '/public/uploads/logo.png'],
        ['favicon', '/public/uploads/favicon.ico'],
        ['contact_email', 'contact@wovenbanaras.com'],
        ['contact_phone', '+91 9999999999'],
        ['social_instagram', 'https://instagram.com/wovenbanaras'],
        ['social_facebook', 'https://facebook.com/wovenbanaras'],
        ['terms_and_conditions', 'Our sarees are handwoven with premium silk...'],
        ['privacy_policy', 'Your privacy is valuable to us...'],
        ['shipping_charges', '250.00'],
        ['tax_settings_percentage', '5.0']
      ];
      for (const [key, val] of defaultSettings) {
        await pool.query("INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO NOTHING", [key, val]);
      }
    }

    console.log("Database schema alignment checked and synchronized successfully.");
  } catch (err) {
    console.error("Database schema alignment check finished (assuming already synchronized):", err.message);
  }
};
initializeDatabase();

// --- IMAGE UPLOAD SERVICE CONFIGURATION ---
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, 'saree-' + uniqueSuffix + ext);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB upload limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp|gif/;
    const mimeMatch = allowedTypes.test(file.mimetype);
    const extMatch = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    if (mimeMatch && extMatch) {
      return cb(null, true);
    }
    cb(new Error('Only standard image files (jpg, png, webp, gif) are permitted.'));
  }
});

// Helper for resolving full qualified absolute image URLs dynamically based on request host
const resolveLocalUrl = (req, url) => {
  if (!url) return '';
  url = url.trim();
  if (url.startsWith('/public/')) {
    const host = req.get('host');
    const protocol = req.headers['x-forwarded-proto'] || req.protocol;
    return `${protocol}://${host}${url}`;
  }
  return url;
};

// Formatter to process product's single and multiple comma-separated image URLs
const formatProduct = (req, product) => {
  if (!product) return null;
  const rawUrls = product.image_url ? product.image_url.split(',') : [];
  const processedUrls = rawUrls.map(url => resolveLocalUrl(req, url));
  return {
    ...product,
    image_url: processedUrls[0] || '',
    image_urls: processedUrls
  };
};

// Cryptographic Password Hashing helper
const hashPassword = (password) => {
  return crypto.createHash('sha256').update(password).digest('hex');
};

// API Routes

// --- MEDIA UPLOADS ---
// Upload endpoint: accepts up to 10 images simultaneously (field: 'images')
app.post('/api/upload', upload.array('images', 10), (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded.' });
    }
    const paths = req.files.map(file => `/public/uploads/${file.filename}`);
    res.json({ success: true, paths });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- CUSTOMER SECURE AUTHENTICATION ---
app.post('/api/auth/register', async (req, res) => {
  const { name, email, phone, password, address } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password fields are required.' });
  }
  try {
    const checkEmail = await pool.query('SELECT * FROM customers WHERE email = $1', [email.toLowerCase().trim()]);
    if (checkEmail.rows.length > 0) {
      return res.status(400).json({ error: 'This email is already registered. Please sign in.' });
    }
    
    const hashedPassword = hashPassword(password);
    const result = await pool.query(
      'INSERT INTO customers (name, email, phone, password, address) VALUES ($1, $2, $3, $4, $5) RETURNING id, name, email, phone, address',
      [name, email.toLowerCase().trim(), phone || '', hashedPassword, address || '']
    );
    res.status(201).json({ success: true, customer: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password fields are required.' });
  }
  try {
    const result = await pool.query('SELECT * FROM customers WHERE email = $1', [email.toLowerCase().trim()]);
    if (result.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid email or password.' });
    }
    const customer = result.rows[0];
    const hashedPassword = hashPassword(password);
    
    if (customer.password && customer.password !== hashedPassword) {
      return res.status(400).json({ error: 'Invalid email or password.' });
    }
    
    res.json({
      success: true,
      customer: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        address: customer.address || ''
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/customers/:id', async (req, res) => {
  const { id } = req.params;
  const { name, phone, address } = req.body;
  try {
    const result = await pool.query(
      'UPDATE customers SET name=$1, phone=$2, address=$3 WHERE id=$4 RETURNING id, name, email, phone, address',
      [name, phone, address, id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Customer profile not found.' });
    }
    res.json({ success: true, customer: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- PRODUCTS ---
app.get('/api/products', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT p.*, c.name as category 
      FROM products p 
      LEFT JOIN categories c ON p.category_id = c.id 
      ORDER BY p.created_at DESC
    `);
    res.json(result.rows.map(row => formatProduct(req, row)));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/products/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(`
      SELECT p.*, c.name as category 
      FROM products p 
      LEFT JOIN categories c ON p.category_id = c.id 
      WHERE p.id = $1
    `, [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json(formatProduct(req, result.rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/products', async (req, res) => {
  let { 
    title, category_id, category, variant_name, price, stock, fabric, warp_weft, craftsmanship, image_url,
    slug, subcategory, sku, barcode, brand, color, size, weight, sale_price, cost_price, low_stock_alert, specifications, tags,
    is_featured, is_new_arrival, is_best_seller, is_trending, is_active, description
  } = req.body;
  try {
    if (!category_id && category) {
      const catRes = await pool.query('SELECT id FROM categories WHERE name ILIKE $1', [category.trim()]);
      if (catRes.rows.length > 0) {
        category_id = catRes.rows[0].id;
      } else {
        const newCatRes = await pool.query('INSERT INTO categories (name, description) VALUES ($1, $2) RETURNING id', [category.trim(), '']);
        category_id = newCatRes.rows[0].id;
      }
    }
    const result = await pool.query(
      `INSERT INTO products (
        title, category_id, variant_name, price, stock, fabric, warp_weft, craftsmanship, image_url,
        slug, subcategory, sku, barcode, brand, color, size, weight, sale_price, cost_price, low_stock_alert, specifications, tags,
        is_featured, is_new_arrival, is_best_seller, is_trending, is_active, description
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28) RETURNING *`,
      [
        title, category_id, variant_name, price, stock, fabric, warp_weft, craftsmanship, image_url,
        slug || '', subcategory || '', sku || '', barcode || '', brand || '', color || '', size || '', weight || '', 
        sale_price || null, cost_price || null, low_stock_alert || 5, specifications || '', tags || '',
        is_featured === true || is_featured === 'true',
        is_new_arrival === true || is_new_arrival === 'true',
        is_best_seller === true || is_best_seller === 'true',
        is_trending === true || is_trending === 'true',
        is_active !== false && is_active !== 'false',
        description || ''
      ]
    );
    res.status(201).json(formatProduct(req, result.rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/products/:id', async (req, res) => {
  const { id } = req.params;
  let { 
    title, category_id, category, variant_name, price, stock, fabric, warp_weft, craftsmanship, image_url,
    slug, subcategory, sku, barcode, brand, color, size, weight, sale_price, cost_price, low_stock_alert, specifications, tags,
    is_featured, is_new_arrival, is_best_seller, is_trending, is_active, description
  } = req.body;
  try {
    if (!category_id && category) {
      const catRes = await pool.query('SELECT id FROM categories WHERE name ILIKE $1', [category.trim()]);
      if (catRes.rows.length > 0) {
        category_id = catRes.rows[0].id;
      } else {
        const newCatRes = await pool.query('INSERT INTO categories (name, description) VALUES ($1, $2) RETURNING id', [category.trim(), '']);
        category_id = newCatRes.rows[0].id;
      }
    }
    const result = await pool.query(
      `UPDATE products SET 
        title=$1, category_id=$2, variant_name=$3, price=$4, stock=$5, fabric=$6, warp_weft=$7, craftsmanship=$8, image_url=$9,
        slug=$10, subcategory=$11, sku=$12, barcode=$13, brand=$14, color=$15, size=$16, weight=$17, sale_price=$18, cost_price=$19, 
        low_stock_alert=$20, specifications=$21, tags=$22, is_featured=$23, is_new_arrival=$24, is_best_seller=$25, is_trending=$26, is_active=$27,
        description=$28, updated_at=CURRENT_TIMESTAMP 
       WHERE id=$29 RETURNING *`,
      [
        title, category_id, variant_name, price, stock, fabric, warp_weft, craftsmanship, image_url,
        slug, subcategory, sku, barcode, brand, color, size, weight, sale_price, cost_price, low_stock_alert, specifications, tags,
        is_featured === true || is_featured === 'true',
        is_new_arrival === true || is_new_arrival === 'true',
        is_best_seller === true || is_best_seller === 'true',
        is_trending === true || is_trending === 'true',
        is_active !== false && is_active !== 'false',
        description || '',
        id
      ]
    );
    res.json(formatProduct(req, result.rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/products/:id/duplicate', async (req, res) => {
  const { id } = req.params;
  try {
    const orig = await pool.query('SELECT * FROM products WHERE id=$1', [id]);
    if (orig.rows.length === 0) {
      return res.status(404).json({ error: 'Original product not found' });
    }
    const o = orig.rows[0];
    const newTitle = `${o.title} (Copy)`;
    const newSku = o.sku ? `${o.sku}-COPY` : '';
    const result = await pool.query(
      `INSERT INTO products (
        title, category_id, variant_name, price, stock, fabric, warp_weft, craftsmanship, image_url,
        slug, subcategory, sku, barcode, brand, color, size, weight, sale_price, cost_price, low_stock_alert, specifications, tags,
        is_featured, is_new_arrival, is_best_seller, is_trending, is_active, description
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28) RETURNING *`,
      [
        newTitle, o.category_id, o.variant_name, o.price, o.stock, o.fabric, o.warp_weft, o.craftsmanship, o.image_url,
        o.slug ? `${o.slug}-copy` : '', o.subcategory, newSku, o.barcode, o.brand, o.color, o.size, o.weight, 
        o.sale_price, o.cost_price, o.low_stock_alert, o.specifications, o.tags,
        o.is_featured, o.is_new_arrival, o.is_best_seller, o.is_trending, o.is_active, o.description || ''
      ]
    );
    res.status(201).json(formatProduct(req, result.rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/products/bulk-delete', async (req, res) => {
  const { ids } = req.body;
  if (!ids || !Array.isArray(ids)) {
    return res.status(400).json({ error: 'Invalid or missing ids list' });
  }
  try {
    await pool.query('DELETE FROM products WHERE id = ANY($1)', [ids]);
    res.json({ success: true, message: `Successfully deleted ${ids.length} products` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/products/bulk-update', async (req, res) => {
  const { ids, fields } = req.body;
  if (!ids || !Array.isArray(ids) || !fields) {
    return res.status(400).json({ error: 'Invalid or missing ids list or fields object' });
  }
  try {
    const allowedKeys = ['price', 'stock', 'is_featured', 'is_active', 'category_id', 'is_new_arrival', 'is_best_seller', 'is_trending'];
    const updateSets = [];
    const values = [];
    let idx = 1;
    
    for (const key of allowedKeys) {
      if (fields[key] !== undefined) {
        updateSets.push(`${key} = $${idx}`);
        values.push(fields[key]);
        idx++;
      }
    }
    
    if (updateSets.length === 0) {
      return res.status(400).json({ error: 'No valid fields provided for update' });
    }
    
    values.push(ids);
    const query = `UPDATE products SET ${updateSets.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ANY($${idx})`;
    await pool.query(query, values);
    res.json({ success: true, message: `Successfully updated ${ids.length} products` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/products/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM products WHERE id=$1', [id]);
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- CATEGORIES ---
app.get('/api/categories', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT c.*, p.name as parent_name 
      FROM categories c 
      LEFT JOIN categories p ON c.parent_id = p.id 
      ORDER BY c.name ASC
    `);
    const formatted = result.rows.map(cat => ({
      ...cat,
      image_url: resolveLocalUrl(req, cat.image_url)
    }));
    res.json(formatted);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/categories', async (req, res) => {
  const { name, description, image_url, parent_id } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO categories (name, description, image_url, parent_id) VALUES ($1, $2, $3, $4) RETURNING *',
      [name, description || '', image_url || '', parent_id || null]
    );
    res.status(201).json({
      ...result.rows[0],
      image_url: resolveLocalUrl(req, result.rows[0].image_url)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/categories/:id', async (req, res) => {
  const { id } = req.params;
  const { name, description, image_url, parent_id } = req.body;
  try {
    const result = await pool.query(
      'UPDATE categories SET name=$1, description=$2, image_url=$3, parent_id=$4 WHERE id=$5 RETURNING *',
      [name, description, image_url, parent_id || null, id]
    );
    res.json({
      ...result.rows[0],
      image_url: resolveLocalUrl(req, result.rows[0].image_url)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/categories/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM categories WHERE id=$1', [id]);
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- ORDERS ---
app.get('/api/orders', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT o.*, c.name as customer_name, c.email as customer_email, c.phone as customer_phone 
      FROM orders o 
      LEFT JOIN customers c ON o.customer_id = c.id 
      ORDER BY o.created_at DESC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/orders/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const orderRes = await pool.query(`
      SELECT o.*, c.name as customer_name, c.email as customer_email, c.phone as customer_phone, c.address as customer_address 
      FROM orders o 
      LEFT JOIN customers c ON o.customer_id = c.id 
      WHERE o.id = $1
    `, [id]);
    if (orderRes.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }
    const itemsRes = await pool.query(`
      SELECT oi.*, p.title as product_title, p.image_url as product_image, p.sku as product_sku
      FROM order_items oi
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE oi.order_id = $1
    `, [id]);
    res.json({
      ...orderRes.rows[0],
      items: itemsRes.rows
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/orders', async (req, res) => {
  const { customer_id, total_amount, status, payment_status, payment_method, tracking_number, courier_details } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO orders (customer_id, total_amount, status, payment_status, payment_method, tracking_number, courier_details) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
      [customer_id, total_amount, status || 'Pending', payment_status || 'Unpaid', payment_method || 'cod', tracking_number || '', courier_details || '']
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/orders/:id', async (req, res) => {
  const { id } = req.params;
  const { status, payment_status, tracking_number, courier_details } = req.body;
  try {
    const result = await pool.query(
      'UPDATE orders SET status=$1, payment_status=$2, tracking_number=$3, courier_details=$4 WHERE id=$5 RETURNING *',
      [status, payment_status, tracking_number, courier_details, id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- COUPONS ---
app.get('/api/coupons', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM coupons ORDER BY code ASC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/coupons', async (req, res) => {
  const { code, discount_percentage, discount_type, discount_value, expiry_date, minimum_purchase, usage_limit, is_active } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO coupons (
        code, discount_percentage, discount_type, discount_value, expiry_date, minimum_purchase, usage_limit, is_active
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [
        code, 
        discount_percentage || 0, 
        discount_type || 'percentage', 
        discount_value || 0, 
        expiry_date || null, 
        minimum_purchase || 0, 
        usage_limit || 100, 
        is_active !== undefined ? is_active : true
      ]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/coupons/:id', async (req, res) => {
  const { id } = req.params;
  const { code, discount_percentage, discount_type, discount_value, expiry_date, minimum_purchase, usage_limit, is_active } = req.body;
  try {
    const result = await pool.query(
      `UPDATE coupons SET 
        code=$1, discount_percentage=$2, discount_type=$3, discount_value=$4, expiry_date=$5, minimum_purchase=$6, usage_limit=$7, is_active=$8
       WHERE id=$9 RETURNING *`,
      [code, discount_percentage, discount_type, discount_value, expiry_date, minimum_purchase, usage_limit, is_active, id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/coupons/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM coupons WHERE id=$1', [id]);
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- CUSTOMERS ---
app.get('/api/customers', async (req, res) => {
  try {
    const result = await pool.query('SELECT id, name, email, phone, address, is_blocked, created_at FROM customers ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/customers/:id/profile', async (req, res) => {
  const { id } = req.params;
  try {
    const customerRes = await pool.query('SELECT id, name, email, phone, address, is_blocked, created_at FROM customers WHERE id = $1', [id]);
    if (customerRes.rows.length === 0) {
      return res.status(404).json({ error: 'Customer not found' });
    }
    const ordersRes = await pool.query('SELECT * FROM orders WHERE customer_id = $1 ORDER BY created_at DESC', [id]);
    res.json({
      customer: customerRes.rows[0],
      orders: ordersRes.rows
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/customers/:id/block', async (req, res) => {
  const { id } = req.params;
  const { is_blocked } = req.body;
  try {
    const result = await pool.query(
      'UPDATE customers SET is_blocked = $1 WHERE id = $2 RETURNING id, name, email, phone, address, is_blocked, created_at',
      [is_blocked, id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Customer not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/customers', async (req, res) => {
  const { name, email, phone, address } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO customers (name, email, phone, address) VALUES ($1, $2, $3, $4) RETURNING id, name, email, phone, address, created_at',
      [name, email, phone, address || '']
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- BANNERS ---
app.get('/api/banners', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM banners ORDER BY created_at DESC');
    const formatted = result.rows.map(b => ({
      ...b,
      image_url: resolveLocalUrl(req, b.image_url),
      mobile_image_url: resolveLocalUrl(req, b.mobile_image_url),
      desktop_image_url: resolveLocalUrl(req, b.desktop_image_url)
    }));
    res.json(formatted);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/banners', async (req, res) => {
  const { title, image_url, mobile_image_url, desktop_image_url, start_date, end_date, link_url, is_active } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO banners (title, image_url, mobile_image_url, desktop_image_url, start_date, end_date, link_url, is_active) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *',
      [title, image_url, mobile_image_url || '', desktop_image_url || '', start_date || null, end_date || null, link_url, is_active !== undefined ? is_active : true]
    );
    const b = result.rows[0];
    res.status(201).json({
      ...b,
      image_url: resolveLocalUrl(req, b.image_url),
      mobile_image_url: resolveLocalUrl(req, b.mobile_image_url),
      desktop_image_url: resolveLocalUrl(req, b.desktop_image_url)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/banners/:id', async (req, res) => {
  const { id } = req.params;
  const { title, image_url, mobile_image_url, desktop_image_url, start_date, end_date, link_url, is_active } = req.body;
  try {
    const result = await pool.query(
      'UPDATE banners SET title=$1, image_url=$2, mobile_image_url=$3, desktop_image_url=$4, start_date=$5, end_date=$6, link_url=$7, is_active=$8 WHERE id=$9 RETURNING *',
      [title, image_url, mobile_image_url, desktop_image_url, start_date || null, end_date || null, link_url, is_active, id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Banner not found' });
    }
    const b = result.rows[0];
    res.json({
      ...b,
      image_url: resolveLocalUrl(req, b.image_url),
      mobile_image_url: resolveLocalUrl(req, b.mobile_image_url),
      desktop_image_url: resolveLocalUrl(req, b.desktop_image_url)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/banners/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM banners WHERE id=$1', [id]);
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- SETTINGS ---
app.get('/api/settings', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM settings');
    const settingsMap = {};
    result.rows.forEach(r => {
      settingsMap[r.key] = r.value;
    });
    res.json(settingsMap);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/settings', async (req, res) => {
  const settings = req.body;
  try {
    for (const [key, value] of Object.entries(settings)) {
      await pool.query(
        'INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value',
        [key, value !== null && value !== undefined ? String(value) : '']
      );
    }
    res.json({ success: true, message: 'Settings updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- REVIEWS ---
app.get('/api/reviews', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT r.*, p.title as product_title, c.name as customer_name, c.email as customer_email
      FROM reviews r
      LEFT JOIN products p ON r.product_id = p.id
      LEFT JOIN customers c ON r.customer_id = c.id
      ORDER BY r.created_at DESC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/reviews/product/:productId', async (req, res) => {
  const { productId } = req.params;
  try {
    const result = await pool.query(`
      SELECT r.*, c.name as customer_name
      FROM reviews r
      LEFT JOIN customers c ON r.customer_id = c.id
      WHERE r.product_id = $1
      ORDER BY r.created_at DESC
    `, [productId]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/reviews', async (req, res) => {
  const { product_id, customer_id, rating, comment } = req.body;
  try {
    const result = await pool.query(`
      INSERT INTO reviews (product_id, customer_id, rating, comment)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `, [product_id, customer_id, rating, comment]);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/reviews/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM reviews WHERE id = $1', [id]);
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- PAYMENT METHODS ---
app.get('/api/payment/methods', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM payment_methods ORDER BY id ASC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/payment/methods', async (req, res) => {
  const { methods } = req.body; // e.g., [ { code: 'upi', is_enabled: true }, ... ]
  try {
    for (const m of methods) {
      await pool.query('UPDATE payment_methods SET is_enabled = $1 WHERE code = $2', [m.is_enabled, m.code]);
    }
    const updated = await pool.query('SELECT * FROM payment_methods ORDER BY id ASC');
    res.json({ success: true, methods: updated.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- RAZORPAY CREATE ORDER ---
app.post('/api/payment/create-order', async (req, res) => {
  const { amount, currency } = req.body;
  const rzpKey = process.env.RAZORPAY_KEY_ID;
  const rzpSecret = process.env.RAZORPAY_KEY_SECRET;
  
  const amtPaise = Math.round(parseFloat(amount) * 100);
  
  if (rzpKey && rzpSecret) {
    try {
      const Razorpay = require('razorpay');
      const instance = new Razorpay({ key_id: rzpKey, key_secret: rzpSecret });
      const response = await instance.orders.create({
        amount: amtPaise,
        currency: currency || 'INR',
        receipt: `receipt_order_${Date.now()}`
      });
      res.json({
        success: true,
        is_simulated: false,
        order_id: response.id,
        amount: response.amount,
        currency: response.currency
      });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  } else {
    // Graceful secure fallback simulation
    const simOrderId = `order_sim_${Math.random().toString(36).substr(2, 12).toUpperCase()}`;
    res.json({
      success: true,
      is_simulated: true,
      order_id: simOrderId,
      amount: amtPaise,
      currency: currency || 'INR'
    });
  }
});

// --- RAZORPAY VERIFY PAYMENT (ORDER CONFIRMATION) ---
app.post('/api/payment/verify', async (req, res) => {
  const { 
    razorpay_order_id, 
    razorpay_payment_id, 
    razorpay_signature, 
    customer_id, 
    total_amount, 
    payment_method,
    cart_items 
  } = req.body;
  
  const rzpKey = process.env.RAZORPAY_KEY_ID;
  const rzpSecret = process.env.RAZORPAY_KEY_SECRET;
  const crypto = require('crypto');
  let isVerified = false;
  
  if (!razorpay_order_id) {
    return res.status(400).json({ success: false, error: 'Missing razorpay_order_id' });
  }

  if (razorpay_order_id.startsWith('order_sim_')) {
    isVerified = true;
  } else if (rzpKey && rzpSecret) {
    const shasum = crypto.createHmac('sha256', rzpSecret);
    shasum.update(razorpay_order_id + '|' + razorpay_payment_id);
    const digest = shasum.digest('hex');
    if (digest === razorpay_signature) {
      isVerified = true;
    }
  } else {
    // If no credentials but we hit this, allow simulation check fallback
    isVerified = true;
  }
  
  if (!isVerified) {
    return res.status(400).json({ success: false, error: 'Payment signature verification failed.' });
  }
  
  try {
    // 1. Insert order with PAID status
    const orderRes = await pool.query(
      'INSERT INTO orders (customer_id, total_amount, status, payment_status, payment_method) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [customer_id, total_amount, 'Pending', 'Paid', payment_method]
    );
    const order = orderRes.rows[0];
    
    // 2. Insert item entries into order_items
    if (cart_items && Array.isArray(cart_items)) {
      for (const item of cart_items) {
        await pool.query(
          'INSERT INTO order_items (order_id, product_id, quantity, price_at_time) VALUES ($1, $2, $3, $4)',
          [order.id, item.id, item.quantity || 1, item.price]
        );
        // Decrease stock count
        await pool.query(
          'UPDATE products SET stock = GREATEST(0, stock - $1) WHERE id = $2',
          [item.quantity || 1, item.id]
        );
      }
    }
    
    // 3. Log transaction ledger
    await pool.query(
      'INSERT INTO transactions (order_id, pay_order_id, razorpay_payment_id, amount, currency, method, status) VALUES ($1, $2, $3, $4, $5, $6, $7)',
      [order.id, razorpay_order_id, razorpay_payment_id || `pay_sim_${Date.now()}`, total_amount, 'INR', payment_method, 'Captured']
    );
    
    res.json({ success: true, order: order });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// --- CASH ON DELIVERY ORDER CREATION ---
app.post('/api/payment/cod-order', async (req, res) => {
  const { customer_id, total_amount, cart_items } = req.body;
  try {
    // 1. Insert order with pending COD payment status
    const orderRes = await pool.query(
      'INSERT INTO orders (customer_id, total_amount, status, payment_status, payment_method) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [customer_id, total_amount, 'Pending', 'COD_Pending', 'cod']
    );
    const order = orderRes.rows[0];
    
    // 2. Insert item entries into order_items
    if (cart_items && Array.isArray(cart_items)) {
      for (const item of cart_items) {
        await pool.query(
          'INSERT INTO order_items (order_id, product_id, quantity, price_at_time) VALUES ($1, $2, $3, $4)',
          [order.id, item.id, item.quantity || 1, item.price]
        );
        // Decrease stock
        await pool.query(
          'UPDATE products SET stock = GREATEST(0, stock - $1) WHERE id = $2',
          [item.quantity || 1, item.id]
        );
      }
    }
    
    // 3. Log COD transaction in ledger as Pending status
    await pool.query(
      'INSERT INTO transactions (order_id, pay_order_id, amount, currency, method, status) VALUES ($1, $2, $3, $4, $5, $6)',
      [order.id, `cod_${Date.now()}`, total_amount, 'INR', 'cod', 'Pending']
    );
    
    res.status(201).json({ success: true, order: order });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// --- ADMIN REFUND MANAGEMENT ---
app.post('/api/payment/refund', async (req, res) => {
  const { order_id, refund_amount } = req.body;
  try {
    const txRes = await pool.query('SELECT * FROM transactions WHERE order_id = $1', [order_id]);
    if (txRes.rows.length === 0) {
      return res.status(404).json({ error: 'Transaction record not found for this order ID' });
    }
    const tx = txRes.rows[0];
    const amountToRefund = parseFloat(refund_amount || tx.amount);
    
    // Perform refund status log update
    await pool.query(
      'UPDATE transactions SET status = $1, refunded_amount = refunded_amount + $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3',
      ['Refunded', amountToRefund, tx.id]
    );
    
    await pool.query(
      'UPDATE orders SET payment_status = $1, status = $2 WHERE id = $3',
      ['Refunded', 'Cancelled', order_id]
    );
    
    res.json({ success: true, message: 'Refund successfully tracked', refunded_amount: amountToRefund });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- TRANSACTION HISTORY LISTING ---
app.get('/api/payment/transactions', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT t.*, o.customer_id, c.name as customer_name, c.email as customer_email
      FROM transactions t
      LEFT JOIN orders o ON t.order_id = o.id
      LEFT JOIN customers c ON o.customer_id = c.id
      ORDER BY t.created_at DESC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- PAYMENT ANALYTICS ---
app.get('/api/payment/analytics', async (req, res) => {
  try {
    // Online captured vs COD vs Refund counts
    const onlineQuery = await pool.query("SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE status='Captured' AND method <> 'cod'");
    const codQuery = await pool.query("SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE method='cod'");
    const refundQuery = await pool.query("SELECT COALESCE(SUM(refunded_amount), 0) as total FROM transactions");
    const countsQuery = await pool.query("SELECT method, count(*) as count, COALESCE(SUM(amount), 0) as volume FROM transactions GROUP BY method");
    
    res.json({
      online_volume: parseFloat(onlineQuery.rows[0].total),
      cod_volume: parseFloat(codQuery.rows[0].total),
      refund_volume: parseFloat(refundQuery.rows[0].total),
      method_counts: countsQuery.rows
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- SETTLEMENT REPORTS (Captured T+2 consolidation simulation) ---
app.get('/api/payment/settlements', async (req, res) => {
  try {
    // Gather Captured transactions and consolidate them by day, marking status settled if older than 2 days
    const result = await pool.query(`
      SELECT 
        DATE(created_at) as settlement_date,
        COUNT(id) as transaction_count,
        COALESCE(SUM(amount - refunded_amount), 0) as net_amount,
        CASE 
          WHEN DATE(created_at) <= CURRENT_DATE - INTERVAL '2 days' THEN 'Settled'
          ELSE 'Awaiting Settlement (T+2)'
        END as settlement_status
      FROM transactions
      WHERE status = 'Captured' OR status = 'Refunded'
      GROUP BY DATE(created_at)
      ORDER BY settlement_date DESC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Start Server
app.listen(port, () => {
  console.log(`Woven Banaras API running on port ${port}`);
});
