const express = require("express");
const path = require("path");
const crypto = require("crypto");
const rateLimit = require("express-rate-limit");
const { Pool } = require("pg");

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT = __dirname;

// Conexión a Postgres (la dirección se pone en la variable DATABASE_URL)
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

app.disable("x-powered-by");
app.use(express.json({ limit: "8mb" }));
app.use("/api/auth/login", rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: true, legacyHeaders: false }));

const initialProducts = [
  { id: 1, name: "Suavizante Floral", category: "Ropa", description: "Suavizante Full Fresh con fragancia floral.", price: null, available: true, image: "imagenes/suavizante-floral.jpg" },
  { id: 2, name: "Limpiador desinfectante cítrico", category: "Pisos", description: "Limpiador desinfectante Full Fresh para la limpieza del hogar.", price: null, available: true, image: "imagenes/limpiador-desinfectante-amarillo.jpg" },
  { id: 3, name: "Limpiador desinfectante azul", category: "Pisos", description: "Limpiador desinfectante Full Fresh de aroma fresco.", price: null, available: true, image: "imagenes/limpiador-desinfectante-azul.jpg" },
  { id: 4, name: "Jabón azul barra líquido", category: "Losa", description: "Jabón líquido Full Fresh para la limpieza.", price: null, available: true, image: "imagenes/jabon-azul-liquido.jpg" },
  { id: 5, name: "Limpiador desinfectante naranja", category: "Pisos", description: "Limpiador desinfectante Full Fresh para superficies.", price: null, available: true, image: "imagenes/limpiador-desinfectante-naranja.jpg" },
  { id: 6, name: "Suavizante Inspiración", category: "Ropa", description: "Suavizante Full Fresh de fina fragancia floral.", price: null, available: true, image: "imagenes/suavizante-inspiracion.jpg" },
  { id: 7, name: "Limpiador desinfectante lavanda", category: "Pisos", description: "Limpiador desinfectante Full Fresh aroma lavanda.", price: null, available: true, image: "imagenes/limpiador-lavanda.jpg" },
  { id: 8, name: "Jabón multiusos floral", category: "Otros", description: "Jabón multiusos Full Fresh para limpieza del hogar.", price: null, available: true, image: "imagenes/jabon-multiusos-floral.jpg" },
  { id: 9, name: "Suavizante frutos rojos", category: "Ropa", description: "Suavizante Full Fresh con fragancia de frutos rojos.", price: null, available: true, image: "imagenes/suavizante-frutos-rojos.jpg" },
  { id: 10, name: "Lavaloza líquido limón", category: "Losa", description: "Lavaloza líquido Full Fresh aroma limón.", price: null, available: true, image: "imagenes/lavaloza-liquido-limon.jpg" },
  { id: 11, name: "Limpiador desinfectante fresco", category: "Pisos", description: "Limpiador desinfectante Full Fresh para el hogar.", price: null, available: true, image: "imagenes/limpiador-desinfectante-azul-2.jpg" }
];

// Crea la tabla si no existe y guarda los datos iniciales la primera vez
async function ensureDatabase() {
  await pool.query("CREATE TABLE IF NOT EXISTS datos (id INTEGER PRIMARY KEY, contenido JSONB NOT NULL)");
  const result = await pool.query("SELECT id FROM datos WHERE id = 1");
  if (result.rows.length === 0) {
    const inicial = {
      products: initialProducts, orders: [],
      businessEmail: process.env.BUSINESS_EMAIL || "limpiaconamor@gmail.com"
    };
    await pool.query("INSERT INTO datos (id, contenido) VALUES (1, $1)", [JSON.stringify(inicial)]);
  }
}
async function readDb() {
  const result = await pool.query("SELECT contenido FROM datos WHERE id = 1");
  return result.rows[0].contenido;
}
async function writeDb(data) {
  await pool.query("UPDATE datos SET contenido = $1 WHERE id = 1", [JSON.stringify(data)]);
}
function safeEqual(a, b) {
  const aa = Buffer.from(String(a || ""));
  const bb = Buffer.from(String(b || ""));
  return aa.length === bb.length && crypto.timingSafeEqual(aa, bb);
}
function signToken(payload) {
  const secret = process.env.JWT_SECRET;
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + 12 * 60 * 60 * 1000 })).toString("base64url");
  const signature = crypto.createHmac("sha256", secret).update(`${header}.${body}`).digest("base64url");
  return `${header}.${body}.${signature}`;
}
function requireAdmin(req, res, next) {
  try {
    const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    const parts = token.split(".");
    if (parts.length !== 3 || !process.env.JWT_SECRET) throw new Error("Token inválido");
    const expected = crypto.createHmac("sha256", process.env.JWT_SECRET).update(`${parts[0]}.${parts[1]}`).digest("base64url");
    if (!safeEqual(parts[2], expected)) throw new Error("Firma inválida");
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    if (!payload.exp || payload.exp < Date.now()) throw new Error("Sesión vencida");
    next();
  } catch {
    res.status(401).json({ error: "Sesión no válida. Inicia sesión nuevamente." });
  }
}

