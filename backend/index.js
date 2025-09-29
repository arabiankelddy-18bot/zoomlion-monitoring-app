require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Low } = require('lowdb');
const { JSONFile } = require('lowdb/node');
const { nanoid } = require('nanoid');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret';

app.use(cors());
app.use(express.json());

// lowdb setup
const file = path.join(__dirname, 'db.json');
const adapter = new JSONFile(file);
const db = new Low(adapter);

async function initDB() {
  await db.read();
  db.data ||= { users: [], trips: [] };
  await db.write();
}
initDB();

// auth middleware
async function authMiddleware(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth) return res.status(401).json({ message: 'Missing auth header' });
  const token = auth.split(' ')[1];
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    await db.read();
    const user = db.data.users.find(u => u.id === payload.id);
    if (!user) return res.status(401).json({ message: 'User not found' });
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid token' });
  }
}

// role guard
function requireRole(role) {
  return (req, res, next) => {
    if (!req.user || (Array.isArray(role) ? !role.includes(req.user.role) : req.user.role !== role)) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    next();
  };
}

// routes

// health
app.get('/api/health', (req, res) => res.json({ ok: true }));

// login for manager/operator
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  await db.read();
  const user = db.data.users.find(u => u.email.toLowerCase() === (email || '').toLowerCase());
  if (!user) return res.status(401).json({ message: 'Invalid credentials' });
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return res.status(401).json({ message: 'Invalid credentials' });
  const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '8h' });
  res.json({ token, user: { id: user.id, role: user.role, email: user.email, name: user.name, washingBay: user.washingBay } });
});

// public driver trip entry
app.post('/api/trips', async (req, res) => {
  const { driverName, carType, plate, washingBay } = req.body;
  if (!driverName || !carType || !plate || !washingBay) {
    return res.status(400).json({ message: 'Missing fields' });
  }
  await db.read();
  const trip = {
    id: nanoid(),
    driverName,
    carType,
    plate,
    washingBay,
    departureAt: new Date().toISOString(),
    arrivalAt: null,
    serviceType: null,
    priceCharged: null,
    completed: false
  };
  db.data.trips.push(trip);
  await db.write();
  res.json({ trip });
});

// operator: list trips for their bay (pending/completed)
app.get('/api/operator/trips', authMiddleware, requireRole('operator'), async (req, res) => {
  await db.read();
  const bay = req.user.washingBay;
  const trips = db.data.trips.filter(t => t.washingBay === bay);
  res.json({ trips });
});

// operator: update trip (arrival, service, price, complete)
app.put('/api/operator/trips/:id', authMiddleware, requireRole('operator'), async (req, res) => {
  const { id } = req.params;
  const { arrivalAt, serviceType, priceCharged, completed } = req.body;
  await db.read();
  const trip = db.data.trips.find(t => t.id === id && t.washingBay === req.user.washingBay);
  if (!trip) return res.status(404).json({ message: 'Trip not found for this washing bay' });
  if (arrivalAt) trip.arrivalAt = arrivalAt;
  if (serviceType) trip.serviceType = serviceType;
  if (typeof priceCharged !== 'undefined') trip.priceCharged = priceCharged;
  if (typeof completed !== 'undefined') trip.completed = completed;
  await db.write();
  res.json({ trip });
});

// manager: all trips with filters and summary
app.get('/api/manager/trips', authMiddleware, requireRole('manager'), async (req, res) => {
  // optional query params: from, to, washingBay
  const { from, to, washingBay } = req.query;
  await db.read();
  let trips = db.data.trips.slice().reverse(); // newest first
  if (washingBay) trips = trips.filter(t => t.washingBay === washingBay);
  if (from) trips = trips.filter(t => new Date(t.departureAt) >= new Date(from));
  if (to) trips = trips.filter(t => new Date(t.departureAt) <= new Date(to));
  res.json({ trips });
});

// manager: summary (totals)
app.get('/api/manager/summary', authMiddleware, requireRole('manager'), async (req, res) => {
  await db.read();
  const trips = db.data.trips;
  const totalTrips = trips.length;
  const completedTrips = trips.filter(t => t.completed).length;
  const revenue = trips.reduce((s, t) => s + (Number(t.priceCharged) || 0), 0);
  // revenue by bay
  const revenueByBay = {};
  trips.forEach(t => {
    revenueByBay[t.washingBay] = (revenueByBay[t.washingBay] || 0) + (Number(t.priceCharged) || 0);
  });
  res.json({ totalTrips, completedTrips, revenue, revenueByBay });
});

// simple endpoint to list washing bays (unique from users)
app.get('/api/washing-bays', async (req, res) => {
  await db.read();
  const bays = db.data.users.filter(u => u.role === 'operator').map(u => u.washingBay).filter(Boolean);
  const unique = Array.from(new Set(bays));
  res.json({ washingBays: unique });
});

// start server
app.listen(PORT, () => {
  console.log(`Zoomlion monitor backend running on http://localhost:${PORT}`);
});
