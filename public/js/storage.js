/* localStorage-обёртка, HWID, устройство, ранги. */
const Store = {
  P: 'sr3d_',
  get(key, def) {
    try {
      const raw = localStorage.getItem(this.P + key);
      return raw === null ? def : JSON.parse(raw);
    } catch (e) { return def; }
  },
  set(key, val) {
    try { localStorage.setItem(this.P + key, JSON.stringify(val)); } catch (e) {}
  },
  rawGet(key, def) {
    const v = localStorage.getItem(this.P + key);
    return v === null ? def : v;
  },
  rawSet(key, val) {
    try { localStorage.setItem(this.P + key, val); } catch (e) {}
  }
};

/* Уникальный идентификатор устройства (нужен, чтобы HWID не «переезжал» на другое устройство). */
let deviceId = Store.rawGet('device', null);
if (!deviceId) {
  deviceId = 'd' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  Store.rawSet('device', deviceId);
}

/* Ранги. Сервер может переопределить ранг игрока командой set_rank. */
const RANKS = [
  [0,     'Новичок'],
  [100,   'Бегун'],
  [500,   'Голда-искатель'],
  [2000,  'Ветеран улиц'],
  [5000,  'Мастер голды'],
  [15000, 'Легенда 6учи']
];

function calcRank(totalGolda) {
  let rank = RANKS[0][1];
  for (let i = 0; i < RANKS.length; i++) {
    if (totalGolda >= RANKS[i][0]) rank = RANKS[i][1];
  }
  return rank;
}

function generateHwid() {
  return String(Math.floor(100000 + Math.random() * 900000));
}