import express from "express";
import session from "express-session";
import multer from "multer";
import sqlite3 from "sqlite3";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import crypto from "crypto";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@brightnestcleaning.com";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "brightnest123";

const isHashedPassword = (value) => value.startsWith("$2a$") || value.startsWith("$2b$") || value.startsWith("$2y$");
const adminPasswordHash = isHashedPassword(ADMIN_PASSWORD)
  ? ADMIN_PASSWORD
  : bcrypt.hashSync(ADMIN_PASSWORD, 10);

const db = new sqlite3.Database(path.join(__dirname, "data.db"));

const runDb = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.run(sql, params, function (error) {
      if (error) reject(error);
      else resolve(this);
    });
  });

const allDb = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.all(sql, params, (error, rows) => {
      if (error) reject(error);
      else resolve(rows);
    });
  });

const initDb = async () => {
  await runDb(
    `CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      name TEXT,
      email TEXT,
      phone TEXT,
      address TEXT,
      bedrooms TEXT,
      bathrooms TEXT,
      cleaning_type TEXT,
      frequency TEXT,
      date TEXT,
      time TEXT,
      addons TEXT,
      notes TEXT,
      status TEXT,
      created_at TEXT
    )`
  );

  await runDb(
    `CREATE TABLE IF NOT EXISTS gallery (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT,
      caption TEXT,
      created_at TEXT
    )`
  );
};

await initDb();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  session({
    secret: process.env.SESSION_SECRET || "brightnest-session",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
    },
  })
);

const upload = multer({
  dest: path.join(__dirname, "uploads"),
  limits: { fileSize: 5 * 1024 * 1024 },
});

const requireAuth = (req, res, next) => {
  if (req.session?.admin) return next();
  res.status(401).json({ error: "Unauthorized" });
};

app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

app.post("/api/bookings", async (req, res) => {
  const {
    id,
    name,
    email,
    phone,
    address,
    bedrooms,
    bathrooms,
    cleaningType,
    frequency,
    date,
    time,
    addons,
    notes,
  } = req.body;

  if (!name || !email || !phone || !address || !date || !time) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  const bookingId = id || crypto.randomUUID();
  await runDb(
    `INSERT INTO bookings (
      id, name, email, phone, address, bedrooms, bathrooms, cleaning_type,
      frequency, date, time, addons, notes, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ,
    [
      bookingId,
      name,
      email,
      phone,
      address,
      bedrooms,
      bathrooms,
      cleaningType,
      frequency,
      date,
      time,
      Array.isArray(addons) ? addons.join(", ") : addons || "None",
      notes || "None",
      "new",
      new Date().toISOString(),
    ]
  );

  res.json({ ok: true, id: bookingId });
});

app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;
  if (email !== ADMIN_EMAIL) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  const match = await bcrypt.compare(password, adminPasswordHash);
  if (!match) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  req.session.admin = { email };
  res.json({ ok: true, email });
});

app.post("/api/logout", (req, res) => {
  req.session.destroy(() => {
    res.json({ ok: true });
  });
});

app.get("/api/bookings", requireAuth, async (req, res) => {
  const rows = await allDb(`SELECT * FROM bookings ORDER BY created_at DESC`);
  res.json(rows);
});

app.patch("/api/bookings/:id", requireAuth, async (req, res) => {
  const { status } = req.body;
  const { id } = req.params;
  await runDb(`UPDATE bookings SET status = ? WHERE id = ?`, [status, id]);
  res.json({ ok: true });
});

app.delete("/api/bookings/:id", requireAuth, async (req, res) => {
  const { id } = req.params;
  await runDb(`DELETE FROM bookings WHERE id = ?`, [id]);
  res.json({ ok: true });
});

app.get("/api/gallery", async (req, res) => {
  const rows = await allDb(`SELECT * FROM gallery ORDER BY created_at DESC`);
  const mapped = rows.map((row) => ({
    id: row.id,
    url: `/uploads/${row.filename}`,
    caption: row.caption || "",
    createdAt: row.created_at,
  }));
  res.json(mapped);
});

app.post("/api/gallery", requireAuth, upload.single("image"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Image required" });
  const caption = req.body.caption || "";
  await runDb(
    `INSERT INTO gallery (filename, caption, created_at) VALUES (?, ?, ?)`
    ,
    [req.file.filename, caption, new Date().toISOString()]
  );
  res.json({ ok: true });
});

app.delete("/api/gallery/:id", requireAuth, async (req, res) => {
  const { id } = req.params;
  await runDb(`DELETE FROM gallery WHERE id = ?`, [id]);
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`BrightNest server running on http://localhost:${PORT}`);
});