app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "Limpia con Amor API" }));
app.get("/api/store", async (_req, res) => {
  const db = await readDb();
  res.json({ products: db.products, businessEmail: db.businessEmail });
});
app.post("/api/auth/login", (req, res) => {
  const username = process.env.ADMIN_USER;
  const password = process.env.ADMIN_PASSWORD;
  if (!username || !password || !process.env.JWT_SECRET) {
    return res.status(503).json({ error: "El administrador todavía no está configurado en el servidor." });
  }
  if (!safeEqual(req.body.username, username) || !safeEqual(req.body.password, password)) {
    return res.status(401).json({ error: "Usuario o contraseña incorrectos." });
  }
  res.json({ token: signToken({ role: "admin" }) });
});
app.get("/api/admin/data", requireAdmin, async (_req, res) => {
  const db = await readDb();
  res.json({ products: db.products, orders: db.orders, businessEmail: db.businessEmail });
});
app.put("/api/admin/data", requireAdmin, async (req, res) => {
  const { products, orders, businessEmail } = req.body || {};
  if (!Array.isArray(products) || !Array.isArray(orders) || typeof businessEmail !== "string") {
    return res.status(400).json({ error: "Los datos enviados no tienen el formato esperado." });
  }
  const db = await readDb();
  db.products = products;
  db.orders = orders;
  db.businessEmail = businessEmail.slice(0, 254);
  await writeDb(db);
  res.json({ ok: true });
});
app.post("/api/orders", async (req, res) => {
  const incoming = req.body || {};
  const customer = incoming.customer || {};
  if (!customer.name || !customer.email || !customer.phone || !customer.address ||
      !Array.isArray(incoming.items) || incoming.items.length === 0) {
    return res.status(400).json({ error: "Completa los datos del cliente y agrega productos al pedido." });
  }
  const db = await readDb();
  const order = {
    id: Date.now(),
    date: new Date().toISOString(),
    customer: {
      name: String(customer.name).slice(0, 120),
      email: String(customer.email).slice(0, 180),
      phone: String(customer.phone).slice(0, 40),
      address: String(customer.address).slice(0, 300),
      notes: String(customer.notes || "").slice(0, 1000)
    },
    items: incoming.items.slice(0, 50).map(item => ({
      productId: Number(item.productId),
      name: String(item.name || "").slice(0, 160),
      quantity: Math.max(1, Math.min(999, Number(item.quantity) || 1)),
      price: item.price == null ? null : Math.max(0, Number(item.price) || 0)
    })),
    total: incoming.total == null ? null : Math.max(0, Number(incoming.total) || 0),
    status: "Pendiente"
  };
  db.orders.unshift(order);
  await writeDb(db);
  res.status(201).json({ id: order.id, date: order.date });
});

// Solo se publican los archivos de la tienda (no server.js, .env ni la base de datos).
app.use("/imagenes", express.static(path.join(ROOT, "imagenes")));
app.get("/styles.css", (_req, res) => res.sendFile(path.join(ROOT, "styles.css")));
app.get("/app.js", (_req, res) => res.sendFile(path.join(ROOT, "app.js")));
app.get("/{*splat}", (_req, res) => res.sendFile(path.join(ROOT, "index.html")));

const required = ["ADMIN_USER", "ADMIN_PASSWORD", "JWT_SECRET", "DATABASE_URL"];
const missing = required.filter(key => !process.env[key]);
if (missing.length) console.warn("Configura estas variables de entorno antes de publicar:", missing.join(", "));

// Primero se prepara la base de datos y luego se abre el servidor
ensureDatabase()
  .then(() => {
    app.listen(PORT, "0.0.0.0", () => console.log(`Limpia con Amor disponible en el puerto ${PORT}`));
  })
  .catch(error => {
    console.error("No se pudo conectar a la base de datos:", error.message);
    process.exit(1);
  });