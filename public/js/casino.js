/* Казино: рулетка (3 барабана) + колесо фортуны.
   Все ставки списываются с totalGolda, выигрыши начисляются туда же. */
const Casino = (() => {
  const $ = function (id) { return document.getElementById(id); };

  const SYMBOLS = ['🍒', '🍋', '🔔', '⭐', '💎', '7️⃣'];

  // 16 секторов. RTP колеса ≈ 78%.
  const WHEEL = [0, 0, 0, 0, 0, 0, 0.5, 0.5, 0.5, 1, 1, 1, 1.5, 1.5, 2, 3];
  const COLORS = {
    '0': '#5a1616',
    '0.5': '#5a3a16',
    '1': '#333333',
    '1.5': '#164a5a',
    '2': '#164a2a',
    '3': '#4a4a16'
  };

  let bet = 0;
  let confirmed = false;
  let wheelBusy = false;
  let rouletteBusy = false;
  let wheelRotation = 0;

  function msg(text, cls) {
    const m = $('betMsg');
    m.textContent = text || '';
    m.className = 'msg ' + (cls || '');
  }

  function refreshBalance() {
    const el = $('casinoBalance');
    if (el) el.innerHTML = GoldaIcon.html(20) + ' ' + totalGolda;
  }

  function fmtBet() {
    $('spinRoulette').textContent = 'КРУТИТЬ (−' + bet + ')';
    $('spinWheel').textContent = 'КРУТИТЬ (−' + bet + ')';
  }

  function confirmBet() {
    const v = parseInt($('betInput').value, 10);

    if (!Number.isFinite(v) || v < 1) {
      msg('Введи целую ставку больше 0', 'err');
      return;
    }
    if (v > totalGolda) {
      msg('Недостаточно голды на балансе', 'err');
      return;
    }

    bet = v;
    confirmed = true;
    msg('Ставка принята: ' + v, 'ok');
    $('gameCards').classList.add('enabled');
    fmtBet();
  }

  function checkAfterSpin() {
    if (bet > totalGolda) {
      confirmed = false;
      $('gameCards').classList.remove('enabled');
      msg('Баланс меньше ставки — подтверди новую', 'err');
    }
    fmtBet();
  }

  function openGame(name) {
    if (!confirmed) { msg('Сначала подтверди ставку', 'err'); return; }
    if (bet > totalGolda) {
      confirmed = false;
      $('gameCards').classList.remove('enabled');
      msg('Недостаточно голды', 'err');
      return;
    }

    $('casinoPlayArea').style.display = 'block';
    $('rouletteView').style.display = name === 'roulette' ? 'block' : 'none';
    $('wheelView').style.display = name === 'wheel' ? 'block' : 'none';
    $('rouletteResult').textContent = '';
    $('wheelResult').textContent = '';

    document.querySelectorAll('.game-card').forEach(function (c) {
      c.classList.toggle('selected', c.dataset.game === name);
    });
    fmtBet();
  }

  /* ================= РУЛЕТКА ================= */
  function spinRoulette() {
    if (rouletteBusy) return;
    if (!confirmed) { msg('Подтверди ставку', 'err'); return; }
    if (bet > totalGolda) {
      confirmed = false;
      $('gameCards').classList.remove('enabled');
      msg('Недостаточно голды', 'err');
      return;
    }

    rouletteBusy = true;
    totalGolda -= bet;
    saveData(); refreshBalance(); UI.updateStats();

    $('rouletteResult').textContent = 'Крутим…';

    const results = [0, 0, 0].map(function () {
      return SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
    });

    const reels = [$('reel0'), $('reel1'), $('reel2')];
    const timers = reels.map(function (r) {
      return setInterval(function () {
        r.textContent = SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
      }, 70);
    });

    const stops = [900, 1300, 1700];
    reels.forEach(function (r, i) {
      setTimeout(function () {
        clearInterval(timers[i]);
        r.textContent = results[i];
        r.classList.add('pop');
        setTimeout(function () { r.classList.remove('pop'); }, 300);
      }, stops[i]);
    });

    setTimeout(function () { finishRoulette(results); }, 1850);
  }

  function finishRoulette(results) {
    const counts = {};
    results.forEach(function (s) { counts[s] = (counts[s] || 0) + 1; });

    let max = 0;
    Object.keys(counts).forEach(function (k) { if (counts[k] > max) max = counts[k]; });

    let payout = 0;
    let text;

    if (max === 3) {
      payout = bet * 12;
      text = 'ТРИ В РЯД! Выигрыш: ' + payout;
    } else if (max === 2) {
      payout = Math.floor(bet * 1.3);
      text = 'Два в ряд. Выигрыш: ' + payout;
    } else {
      text = 'Мимо. Ставка сгорела.';
    }

    if (payout > 0) totalGolda += payout;
    saveData(); refreshBalance(); UI.updateStats();

    $('rouletteResult').textContent = text;
    rouletteBusy = false;
    checkAfterSpin();
  }

  /* ================= КОЛЕСО ================= */
  function drawWheel() {
    const cv = $('wheelCanvas');
    if (!cv) return;

    const ctx = cv.getContext('2d');
    const W = cv.width;
    const cx = W / 2;
    const cy = W / 2;
    const R = W / 2 - 4;

    const N = WHEEL.length;
    const seg = (Math.PI * 2) / N;

    for (let i = 0; i < N; i++) {
      const a0 = -Math.PI / 2 + i * seg;
      const a1 = a0 + seg;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, R, a0, a1);
      ctx.closePath();
      ctx.fillStyle = COLORS[String(WHEEL[i])] || '#333';
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a0 + seg / 2);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 16px Arial';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('×' + WHEEL[i], R - 12, 0);
      ctx.restore();
    }

    ctx.beginPath();
    ctx.arc(cx, cy, 20, 0, Math.PI * 2);
    ctx.fillStyle = '#0a0a0a';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#ffd700';
    ctx.stroke();
  }

  function spinWheel() {
    if (wheelBusy) return;
    if (!confirmed) { msg('Подтверди ставку', 'err'); return; }
    if (bet > totalGolda) {
      confirmed = false;
      $('gameCards').classList.remove('enabled');
      msg('Недостаточно голды', 'err');
      return;
    }

    wheelBusy = true;
    totalGolda -= bet;
    saveData(); refreshBalance(); UI.updateStats();

    const idx = Math.floor(Math.random() * WHEEL.length);
    const mult = WHEEL[idx];
    const segDeg = 360 / WHEEL.length;

    // Целевой нормализованный угол: сектор idx должен оказаться под стрелкой сверху.
    const targetNorm = ((-(idx + 0.5) * segDeg) % 360 + 360) % 360;
    const curNorm = ((wheelRotation % 360) + 360) % 360;
    const delta = ((targetNorm - curNorm) % 360 + 360) % 360;

    wheelRotation += 360 * 6 + delta;
    $('wheelCanvas').style.transform = 'rotate(' + wheelRotation + 'deg)';
    $('wheelResult').textContent = 'Крутим…';

    setTimeout(function () { finishWheel(mult); }, 4200);
  }

  function finishWheel(mult) {
    const payout = Math.floor(bet * mult);
    if (payout > 0) totalGolda += payout;

    saveData(); refreshBalance(); UI.updateStats();

    $('wheelResult').textContent = '×' + mult + (payout > 0 ? ' — выигрыш ' + payout : ' — ставка сгорела');
    wheelBusy = false;
    checkAfterSpin();
  }

  /* ================= СБРОС/ИНИТ ================= */
  function reset() {
    bet = 0;
    confirmed = false;
    rouletteBusy = false;
    wheelBusy = false;

    $('betInput').value = '';
    $('gameCards').classList.remove('enabled');
    $('casinoPlayArea').style.display = 'none';
    $('betMsg').textContent = '';
    $('rouletteResult').textContent = '';
    $('wheelResult').textContent = '';

    document.querySelectorAll('.game-card').forEach(function (c) { c.classList.remove('selected'); });
    refreshBalance();
  }

  function init() {
    drawWheel();

    $('betConfirm').addEventListener('click', confirmBet);

    $('betInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') confirmBet();
    });
    $('betInput').addEventListener('input', function (e) {
      e.target.value = e.target.value.replace(/[^\d]/g, '').slice(0, 7);
    });

    document.querySelectorAll('.game-card').forEach(function (c) {
      c.addEventListener('click', function () { openGame(c.dataset.game); });
    });

    $('spinRoulette').addEventListener('click', spinRoulette);
    $('spinWheel').addEventListener('click', spinWheel);
    $('casinoGameBack').addEventListener('click', function () {
      $('casinoPlayArea').style.display = 'none';
    });
  }

  return { init, reset };
})();