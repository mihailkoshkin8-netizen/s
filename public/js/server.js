/* Клиент API сервера.
   MOCK_SERVER = true — всё локально, реальные запросы не уходят.
   MOCK_SERVER = false — запросы к CONFIG.SERVER_URL (см. server/index.js). */
const ServerAPI = (() => {
  let ws = null;
  let wsHandlers = [];

  function base() {
    return CONFIG.SERVER_URL.replace(/\/$/, '');
  }

  async function request(path, opts) {
    const o = opts || {};
    try {
      const ctrl = new AbortController();
      const to = setTimeout(() => ctrl.abort(), CONFIG.PING_TIMEOUT);
      const res = await fetch(base() + path, {
        method: o.method || 'GET',
        signal: ctrl.signal,
        cache: 'no-store',
        headers: Object.assign({ 'Content-Type': 'application/json' }, o.headers || {}),
        body: o.body
      });
      clearTimeout(to);

      if (!res.ok) {
        if (res.status === 404) return { ok: false, reason: 'not_found' };
        if (res.status === 409) return { ok: false, reason: 'hwid_taken' };
        return { ok: false, reason: 'http_' + res.status };
      }
      return await res.json();
    } catch (e) {
      return { ok: false, reason: 'network' };
    }
  }

  function mock(fn, delay) {
    return new Promise(resolve => setTimeout(() => resolve(fn()), delay || 180));
  }

  /* Регистрация игрока по HWID. deviceId защищает от коллизии 6-значного номера. */
  async function registerPlayer(hwid, deviceId) {
    if (CONFIG.MOCK_SERVER) {
      return mock(() => ({ ok: true, player: { hwid: hwid } }));
    }
    return request('/api/player', {
      method: 'POST',
      body: JSON.stringify({ hwid: hwid, deviceId: deviceId, version: CONFIG.CLIENT_VERSION })
    });
  }

  async function getPlayer(hwid) {
    if (CONFIG.MOCK_SERVER) return mock(() => ({ ok: true, player: { hwid: hwid } }));
    return request('/api/player/' + encodeURIComponent(hwid));
  }

  async function saveProgress(hwid, data) {
    if (CONFIG.MOCK_SERVER) return { ok: true };
    return request('/api/player/' + encodeURIComponent(hwid) + '/progress', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async function checkVersion() {
    if (CONFIG.MOCK_SERVER) {
      return mock(() => ({
        ok: true,
        version: CONFIG.CLIENT_VERSION,
        minVersion: CONFIG.CLIENT_VERSION,
        notes: '',
        updateAvailable: false
      }));
    }
    return request('/api/version?v=' + encodeURIComponent(CONFIG.CLIENT_VERSION));
  }

  async function getEvents() {
    if (CONFIG.MOCK_SERVER) {
      const events = CONFIG.MOCK_EVENTS
        ? [{ type: 'gold_multiplier', value: 2, until: Date.now() + 10 * 60 * 1000, title: 'Удача ×2 голды' }]
        : [];
      return mock(() => ({ ok: true, events: events }));
    }
    return request('/api/events');
  }

  async function pollCommands(hwid) {
    if (CONFIG.MOCK_SERVER) return mock(() => ({ ok: true, commands: [] }), 80);
    return request('/api/commands/' + encodeURIComponent(hwid));
  }

  async function claimPromo(hwid, code) {
    if (CONFIG.MOCK_SERVER) {
      // По ТЗ: пока сервер промокодов не подключён — «нет соединения с сервером».
      return mock(() => ({ ok: false, reason: 'no_connection' }), 400);
    }
    return request('/api/promo', {
      method: 'POST',
      body: JSON.stringify({ hwid: hwid, code: code })
    });
  }

  /* Подписка на события сервера через WebSocket (реальный режим). */
  function subscribe(handler) {
    wsHandlers.push(handler);
    if (CONFIG.MOCK_SERVER || ws) return;

    try {
      const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
      const host = base().replace(/^https?:\/\//, '');
      ws = new WebSocket(proto + '//' + host + '/ws');
      ws.onmessage = ev => {
        let msg;
        try { msg = JSON.parse(ev.data); } catch (e) { return; }
        wsHandlers.forEach(h => { try { h(msg); } catch (e) {} });
      };
      ws.onclose = () => {
        ws = null;
        setTimeout(() => subscribe(function () {}), 5000);
      };
    } catch (e) {
      ws = null;
    }
  }

  return {
    registerPlayer,
    getPlayer,
    saveProgress,
    checkVersion,
    getEvents,
    pollCommands,
    claimPromo,
    subscribe
  };
})();