/* Загружает assets/golda.jpg, вырезает фон и обрезает по содержимому.
   Результат кэшируется в localStorage как PNG dataURL. */
const GoldaIcon = (() => {
  const CACHE_KEY = 'sr3d_golda_icon_v2';
  let dataUrl = null;

  function processImage(img) {
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) return null;

    const maxSide = 256;
    const scale = Math.min(1, maxSide / Math.max(srcW, srcH));
    const w = Math.max(1, Math.round(srcW * scale));
    const h = Math.max(1, Math.round(srcH * scale));

    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);

    let imageData;
    try {
      imageData = ctx.getImageData(0, 0, w, h);
    } catch (e) {
      // canvas «испачкан» (например file://) — просто вернём null, будет эмодзи
      return null;
    }

    const d = imageData.data;
    const px = (x, y) => {
      const i = (y * w + x) * 4;
      return [d[i], d[i + 1], d[i + 2]];
    };

    // фон = средний цвет четырёх углов
    const corners = [px(0, 0), px(w - 1, 0), px(0, h - 1), px(w - 1, h - 1)];
    let br = 0, bg = 0, bb = 0;
    for (let c = 0; c < corners.length; c++) {
      br += corners[c][0]; bg += corners[c][1]; bb += corners[c][2];
    }
    br /= 4; bg /= 4; bb /= 4;

    const T_HARD = 46;   // ближе — полностью прозрачно
    const T_SOFT = 110;  // дальше — полностью непрозрачно

    let minX = w, minY = h, maxX = -1, maxY = -1;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const dr = d[i] - br;
        const dg = d[i + 1] - bg;
        const db = d[i + 2] - bb;
        const dist = Math.sqrt(dr * dr + dg * dg + db * db);

        let alpha;
        if (dist <= T_HARD) alpha = 0;
        else if (dist >= T_SOFT) alpha = 255;
        else alpha = Math.round(((dist - T_HARD) / (T_SOFT - T_HARD)) * 255);

        d[i + 3] = Math.min(d[i + 3], alpha);

        if (d[i + 3] > 24) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX < 0) return null;
    ctx.putImageData(imageData, 0, 0);

    const pad = 4;
    minX = Math.max(0, minX - pad);
    minY = Math.max(0, minY - pad);
    maxX = Math.min(w - 1, maxX + pad);
    maxY = Math.min(h - 1, maxY + pad);

    const cw = maxX - minX + 1;
    const ch = maxY - minY + 1;

    const OUT = 96;
    const out = document.createElement('canvas');
    out.width = OUT; out.height = OUT;
    const octx = out.getContext('2d');
    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = 'high';

    const s = Math.min((OUT - 4) / cw, (OUT - 4) / ch);
    const dw = cw * s;
    const dh = ch * s;
    octx.drawImage(cv, minX, minY, cw, ch, (OUT - dw) / 2, (OUT - dh) / 2, dw, dh);

    return out.toDataURL('image/png');
  }

  function load() {
    return new Promise(resolve => {
      try {
        const cached = localStorage.getItem(CACHE_KEY);
        if (cached) { dataUrl = cached; resolve(dataUrl); return; }
      } catch (e) {}

      const img = new Image();
      img.onload = () => {
        try {
          const url = processImage(img);
          if (url) {
            dataUrl = url;
            try { localStorage.setItem(CACHE_KEY, url); } catch (e) {}
          }
        } catch (e) { dataUrl = null; }
        resolve(dataUrl);
      };
      img.onerror = () => resolve(null);
      img.src = 'assets/golda.jpg';
    });
  }

  function html(size) {
    const s = size || 20;
    if (dataUrl) {
      return '<img class="gold-icon" src="' + dataUrl + '" style="width:' + s + 'px;height:' + s + 'px" alt="голда">';
    }
    return '<span class="golda-emoji" style="font-size:' + s + 'px">🪙</span>';
  }

  return { load, html, get: () => dataUrl };
})();