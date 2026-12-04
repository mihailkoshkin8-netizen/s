/* Экраны, магазин, настройки, промокоды, обработка серверных команд. */
const UI = (() => {
  const $ = function (id) { return document.getElementById(id); };

  const SCREENS = [
    'bootScreen', 'offlineScreen', 'crashScreen', 'menuScreen',
    'shopScreen', 'settingsScreen', 'casinoScreen', 'pauseScreen', 'overScreen'
  ];

  let shopTab = 'skins';

  function showScreen(el) {
    SCREENS.forEach(function (id) {
      const s = $(id);
      if (s) s.style.display = 'none';
    });
    if (el) el.style.display = 'flex';
  }

  function setHudVisible(v) {
    uiEl.style.display = v ? 'block' : 'none';
    goldaHudEl.style.display = v ? 'block' : 'none';
    kumysEl.style.display = v ? 'block' : 'none';
  }

  function updateStats() {
    $('menuBest').textContent = Math.floor(bestScore);
    $('menuTotalGolda').innerHTML = GoldaIcon.html(30) + ' <span>' + totalGolda + '</span>';

    $('overBest').textContent = Math.floor(bestScore);

    $('shopGolda').innerHTML = GoldaIcon.html(20) + ' Голда: ' + totalGolda;
    $('casinoBalance').innerHTML = GoldaIcon.html(20) + ' ' + totalGolda;

    $('setRank').textContent = rank;
    $('setHwid').textContent = hwid;
    $('setBest').textContent = Math.floor(bestScore);
    $('setGold').textContent = totalGolda;

    const sk = skinById(currentSkin);
    $('setSkin').textContent = sk ? sk.name : currentSkin;
    $('setServer').textContent = CONFIG.MOCK_SERVER
      ? 'mock (локально)'
      : (Net.lastOk ? 'online' : 'offline');
  }

  /* ================= ЭКРАНЫ ================= */
  function showBoot() {
    mode = MODE.BOOT;
    showScreen($('bootScreen'));
    setHudVisible(false);
  }

  function showMenu() {
    mode = MODE.MENU;
    setHudVisible(false);
    pauseBtn.style.display = 'none';
    showScreen($('menuScreen'));
    resetWorld();
    updateStats();
  }

  function startGame() {
    if (!Net.lastOk) {
      showOffline('Нет соединения с интернетом');
      return;
    }

    mode = MODE.PLAY;
    showScreen(null);
    setHudVisible(true);
    pauseBtn.style.display = 'block';

    resetWorld();
    camera.position.set(0, 5, 9);
    camera.lookAt(0, 1.2, 0);
  }

  function endGame() {
    if (mode !== MODE.PLAY) return;

    mode = MODE.OVER;
    pauseBtn.style.display = 'none';
    setHudVisible(false);

    if (score > bestScore) bestScore = Math.floor(score);
    if (golda > bestGolda) bestGolda = golda;

    totalGolda += golda;
    rank = calcRank(totalGolda);
    saveData();

    ServerAPI.saveProgress(hwid, {
      best: Math.floor(bestScore),
      bestGolda: bestGolda,
      totalGolda: totalGolda,
      rank: rank,
      ownedSkins: ownedSkins,
      currentSkin: currentSkin
    });

    showScreen($('overScreen'));
    $('overScore').textContent = Math.floor(score);
    $('overGolda').innerHTML = GoldaIcon.html(34) + ' ' + golda;
    $('overBest').textContent = Math.floor(bestScore);

    updateStats();
  }

  function showOffline(text) {
    if (mode === MODE.PLAY || mode === MODE.PAUSE) {
      showCrash('СОЕДИНЕНИЕ ПОТЕРЯНО\nСессия прервана');
      return;
    }

    mode = MODE.OFFLINE;
    setHudVisible(false);
    pauseBtn.style.display = 'none';
    $('offlineText').textContent = text || 'Для входа в игру нужен интернет.';
    showScreen($('offlineScreen'));
  }

  function showCrash(text) {
    mode = MODE.CRASH;
    setHudVisible(false);
    pauseBtn.style.display = 'none';
    $('crashText').textContent = text || 'Соединение потеряно';
    showScreen($('crashScreen'));
  }

  /* ================= МАГАЗИН ================= */
  function renderShop() {
    const list = $('skinList');
    list.innerHTML = '';

    SKINS.forEach(function (s) {
      const owned = ownedSkins.indexOf(s.id) !== -1;
      const equipped = currentSkin === s.id;

      const card = document.createElement('div');
      card.className = 'skin-card' + (owned ? ' owned' : ' locked');

      let bg = '#e0ac8a';
      if (s.id.indexOf('gold') !== -1) bg = '#ffd700';
      else if (s.id.indexOf('man') !== -1) bg = '#1a1a1a';
      else if (s.id === 'golda') bg = '#6b4a3a';

      card.innerHTML =
        '<div class="preview" style="background:' + bg + '">' + s.preview + '</div>' +
        '<div class="info">' +
          '<div class="name">' + s.name + (equipped ? ' ✅' : '') + '</div>' +
          '<div class="desc">' + s.desc + '</div>' +
          '<div class="price">' + (owned ? (equipped ? 'Надет' : 'Надеть') : GoldaIcon.html(14) + ' ' + s.price) + '</div>' +
        '</div>';

      card.addEventListener('click', function () {
        if (owned) {
          applySkin(s.id);
          renderShop();
          updateStats();
          return;
        }

        if (totalGolda >= s.price) {
          totalGolda -= s.price;
          ownedSkins.push(s.id);
          applySkin(s.id);
          saveData();
          updateStats();
          renderShop();
        } else {
          card.classList.add('shake');
          setTimeout(function () { card.classList.remove('shake'); }, 400);
        }
      });

      list.appendChild(card);
    });

    updateStats();
  }

  function switchTab(name) {
    shopTab = name;

    document.querySelectorAll('.tab').forEach(function (b) {
      b.classList.toggle('active', b.dataset.tab === name);
    });
    document.querySelectorAll('.tab-panel').forEach(function (p) {
      p.style.display = p.id === 'tab-' + name ? 'flex' : 'none';
    });

    if (name === 'skins') renderShop();
    if (name === 'promo') $('promoMsg').textContent = '';
  }

  function showShop() {
    mode = MODE.SHOP;
    setHudVisible(false);
    pauseBtn.style.display = 'none';
    showScreen($('shopScreen'));
    switchTab('skins');
    updateStats();
  }

  function showSettings() {
    mode = MODE.SETTINGS;
    setHudVisible(false);
    pauseBtn.style.display = 'none';
    showScreen($('settingsScreen'));
    updateStats();
  }

  function showCasino() {
    mode = MODE.CASINO;
    setHudVisible(false);
    pauseBtn.style.display = 'none';
    showScreen($('casinoScreen'));
    Casino.reset();
    updateStats();
  }

  /* ================= ПРОМОКОДЫ ================= */
  async function applyPromo() {
    const code = $('promoInput').value.trim().toUpperCase();
    const out = $('promoMsg');

    if (!code) {
      out.textContent = 'Введи промокод';
      out.className = 'msg err';
      return;
    }

    out.textContent = 'Проверка…';
    out.className = 'msg';

    const res = await ServerAPI.claimPromo(hwid, code);

    if (res.ok) {
      const amount = res.amount || 0;
      totalGolda += amount;
      saveData();
      updateStats();
      out.textContent = 'Промокод активирован: +' + amount + ' голды';
      out.className = 'msg ok';
      return;
    }

    if (res.reason === 'invalid') {
      out.textContent = 'Неверный промокод';
    } else if (res.reason === 'used') {
      out.textContent = 'Этот промокод уже использован';
    } else {
      out.textContent = 'Нет соединения с сервером';
    }
    out.className = 'msg err';
  }

  /* ================= СОБЫТИЯ/КОМАНДЫ СЕРВЕРА ================= */
  function announce(text) {
    const bar = $('announceBar');
    if (!bar || !text) return;
    bar.textContent = '📢 ' + text;
    bar.style.display = 'block';
    clearTimeout(announce._t);
    announce._t = setTimeout(function () { bar.style.display = 'none'; }, 8000);
  }

  function applyServerCommand(cmd) {
    if (!cmd || !cmd.type) return;

    if (cmd.type === 'give_gold') {
      totalGolda += Math.max(0, parseInt(cmd.amount || 0, 10));
      saveData(); updateStats();
      announce('Начислено ' + (cmd.amount || 0) + ' голды');
    } else if (cmd.type === 'set_rank') {
      rank = String(cmd.rank || rank);
      Store.rawSet('rank', rank);
      updateStats();
    } else if (cmd.type === 'reset_progress') {
      totalGolda = 0;
      bestScore = 0;
      bestGolda = 0;
      ownedSkins = ['default', 'golda'];
      currentSkin = 'default';
      applySkin('default');
      saveData(); updateStats();
      announce('Прогресс сброшен сервером');
    } else if (cmd.type === 'ban') {
      showCrash('АККАУНТ ЗАБЛОКИРОВАН СЕРВЕРОМ');
    } else if (cmd.type === 'announce') {
      announce(cmd.text);
    }
  }

  function handleServerEvent(ev) {
    if (!ev || !ev.type) return;

    if (ev.type === 'gold_multiplier') {
      setGoldEvent(ev.value || 2, ev.until || (Date.now() + 600000), ev.title || ('Удача ×' + (ev.value || 2)));
    } else if (ev.type === 'event_end') {
      clearGoldEvent();
    } else if (ev.type === 'announce') {
      announce(ev.text);
    } else if (ev.type === 'command') {
      applyServerCommand(ev);
    }
  }

  /* ================= ИНИЦИАЛИЗАЦИЯ ================= */
  function init() {
    pauseBtn.addEventListener('click', togglePause);
    $('btnResume').addEventListener('click', togglePause);
    $('btnQuitToMenu').addEventListener('click', function () {
      pauseScreen.style.display = 'none';
      showMenu();
    });

    $('btnPlay').addEventListener('click', startGame);
    $('btnRetry').addEventListener('click', startGame);
    $('btnMenu').addEventListener('click', showMenu);

    $('btnShop').addEventListener('click', showShop);
    $('btnShopBack').addEventListener('click', showMenu);

    $('btnSettings').addEventListener('click', showSettings);
    $('btnSettingsBack').addEventListener('click', showMenu);

    $('btnCasino').addEventListener('click', showCasino);
    $('btnCasinoBack').addEventListener('click', showMenu);

    document.querySelectorAll('.tab').forEach(function (b) {
      b.addEventListener('click', function () { switchTab(b.dataset.tab); });
    });

    $('promoApply').addEventListener('click', applyPromo);
    $('promoInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') applyPromo();
    });

    $('btnOfflineRetry').addEventListener('click', function () { location.reload(); });
    $('btnCrashReload').addEventListener('click', function () { location.reload(); });

    Casino.init();
  }

  return {
    init,
    showBoot,
    showMenu,
    startGame,
    endGame,
    showOffline,
    showCrash,
    showShop,
    showSettings,
    showCasino,
    updateStats,
    renderShop,
    applyServerCommand,
    handleServerEvent,
    announce
  };
})();