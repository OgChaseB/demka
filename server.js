const express = require("express");
const session = require("express-session");
const sqlite3 = require("sqlite3").verbose();
const app = express();
const port = 3000;

app.use(express.json());
app.use(express.static("public"));
app.use(session({ secret: "key", resave: false, saveUninitialized: true }));

const db = new sqlite3.Database("./database.sqlite");

db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    login TEXT,
    password TEXT,
    fullname TEXT,
    phone TEXT,
    email TEXT
)`);

db.run(`CREATE TABLE IF NOT EXISTS applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    course TEXT,
    start_date TEXT,
    payment_method TEXT,
    status TEXT,
    review TEXT
)`);

app.post("/register", (req, res) => {
  const { login, password, fullname, phone, email } = req.body;
  db.run(
    `INSERT INTO users (login, password, fullname, phone, email) VALUES (?, ?, ?, ?, ?)`,
    [login, password, fullname, phone, email],
    function (err) {
      if (err) res.json({ ok: false });
      else res.json({ ok: true });
    },
  );
});

app.post("/login", (req, res) => {
  const { login, password } = req.body;
  db.get(
    `SELECT * FROM users WHERE login = ? AND password = ?`,
    [login, password],
    (err, user) => {
      if (user) {
        req.session.userId = user.id;
        req.session.isAdmin = login === "Admin26" && password === "Demo20";
        res.json({ ok: true, admin: req.session.isAdmin });
      } else {
        res.json({ ok: false });
      }
    },
  );
});

app.get("/myapps", (req, res) => {
  if (!req.session.userId) return res.json({ apps: [] });
  db.all(
    `SELECT * FROM applications WHERE user_id = ?`,
    [req.session.userId],
    (err, apps) => {
      res.json({ apps: apps });
    },
  );
});

app.post("/createapp", (req, res) => {
  const { course, date, payment } = req.body;
  db.run(
    `INSERT INTO applications (user_id, course, start_date, payment_method, status) VALUES (?, ?, ?, ?, 'Новая')`,
    [req.session.userId, course, date, payment],
    () => res.json({ ok: true }),
  );
});

app.post("/addreview", (req, res) => {
  const { id, review } = req.body;
  db.run(`UPDATE applications SET review = ? WHERE id = ?`, [review, id], () =>
    res.json({ ok: true }),
  );
});

app.get("/adminapps", (req, res) => {
  if (!req.session.isAdmin) return res.json({ apps: [] });
  db.all(
    `SELECT a.*, u.fullname, u.login FROM applications a JOIN users u ON a.user_id = u.id`,
    (err, apps) => {
      res.json({ apps: apps });
    },
  );
});

app.put("/updatestatus", (req, res) => {
  const { id, status } = req.body;
  db.run(`UPDATE applications SET status = ? WHERE id = ?`, [status, id], () =>
    res.json({ ok: true }),
  );
});

app.post("/logout", (req, res) => {
  req.session.destroy();
  res.json({ ok: true });
});

app.listen(port, () => {
  console.log("Сервер запущен: http://localhost:3000");
});
