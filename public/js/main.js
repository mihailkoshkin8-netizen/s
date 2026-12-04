/* Точка входа: иконка голды → проверка сети → регистрация → запуск игры. */
function applyGoldSlots() {
  document.querySelectorAll('.gold-slot').forEach(function (el) {
    const size = parseInt(el.dataset.size || '20', 10);
    el.innerHTML = GoldaIcon.html(size);
  });
}

function mergeServerPlayer(p) {
  if (!p) return;

  if (typeof p.best === 'number') bestScore = Math.max(bestScore, p.best);
  if (typeof p.bestGolda === 'number') bestGolda = Math.max(bestGolda, p.bestGolda);
  if (typeof p.totalGolda === 'number') totalGolda = Math.max(totalGolda, p.totalGolda);
  if (p.rank) rank = p.rank;

  if (Array.isArray(p.ownedSkins)) {
    p.ownedSkins.forEach(function (id) {
      if (ownedSkins.indexOf(id) === -1) ownedSkins.push(id);
    });
  }

  if (p.currentSkin && ownedSkins.indexOf(p.currentSkin) !== -1) currentSkin = p.currentSkin;

  saveData();

  if (p.banned) UI.showCrash('АККАУНТ ЗАБЛОКИРОВАН СЕРВЕРОМ');
}

function onNetFail() {
  Net.lastOk = false;

  if (mode === MODE.PLAY || mode === MODE.PAUSE) {
    UI.showCrash('СОЕДИНЕНИЕ ПОТЕРЯНО\nСессия прервана');
  } else if (mode === MODE.MENU || mode === MODE.SHOP || mode === MODE.SETTINGS || mode === MODE.CASINO) {
    UI.showOffline('Интернет отключён. Игра недоступна.');
  }
}

async function refreshEvents() {
  const res = await ServerAPI.getEvents();
  if (res && res.ok && Array.isArray(res.events)) {
    res.events.forEach(UI.handleServerEvent);
  }
}

function startPolls() {
  setInterval(async function () {
    if (mode === MODE.CRASH || mode === MODE.OFFLINE) return;

    const res = await ServerAPI.pollCommands(hwid);
    if (res && res.ok && Array.isArray(res.commands)) {
      res.commands.forEach(UI.applyServerCommand);
    }
  }, 20000);

  setInterval(refreshEvents, 60000);

  ServerAPI.subscribe(UI.handleServerEvent);
}

async function boot() {
  UI.showBoot();

  await GoldaIcon.load();
  applyGoldSlots();

  const online = await Net.check();
  Net.lastOk = online;

  if (!online) {
    UI.showOffline('Нет подключения к интернету.');
    return;
  }

  let reg = await ServerAPI.registerPlayer(hwid, deviceId);

  if (!reg.ok && reg.reason === 'hwid_taken') {
    // 6-значный HWID уже занят другим устройством — генерируем новый и повторяем.
    hwid = generateHwid();
    Store.rawSet('hwid', hwid);
    reg = await ServerAPI.registerPlayer(hwid, deviceId);
  }

  if (!reg.ok && !CONFIG.MOCK_SERVER) {
    UI.showOffline('Сервер недоступен. Попробуй позже.');
    return;
  }

  if (reg.ok && reg.player) mergeServerPlayer(reg.player);

  const ver = await ServerAPI.checkVersion();
  if (ver && ver.ok && ver.updateAvailable) {
    UI.announce('Доступно обновление ' + ver.version);
  }

  await refreshEvents();

  gameInit();
  UI.showMenu();

  Net.start(onNetFail);
  startPolls();
}

window.addEventListener('online', function () {
  Net.lastOk = true;
});

document.addEventListener('DOMContentLoaded', function () {
  UI.init();
  boot();
});