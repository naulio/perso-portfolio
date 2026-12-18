/* UCLICKED — v4 : moteur de lignes en relief (Canvas 2D, aucune dépendance).
   Une scène = des filets horizontaux au pas `pitch` ; là où passe le texte, les filets se soulèvent et s’épaississent.
   On dessine en coordonnées de scène ; la vue (zoom + centre) passe par la matrice du contexte :
   bords nets à tout zoom, seules les lignes visibles sont calculées.
   Nouveautés v4 : houle (les filets respirent) et calques de signes (pictogrammes posés dans le même champ de lignes).
   Filets sans fin (aucun bord de page visible), chaleur orange sous le pointeur,
   onde orange au clic, et apparition des lettres pilotée par une fonction amt(x, y) → 0…1 (dépassement permis). */
const TRAME = (() => {
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
  const setFont = (g, f) => { g.font = f.css; if ('fontStretch' in g) g.fontStretch = f.stretch || 'normal'; };

  const mc = document.createElement('canvas').getContext('2d');
  function measure(font, text) {
    setFont(mc, font);
    const m = mc.measureText(text);
    return { w: m.width, asc: m.actualBoundingBoxAscent, desc: m.actualBoundingBoxDescent };
  }

  /* texts : [{ t, x, y }] (x = bord gauche, y = ligne de base). band : [y0, y1] hors duquel les filets s’effacent. */
  function scene({ w, h, pitch, texts, font, band, x0 = 0, y0 = 0 }) {
    const step = Math.max(2, pitch / 5);
    const IW = Math.max(1, Math.ceil(w)), IH = Math.max(1, Math.ceil(h));
    // on ne peint que la zone du texte : ailleurs les filets sont plats, inutile de lire des millions de pixels vides
    const mg = pitch * 2 + 4; let ax = IW, ay = IH, bx = 0, by = 0;
    texts.forEach((t) => { const q = measure(font, t.t), x = t.x - x0, y = t.y - y0; ax = Math.min(ax, x - mg - q.asc * 0.1); bx = Math.max(bx, x + q.w + mg + q.asc * 0.1); ay = Math.min(ay, y - q.asc - mg); by = Math.max(by, y + q.desc + mg); });
    ax = clamp(Math.floor(ax), 0, IW - 1); ay = clamp(Math.floor(ay), 0, IH - 1); bx = clamp(Math.ceil(bx), ax + 1, IW); by = clamp(Math.ceil(by), ay + 1, IH);
    const m = document.createElement('canvas'); m.width = bx - ax; m.height = by - ay;
    const g = m.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; setFont(g, font);
    g.filter = `blur(${(pitch * 0.4).toFixed(1)}px)`;
    texts.forEach((t) => g.fillText(t.t, t.x - x0 - ax, t.y - y0 - ay));
    const data = g.getImageData(0, 0, m.width, m.height).data;
    const cols = Math.ceil(w / step) + 1, rows = [];
    // les rangées restent alignées sur la grille du monde : y = pitch·(k + ½)
    const first = Math.ceil((y0 - pitch / 2) / pitch) * pitch + pitch / 2;
    for (let y = first; y < y0 + h; y += pitch) {
      const yi = clamp(Math.round(y - y0), 0, IH - 1) - ay, row = new Float32Array(cols);
      let any = false;
      if (yi >= 0 && yi < m.height) for (let j = Math.max(0, Math.floor(ax / step) - 1); j < cols; j++) {
        const xi = Math.min(IW - 1, Math.round(j * step)) - ax; if (xi < 0) continue; if (xi >= m.width) break;
        const v = data[(yi * m.width + xi) * 4 + 3] / 255;
        row[j] = v; if (v > 0.02) any = true;
      }
      rows.push({ y, row, any, i: rows.length });
    }
    return { w, h, x0, y0, pitch, step, cols, rows, texts, font, band: band || null };
  }

  /* Un dessin posé dans le champ de lignes d’une scène : box { x, y, s } en coordonnées de scène, paint(g, x, y, s). */
  function layer(sc, box, paint) {
    const pad = sc.pitch * 2, j0 = Math.max(0, Math.floor((box.x - sc.x0 - pad) / sc.step)), j1 = Math.min(sc.cols - 1, Math.ceil((box.x - sc.x0 + box.s + pad) / sc.step));
    const m = document.createElement('canvas'), bx = sc.x0 + j0 * sc.step, by = box.y - pad;
    m.width = Math.max(1, Math.ceil((j1 - j0) * sc.step) + 1); m.height = Math.max(1, Math.ceil(box.s + pad * 2));
    const raw = document.createElement('canvas'); raw.width = m.width; raw.height = m.height; paint(raw.getContext('2d'), box.x - bx, pad, box.s);
    const g = m.getContext('2d', { willReadFrequently: true }); g.filter = `blur(${(sc.pitch * 0.28).toFixed(1)}px)`; g.drawImage(raw, 0, 0);
    const data = g.getImageData(0, 0, m.width, m.height).data, rows = {};
    for (const L of sc.rows) {
      const yi = Math.round(L.y - by); if (yi < 0 || yi >= m.height) continue;
      const d = new Float32Array(j1 - j0 + 1);
      for (let j = 0; j < d.length; j++) d[j] = data[(yi * m.width + Math.min(m.width - 1, Math.round(j * sc.step))) * 4 + 3] / 255;
      rows[L.i] = d;
    }
    return { j0, j1, rows, box };
  }

  function drawer(canvas, maxDpr) {
    const g = canvas.getContext('2d');
    let W = 1, H = 1, dpr = 1;
    const N = 4096, xs = new Float32Array(N), top = new Float32Array(N), bot = new Float32Array(N);
    const out = { dy: 0, w: 0 };

    function size(w, h) {
      dpr = Math.min(maxDpr || 1.5, window.devicePixelRatio || 1); W = w; H = h;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
    }
    /* Une ligne = un polygone (bord haut aller, bord bas retour) : épaisseur et hauteur variables le long de x.
       S (option « coarse », version téléphone) : plages [a, b] de colonnes à calculer finement ; ailleurs, le filet est plat
       et on ne le calcule qu’une colonne sur K. Sans S, toutes les colonnes (site ordinateur, inchangé). */
    function shape(sc, j0, j1, y, f, S, K) {
      let n = 0, si = 0;
      for (let j = j0; n < N;) {
        const x = sc.x0 + j * sc.step; f(j, x);
        xs[n] = x; top[n] = y + out.dy - out.w / 2; bot[n] = y + out.dy + out.w / 2; n++;
        if (j >= j1) break;
        let nj = j + 1;
        if (S && S !== true) {
          while (si < S.length && S[si][1] < j) si++;
          if (!(si < S.length && S[si][0] <= j)) nj = Math.min(j + K, Math.max(j + 1, si < S.length ? S[si][0] : Infinity), j1);
        }
        j = nj;
      }
      if (!n) return;
      g.moveTo(xs[0], top[0]);
      for (let i = 1; i < n; i++) g.lineTo(xs[i], top[i]);
      for (let i = n - 1; i >= 0; i--) g.lineTo(xs[i], bot[i]);
      g.closePath();
    }

    /* view : { z, cx, cy, px?, py? }
       st : { color, accent, bg, hair (opacité des filets), hairPx, thin (0→1 : tout redevient filet),
              amt(x, y) → 0…1+ (apparition des lettres), ptr { x, y, a }, wave { x, y, R, a }, lift, weight,
              swell(x, y) → décalage, layers [{ l, amt(x, y) }],
              infinite (filets prolongés hors de la scène), heat (0…1), noClear,
              coarse (K > 1 : filets plats calculés une colonne sur K), swellInk (la houle ne touche que les lettres) :
              deux options de la version téléphone, sans effet sur le site ordinateur } */
    function render(sc, view, st) {
      const z = view.z, P = sc.pitch;
      g.setTransform(1, 0, 0, 1, 0, 0);
      if (st.bg) { g.globalAlpha = 1; g.fillStyle = st.bg; g.fillRect(0, 0, canvas.width, canvas.height); } else if (!st.noClear) g.clearRect(0, 0, canvas.width, canvas.height);
      // (px, py) : où tombe le centre de la vue dans ce canevas (par défaut, son centre)
      const pxC = view.px ?? W / 2, pyC = view.py ?? H / 2;
      const ox = pxC - z * view.cx, oy = pyC - z * view.cy;
      const vx0 = view.cx - pxC / z - P * 4, vx1 = view.cx + (W - pxC) / z + P * 4;
      const vy0 = view.cy - pyC / z - P * 4, vy1 = view.cy + (H - pyC) / z + P * 4;
      const j0 = clamp(Math.floor((vx0 - sc.x0) / sc.step), 0, sc.cols - 1), j1 = clamp(Math.ceil((vx1 - sc.x0) / sc.step), 0, sc.cols - 1), sx1 = sc.x0 + sc.w;
      const hair = (st.hairPx || 1) / z, thin = st.thin || 0;
      const lift = (st.lift ?? 0.95) * P, weight = (st.weight ?? 0.3) * P;
      const ptr = st.ptr && st.ptr.a > 0.002 ? st.ptr : null, wave = st.wave && st.wave.a > 0.002 ? st.wave : null;
      const sig2 = (P * 4.5) ** 2, amt = st.amt || null, swell = st.swell || null, layers = st.layers && st.layers.length ? st.layers : null, swellInk = !!(swell && st.swellInk);
      const disp = (x, y) => {
        let dy = 0;
        if (ptr) {
          const dx = x - ptr.x, dyy = y - ptr.y, d2 = dx * dx + dyy * dyy;
          if (d2 < sig2 * 9) dy += (dyy >= 0 ? 1 : -1) * P * 1.05 * Math.exp(-d2 / (2 * sig2)) * ptr.a;
        }
        if (wave) {
          const d = Math.hypot(x - wave.x, y - wave.y), u = (d - wave.R) / (P * 5);
          if (u > -3 && u < 3) dy += Math.sin((d - wave.R) / (P * 0.8)) * Math.exp(-u * u) * P * 0.9 * wave.a;
        }
        if (swell && !swellInk) dy += swell(x, y);
        out.dy = dy;
      };
      const bandA = (y) => (sc.band ? smooth(sc.band[0] - P * 3, sc.band[0], y) * (1 - smooth(sc.band[1], sc.band[1] + P * 3, y)) : 1);
      const rowFn = (L) => (j, x) => {
        disp(x, L.y); out.w = hair;
        let m = 0;
        if (L.any && L.row[j] > 0.001) m = smooth(0, 1, L.row[j]) * (amt ? amt(x, L.y) : 1);
        if (layers) for (const q of layers) {
          const d = q.l.rows[L.i]; if (!d || j < q.l.j0 || j > q.l.j1) continue;
          const v = d[j - q.l.j0]; if (v > 0.001) m = Math.max(m, v * q.amt(x, L.y));
        }
        if (m) { m *= 1 - thin; out.dy -= lift * m; out.w += weight * Math.min(1.15, Math.max(0, m)); if (swellInk && m > 0) out.dy += swell(x, L.y) * Math.min(1, m * 3); }
      };
      const K = st.coarse > 1 ? st.coarse | 0 : 0, r3 = 3 * Math.sqrt(sig2);
      const nz = (d, off) => { let a = -1, b = -1; for (let k = 0; k < d.length; k++) if (d[k] > 0.001) { if (a < 0) a = k; b = k; } return a < 0 ? null : [off + a - 1, off + b + 1]; };
      // où le filet n’est pas plat : lettres, dessins, pointeur, anneau de l’onde
      const jx = (x) => (x - sc.x0) / sc.step, wo = wave ? wave.R + P * 10.5 : 0, wi = wave ? Math.max(0, wave.R - P * 10.5) : 0; // au-delà, l’onde déplace de moins d’un dixième de pixel
      const spanOf = (L) => {
        if (!K) return true;
        const S = [];
        if (wave) { const dy = Math.abs(L.y - wave.y); if (dy < wo) { const ho = Math.sqrt(wo * wo - dy * dy); if (dy < wi) { const hi = Math.sqrt(wi * wi - dy * dy); S.push([Math.floor(jx(wave.x - ho)), Math.ceil(jx(wave.x - hi))], [Math.floor(jx(wave.x + hi)), Math.ceil(jx(wave.x + ho))]); } else S.push([Math.floor(jx(wave.x - ho)), Math.ceil(jx(wave.x + ho))]); } }
        if (L.any) { if (L.sp === undefined) L.sp = nz(L.row, 0); if (L.sp) S.push(L.sp); }
        if (layers) for (const q of layers) { const d = q.l.rows[L.i]; if (!d) continue; const c = q.l.sp || (q.l.sp = {}); if (c[L.i] === undefined) c[L.i] = nz(d, q.l.j0); if (c[L.i]) S.push(c[L.i]); }
        if (ptr) { const dy = L.y - ptr.y; if (Math.abs(dy) < r3) { const hx = Math.sqrt(r3 * r3 - dy * dy); S.push([Math.floor((ptr.x - hx - sc.x0) / sc.step), Math.ceil((ptr.x + hx - sc.x0) / sc.step)]); } }
        return S.length > 1 ? S.sort((a, b) => a[0] - b[0]) : S;
      };
      g.setTransform(dpr * z, 0, 0, dpr * z, dpr * ox, dpr * oy);

      // 1) les filets, en encre (les lettres se soulèvent)
      const rows = sc.rows.filter((L) => L.y >= vy0 && L.y <= vy1);
      const passes = [];
      for (const L of rows) {
        const a = (st.hair ?? 1) * bandA(L.y);
        if (a <= 0.004) continue;
        passes.push([L, a, spanOf(L)]);
      }
      g.fillStyle = st.color;
      // regroupe par opacité (la plupart des rangées ont la même) : moins d’appels de remplissage
      let cur = -1;
      for (const [L, a, S] of passes) {
        const al = Math.round(Math.min(1, a) * 50) / 50;
        if (al !== cur) { if (cur >= 0) g.fill(); g.beginPath(); g.globalAlpha = al; cur = al; }
        shape(sc, j0, j1, L.y, rowFn(L), S, K);
        if (st.infinite) {
          // prolongement des filets hors de la scène : plan blanc « sans bord »
          if (vx0 < sc.x0) g.rect(vx0, L.y - hair / 2, sc.x0 - vx0, hair);
          if (vx1 > sx1) g.rect(sx1, L.y - hair / 2, vx1 - sx1, hair);
        }
      }
      if (cur >= 0) g.fill();

      // 2) touches d’orange : chaleur sous le pointeur, anneau de l’onde
      const tint = (cx, cy, r0, r1, a, rowsIn) => {
        if (r1 <= 0) return;
        const gr = g.createRadialGradient(cx, cy, r0, cx, cy, r1);
        if (r0 > 0) { gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, st.accent); gr.addColorStop(1, 'rgba(0,0,0,0)'); }
        else { gr.addColorStop(0, st.accent); gr.addColorStop(1, 'rgba(0,0,0,0)'); }
        g.fillStyle = gr; g.globalAlpha = a; g.beginPath();
        for (const [L, , S] of rowsIn) shape(sc, j0, j1, L.y, rowFn(L), S, K);
        g.fill();
      };
      if (st.accent && ptr && (st.heat ?? 1) > 0) {
        const R = P * 11;
        tint(ptr.x, ptr.y, 0, R, ptr.a * (st.heat ?? 1), passes.filter(([L]) => Math.abs(L.y - ptr.y) < R));
      }
      if (st.accent && wave && wave.a > 0.02) {
        const w0 = Math.max(0, wave.R - P * 7), w1 = wave.R + P * 7;
        tint(wave.x, wave.y, w0, w1, Math.min(1, wave.a * 1.4), passes.filter(([L]) => Math.abs(L.y - wave.y) < w1));
      }
      g.globalAlpha = 1;
    }
    return { size, render, get W() { return W; }, get H() { return H; } };
  }

  return { scene, layer, drawer, measure, smooth, clamp };
})();
