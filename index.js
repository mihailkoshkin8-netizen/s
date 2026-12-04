'use strict';

const express = require('express');
const fs = require('fs');
const path = require('path');
const http = require('http');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'change-me-in-secrets';
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const PUBLIC_DIR = path.join(__dirname, 'public');

fs.mkdirSync(DATA_DIR, { recursive: true });

/* ================= ХРАНИЛИЩЕ ================= */
function readJson(name, def) {
  try {
    return JSON.parse(fs.readFileSync(path.join(DATA_DIR, name), 'utf8'));
  } catch (e) {
    return def;
  }
}

function writeJson(name, obj) {
  fs.writeFileSync(path.join(DATA_DIR, name), JSON.stringify(obj, null, 2));
}

const db = {
  players: readJson('players.json', {}),
  promos: readJson('promos.json', {
    GOLDA100: { amount: 100, maxUses: 100, used: [] },
    WELCOME:  { amount: 50,  maxUses: 1000, used: [] }
  }),
  commands: readJson('commands.json', {}),
  events: readJson('events.json', []),
  version: readJson('version.json', {
    version: '2.0.0',
    minVersion: '2.0.0',
    notes: 'События, ранги, админ-API'
  })
};

function savePlayers()  { writeJson('players.json', db.players); }
function savePromos()   { writeJson('promos.json', db.promos); }
function saveCommands() { writeJson('commands.json', db.commands); }
function saveEvents()   { writeJson('events.json', db.events); }

/* ================= HTTP ================= */
const app = express();
app.use(express.json({ limit: '2mb' }));

