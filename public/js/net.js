/* Проверка интернета + heartbeat. MOCK_SERVER доверяет navigator.onLine. */
const Net = (() => {
  let timer = null;
  let failCallback = null;
  let offlineListenerAdded = false;

  Net.lastOk = false;

  async function pingServer() {
    try {
      const ctrl = new AbortController();
      const to = setTimeout(() => ctrl.abort(), CONFIG.PING_TIMEOUT);
      const res = await fetch(CONFIG.SERVER_URL.replace(/\/$/, '') + '/api/ping', {
        signal: ctrl.signal,
        cache: 'no-store'
      });
      clearTimeout(to);
      return res.ok;
    } catch (e) {
      return false;
    }
  }

  async function check() {
    if (!navigator.onLine) return false;
    if (CONFIG.MOCK_SERVER || !CONFIG.REQUIRE_ONLINE) return true;
    return await pingServer();
  }

  function triggerFail() {
    if (typeof failCallback === 'function') failCallback();
  }

  function onOffline() {
    Net.lastOk = false;
    triggerFail();
  }

  async function tick() {
    const ok = await check();
    Net.lastOk = ok;
    if (!ok) triggerFail();
  }

  function start(onFail) {
    failCallback = onFail;
    if (!offlineListenerAdded) {
      window.addEventListener('offline', onOffline);
      offlineListenerAdded = true;
    }
    if (timer) clearInterval(timer);
    timer = setInterval(tick, CONFIG.PING_INTERVAL);
  }

  function stop() {
    if (timer) { clearInterval(timer); timer = null; }
  }

  return { check, start, stop };
})();