app.use(function (req, res, next) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Admin-Token');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// Статика игры — для OTA-обновлений через WebView.
app.use(express.static(PUBLIC_DIR));

function now() { return Date.now(); }

function requireAdmin(req, res) {
  if (req.headers['x-admin-token'] !== ADMIN_TOKEN) {
    res.status(401).json({ ok: false, reason: 'unauthorized' });
    return false;
  }
  return true;
}

/* ---------- служебные ---------- */
app.get('/api/ping', function (req, res) {
  res.json({ ok: true, time: now() });
});

app.get('/api/version', function (req, res) {
  res.json({
    ok: true,
    version: db.version.version,
    minVersion: db.version.minVersion,
    notes: db.version.notes,
    updateAvailable: String(req.query.v || '') !== String(db.version.version)
  });
});

/* ================= ИГРОКИ ================= */
app.post('/api/player', function (req, res) {
  const hwid = String(req.body.hwid || '');
  const deviceId = String(req.body.deviceId || '');

  if (!/^\d{6}$/.test(hwid)) {
    return res.status(400).json({ ok: false, reason: 'bad_hwid' });
  }

  const existing = db.players[hwid];

  if (existing) {
    if (deviceId && existing.deviceId && existing.deviceId !== deviceId) {
      return res.status(409).json({ ok: false, reason: 'hwid_taken' });
    }
    existing.lastSeen = now();
    savePlayers();
    return res.json({ ok: true, player: existing });
  }

  const player = {
    hwid: hwid,
    deviceId: deviceId,
    best: 0,
    bestGolda: 0,
    totalGolda: 0,
    rank: 'player',
    ownedSkins: ['default', 'golda'],
    currentSkin: 'default',
    banned: false,
    banUntil: 0,
    banReason: '',
    created: now(),
    lastSeen: now()
  };

  db.players[hwid] = player;
  savePlayers();

  res.json({ ok: true, player: player });
});

app.get('/api/player/:hwid', function (req, res) {
  const p = db.players[req.params.hwid];
  if (!p) return res.status(404).json({ ok: false, reason: 'not_found' });
  res.json({ ok: true, player: p });
});

app.post('/api/player/:hwid/progress', function (req, res) {
  const p = db.players[req.params.hwid];
  if (!p) return res.status(404).json({ ok: false, reason: 'not_found' });

  if (p.banned && p.banUntil > now()) {
    return res.status(403).json({ ok: false, reason: 'banned', banUntil: p.banUntil, banReason: p.banReason });
  }

  const b = req.body || {};

  if (typeof b.best === 'number') p.best = Math.max(p.best, b.best);
  if (typeof b.bestGolda === 'number') p.bestGolda = Math.max(p.bestGolda, b.bestGolda);
  if (typeof b.totalGolda === 'number') p.totalGolda = Math.max(p.totalGolda, b.totalGolda);
  if (b.rank) p.rank = String(b.rank);
  if (Array.isArray(b.ownedSkins)) p.ownedSkins = b.ownedSkins;
  if (b.currentSkin) p.currentSkin = String(b.currentSkin);

  p.lastSeen = now();
  savePlayers();

  res.json({ ok: true, player: p });
});

/* ---------- события ---------- */
app.get('/api/events', function (req, res) {
  const active = db.events.filter(function (e) {
    return !e.until || e.until > now();
  });
  res.json({ ok: true, events: active });
});

/* ---------- команды ---------- */
app.get('/api/commands/:hwid', function (req, res) {
  const hwid = req.params.hwid;
  const list = db.commands[hwid] || [];

  if (list.length) {
    db.commands[hwid] = [];
    saveCommands();
  }

  res.json({ ok: true, commands: list });
});

/* ---------- промокоды ---------- */
app.post('/api/promo', function (req, res) {
  const hwid = String(req.body.hwid || '');
  const code = String(req.body.code || '').toUpperCase();

  const player = db.players[hwid];
  if (!player) return res.status(404).json({ ok: false, reason: 'not_found' });

  const promo = db.promos[code];
  if (!promo) return res.json({ ok: false, reason: 'invalid' });

  if (promo.used.indexOf(hwid) !== -1) {
    return res.json({ ok: false, reason: 'used' });
  }

  if (promo.used.length >= promo.maxUses) {
    return res.json({ ok: false, reason: 'exhausted' });
  }

  promo.used.push(hwid);
  player.totalGolda += promo.amount;
  savePromos();
  savePlayers();

  res.json({ ok: true, amount: promo.amount, totalGolda: player.totalGolda });
});

/* ================= АДМИН-API ================= */
app.get('/api/admin/players', function (req, res) {
  if (!requireAdmin(req, res)) return;
  res.json({ ok: true, players: db.players });
});

app.post('/api/admin/command', function (req, res) {
  if (!requireAdmin(req, res)) return;

  const hwid = String(req.body.hwid || '');
  const cmd = req.body.command;

  if (!cmd || !cmd.type) {
    return res.status(400).json({ ok: false, reason: 'bad_command' });
  }

  if (!db.commands[hwid]) db.commands[hwid] = [];
  db.commands[hwid].push(cmd);
  saveCommands();

  broadcast({ type: 'command', hwid: hwid, command: cmd });

  res.json({ ok: true });
});

app.post('/api/admin/event', function (req, res) {
  if (!requireAdmin(req, res)) return;

  const ev = req.body.event;
  if (!ev || !ev.type) {
    return res.status(400).json({ ok: false, reason: 'bad_event' });
  }

  if (ev.until && ev.until < now()) ev.until = now() + 10 * 60 * 1000;
  if (!ev.until) ev.until = now() + 10 * 60 * 1000;

  db.events.push(ev);
  db.events = db.events.filter(function (e) { return !e.until || e.until > now(); });
  saveEvents();

  broadcast(ev);

  res.json({ ok: true, event: ev });
});

app.post('/api/admin/event/end', function (req, res) {
  if (!requireAdmin(req, res)) return;

  db.events = [];
  saveEvents();
  broadcast({ type: 'event_end' });

  res.json({ ok: true });
});

app.post('/api/admin/promo', function (req, res) {
  if (!requireAdmin(req, res)) return;

  const code = String(req.body.code || '').toUpperCase();
  const amount = parseInt(req.body.amount || 0, 10);

  if (!code || amount <= 0) {
    return res.status(400).json({ ok: false, reason: 'bad_promo' });
  }

  db.promos[code] = {
    amount: amount,
    maxUses: parseInt(req.body.maxUses || 100, 10),
    used: []
  };
  savePromos();

  res.json({ ok: true });
});

/* ================= WEBSOCKET ================= */
const server = http.createServer(app);
const wss = new WebSocketServer({ server: server, path: '/ws' });

function broadcast(obj) {
  const data = JSON.stringify(obj);
  wss.clients.forEach(function (c) {
    if (c.readyState === 1) c.send(data);
  });
}

wss.on('connection', function (ws) {
  const active = db.events.filter(function (e) { return !e.until || e.until > now(); });
  active.forEach(function (ev) {
    ws.send(JSON.stringify(ev));
  });
});

server.listen(PORT, '0.0.0.0', function () {
  console.log('SR3D Netrun server on port ' + PORT);
  console.log('Data dir: ' + DATA_DIR);
});