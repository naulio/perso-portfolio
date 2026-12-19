/* UCLICKED — v8 : les Signes, tracés par la carte graphique (lignes.js). Six redessinés après le vote v4 : formes massives, pleins et vides francs, plus de demi-teintes.
   Un vocabulaire de pictogrammes dessinés à la main dans une boîte 100 × 100 (hauteur = opacité), puis rendus
   par la même trame de lignes que le titre : là où il y a du dessin, les lignes se soulèvent et s’épaississent.
   `relief()` sait aussi transformer un dessin en un autre : la composition se casse en segments et se recompose. */
const SIGNES = (() => {
  const { clamp, smooth } = TRAME;

  /* petite trousse de dessin : add = pose une forme à la hauteur a, set = remplace ce qu’il y a dessous, cut = creuse */
  function kit(g) {
    const P = (f) => { g.beginPath(); f(g); };
    const add = (f, a = 1) => { g.globalCompositeOperation = 'source-over'; g.globalAlpha = a; P(f); g.fill(); g.globalAlpha = 1; };
    const cut = (f) => { g.globalCompositeOperation = 'destination-out'; P(f); g.fill(); g.globalCompositeOperation = 'source-over'; };
    const set = (f, a = 1) => { cut(f); add(f, a); };
    const line = (pts, w, a = 1, cap = 'round') => { g.globalAlpha = a; g.lineWidth = w; g.lineCap = cap; g.lineJoin = 'round'; P(() => pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))); g.stroke(); g.globalAlpha = 1; };
    const curve = (f, w, a = 1) => { g.globalAlpha = a; g.lineWidth = w; g.lineCap = 'round'; P(f); g.stroke(); g.globalAlpha = 1; };
    const rr = (x, y, w, h, r = 0) => (c) => c.roundRect(x, y, w, h, r);
    const poly = (...p) => (c) => { p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
    const circ = (x, y, r) => (c) => c.arc(x, y, r, 0, Math.PI * 2);
    return { g, add, cut, set, line, curve, rr, poly, circ };
  }

  const D = {
    clic: { n: 'Clic', f: ({ g, add }) => { g.save(); g.translate(20, 5); g.scale(3.05, 3.05); add((c) => { c.moveTo(2, 1); c.lineTo(2, 25); c.lineTo(8, 19.2); c.lineTo(12.4, 29.6); c.lineTo(16.6, 27.8); c.lineTo(12.2, 17.6); c.lineTo(20.4, 17.2); c.closePath(); }); g.restore(); } },
    vitrine: { n: 'Vitrine', f: ({ add, cut, rr, circ, poly }) => {
      add(poly([15, 8], [85, 8], [97, 34], [3, 34])); for (let i = 0; i < 4; i++) add((c) => c.arc(14.75 + i * 23.5, 34, 11.75, 0, Math.PI)); // le store
      for (let i = 1; i < 4; i++) cut(rr(1.4 + i * 23.5, 33, 3.2, 14, 1.6));
      add(rr(10, 52, 9, 42, 1)); add(rr(81, 52, 9, 42, 1)); add(rr(10, 85, 46, 9, 1)); add(rr(56, 52, 28, 42, 1)); cut(circ(64, 74, 3.6)); cut(rr(53, 52, 4, 33)); // la vitrine, la porte
    } },
    rouleau: { n: 'Rouleau', f: ({ add, line, rr }) => { add(rr(8, 10, 68, 27, 5)); line([[76, 23], [90, 23], [90, 48], [44, 48], [44, 58]], 6, 0.75); add(rr(36.5, 56, 15, 36, 5)); } },
    agenda: { n: 'Agenda', f: ({ add, cut, line, rr }) => {
      add(rr(8, 14, 84, 80, 8)); cut(rr(17, 41, 66, 44, 2)); [27, 65].forEach((x) => { cut(rr(x - 4, 3, 16, 25, 6)); add(rr(x, 4, 8, 20, 4)); });
      line([[32, 62], [45, 75], [69, 50]], 11); // réservé
    } },
    carte: { n: 'Carte', f: ({ add, cut, rr }) => { add(rr(3, 18, 94, 66, 9)); cut(rr(0, 33, 100, 12)); cut(rr(13, 57, 24, 17, 4)); add(rr(18, 62, 14, 7, 2)); cut(rr(56, 64, 30, 7, 3)); } },
    equerre: { n: 'Équerre', f: ({ add, cut, poly, rr }) => { add(poly([10, 8], [94, 92], [10, 92]), 0.9); cut(poly([26, 46], [56, 76], [26, 76])); for (let i = 0; i < 8; i++) cut(rr(17 + i * 8.6, i % 2 ? 87 : 84, 2.4, i % 2 ? 6 : 9)); } },
    loupe: { n: 'Loupe', f: ({ add, cut, set, line, circ }) => { line([[64, 64], [89, 89]], 15); add(circ(41, 41, 35)); cut(circ(41, 41, 23)); set(circ(41, 41, 23), 0.16); add(circ(33, 33, 6), 0.7); } },
    cle: { n: 'Clé', f: ({ g, add, cut, line, circ }) => { line([[27, 73], [68, 32]], 15, 0.85); add(circ(72, 28, 22)); g.save(); g.translate(72, 28); g.rotate(-Math.PI / 4); cut((c) => c.rect(-1, -8, 30, 16)); g.restore(); add(circ(24, 76, 17)); cut(circ(24, 76, 7)); } },
    enveloppe: { n: 'Enveloppe', f: ({ add, cut, line, poly, rr }) => { add(rr(7, 20, 86, 60, 4), 0.5); cut(poly([7, 18], [93, 18], [50, 56])); add(poly([13, 20], [87, 20], [50, 50]), 1); line([[10, 77], [38, 50]], 3.4, 0.7); line([[90, 77], [62, 50]], 3.4, 0.7); } },
    tasse: { n: 'Tasse', f: ({ add, cut, curve, rr, circ }) => {
      add(circ(72, 54, 15), 0.8); cut(circ(72, 54, 7.5)); add((c) => { c.moveTo(14, 38); c.lineTo(70, 38); c.lineTo(70, 58); c.quadraticCurveTo(70, 82, 48, 82); c.lineTo(36, 82); c.quadraticCurveTo(14, 82, 14, 58); c.closePath(); });
      add(rr(8, 87, 70, 7, 3.5), 0.7); [30, 50].forEach((x) => curve((c) => { c.moveTo(x, 30); c.bezierCurveTo(x - 9, 22, x + 9, 15, x, 6); }, 5, 0.75));
    } },
    devis: { n: 'Devis', f: ({ add, cut, poly, rr }) => {
      add(poly([14, 3], [58, 3], [58, 32], [87, 32], [87, 97], [14, 97])); add(poly([65, 4], [86, 25], [65, 25])); // la feuille, le coin plié
      cut(rr(24, 18, 22, 9, 2)); [43, 60].forEach((y) => cut(rr(24, y, 53, 9, 2))); cut(rr(24, 77, 24, 9, 2)); // ligne par ligne
    } },
    crayon: { n: 'Crayon', f: ({ g, add, cut, curve, rr, poly }) => {
      curve((c) => { c.moveTo(22, 91); c.bezierCurveTo(44, 78, 52, 100, 68, 91); c.bezierCurveTo(78, 86, 84, 88, 92, 91); }, 6);
      g.translate(54, 43); g.rotate(Math.PI * 0.75); add(rr(-50, -14, 15, 28, 5)); add(rr(-30, -14, 52, 28)); add(poly([27, -14], [27, 14], [56, 0])); cut(rr(-35, -20, 5, 40)); cut(rr(22, -20, 4.5, 40));
    } },
    molette: { n: 'Molette', f: ({ add, cut, set, rr, poly }) => { add(rr(27, 4, 46, 78, 23)); cut(rr(43, 14, 14, 28, 7)); set(rr(46.5, 18, 7, 15, 3.5)); cut(rr(24, 46, 52, 4)); add(poly([36, 87], [64, 87], [50, 99])); } },
    plante: { n: 'Plante', f: (k) => plant(k) },
    'plante-d': { n: 'Plante sans sa feuille de droite', f: (k) => plant(k, 'd') },
    'plante-g': { n: 'Plante sans sa feuille de gauche', f: (k) => plant(k, 'g') },
    haltere: { n: 'Haltère', f: ({ add, cut, rr }) => { add(rr(28, 43, 44, 14, 2)); [[3, 33, 10, 34], [15, 20, 15, 60], [70, 20, 15, 60], [87, 33, 10, 34]].forEach(([x, y, w, h]) => add(rr(x, y, w, h, 4))); cut(rr(31.5, 40, 3, 20)); cut(rr(65.5, 40, 3, 20)); } },
    porte: { n: 'Porte ouverte', f: ({ add, cut, poly, rr, circ }) => { add(rr(5, 10, 53, 82, 2)); cut(rr(15, 21, 38, 80)); add(poly([60, 9], [93, 0], [93, 100], [60, 92])); cut(rr(56.5, 4, 3.5, 94)); cut(circ(84, 53, 4.4)); } },
  };

  /* la plante et ses deux feuilles (une feuille peut tomber : elle manque le temps de repousser) */
  const LEAF = { d: [50, 56, 37, -22], g: [49, 46, -37, -23] };
  const leafPath = (x, y, dx, dy) => (c) => { c.moveTo(x, y); c.quadraticCurveTo(x + dx * 0.15, y + dy * 1.15, x + dx, y + dy); c.quadraticCurveTo(x + dx * 0.95, y - dy * 0.1, x, y); };
  function plant({ add, cut, curve, poly, rr }, no) {
    add(rr(22, 66, 56, 11, 2)); add(poly([27, 80], [73, 80], [66, 99], [34, 99])); curve((c) => { c.moveTo(50, 66); c.quadraticCurveTo(48, 44, 51, 24); }, 5.5);
    ['d', 'g'].forEach((s) => { if (s !== no) add(leafPath(...LEAF[s])); });
    add((c) => { c.moveTo(51, 32); c.quadraticCurveTo(34, 14, 51, 0); c.quadraticCurveTo(68, 14, 51, 32); }); cut(rr(26, 77, 50, 3));
  }

  /* gabarits de pages pour les emplacements de projets (dessinés dans w × h) */
  const PAGES = {
    carte_resto: ({ g, add, cut, set, rr, circ }, w, h) => { const u = w / 100, v = h / 100; add(rr(4 * u, 4 * v, 92 * u, 92 * v, 3 * u), 0.22); set(rr(4 * u, 4 * v, 92 * u, 8 * v, 2 * u), 0.8); set(circ(50 * u, 34 * v, 17 * u), 0.9); set(circ(50 * u, 34 * v, 11 * u), 0.45); for (let i = 0; i < 4; i++) { set(rr(16 * u, (58 + i * 8.5) * v, (44 - (i % 2) * 10) * u, 3 * v, u), 0.9); set(rr(74 * u, (58 + i * 8.5) * v, 10 * u, 3 * v, u), 0.9); } },
    planning: ({ add, set, rr }, w, h) => { const u = w / 100, v = h / 100; add(rr(3 * u, 4 * v, 94 * u, 92 * v, 2 * u), 0.2); set(rr(3 * u, 4 * v, 94 * u, 11 * v, 2 * u), 0.8); for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { const on = (r * 5 + c * 3) % 7 === 2; set(rr((9 + c * 14) * u, (23 + r * 17) * v, 11 * u, 12 * v, 1.2 * u), on ? 1 : 0.5); } },
    boutique: ({ add, set, cut, rr, poly }, w, h) => { const u = w / 100, v = h / 100; add(rr(3 * u, 3 * v, 94 * u, 94 * v, 2 * u), 0.2); set(rr(3 * u, 3 * v, 94 * u, 7 * v, 2 * u), 0.8); set(rr(9 * u, 17 * v, 50 * u, 46 * v, 2 * u), 0.55); set(poly([24 * u, 30 * v], [44 * u, 30 * v], [48 * u, 55 * v], [20 * u, 55 * v]), 1); set(rr(66 * u, 20 * v, 24 * u, 5 * v, u), 1); set(rr(66 * u, 29 * v, 16 * u, 4 * v, u), 0.8); set(rr(66 * u, 52 * v, 25 * u, 9 * v, 4 * u), 1); for (let i = 0; i < 3; i++) set(rr((9 + i * 28.5) * u, 70 * v, 25 * u, 20 * v, 1.5 * u), 0.5); },
  };

  /* Peint un signe dans un contexte, en blanc, dans un carré de côté s. */
  function paint(g, id, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s / 100, s / 100); g.fillStyle = g.strokeStyle = '#fff'; D[id].f(kit(g)); g.restore();
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }

  /* Rendu en relief d’un dessin. Les rangées sont peintes de haut en bas et chacune masque ce qu’elle cache :
     le dessin a une vraie épaisseur. */
  function relief(cv, o) {
    const g = cv.getContext('2d');
    const st = Object.assign({ ink: '#111', bg: '#fff', accent: '#E8432A', hair: 0.7, lift: 2.1, weight: 0.52, breathe: 0.1, pad: 0.1, outside: true, heat: 1, maxDpr: 2 }, o);
    let W = 0, H = 0, P = 10, step = 3, cols = 0, rows = 0, dpr = 1, A = null, B = null, mo = null, cache = {}, keyA = null;
    const ptr = { x: 0, y: 0, tx: 0, ty: 0, a: 0, ta: 0 };
    let press = null, amt = 1;
    let xs, ys, ws, hw, ht, one, gnd, mv;

    function size(w, h, pitch) {
      dpr = Math.min(st.maxDpr, window.devicePixelRatio || 1) * (st.scale || 1);
      W = Math.max(1, Math.round(w)); H = Math.max(1, Math.round(h)); P = pitch; step = Math.max(1, P / 4);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cols = Math.ceil(W / step) + 1; rows = Math.floor(H / P);
      [xs, ys, ws, hw, ht, one, gnd, mv] = Array.from({ length: 8 }, () => new Float32Array(cols)); one.fill(1);
      for (let j = 0; j < cols; j++) xs[j] = j * step;
      cache = {}; const k = keyA; A = B = mo = null; keyA = null; if (k) show(k);
    }
    const y0r = (r) => (H - rows * P) / 2 + (r + 0.5) * P;
    function field(key) {
      if (cache[key]) return cache[key];
      const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
      const raw = mk(), gr = raw.getContext('2d'); gr.fillStyle = gr.strokeStyle = '#fff';
      if (st.draw && st.draw[key]) { gr.save(); st.draw[key](kit(gr), W, H); gr.restore(); } else { const s = Math.min(W, H) * (1 - st.pad * 2); paint(gr, key, (W - s) / 2, (H - s) / 2 + P * st.lift * 0.35, s); }
      const bl = mk(), gb = bl.getContext('2d', { willReadFrequently: true }); gb.filter = `blur(${(P * (st.blur ?? 0.3)).toFixed(2)}px)`; gb.drawImage(raw, 0, 0);
      const d = gb.getImageData(0, 0, W, H).data, f = new Float32Array(cols * rows);
      for (let r = 0; r < rows; r++) { const yi = clamp(Math.round(y0r(r)), 0, H - 1); for (let j = 0; j < cols; j++) f[r * cols + j] = d[(yi * W + Math.min(W - 1, Math.round(xs[j]))) * 4 + 3] / 255; }
      return (cache[key] = f);
    }
    function show(key) { keyA = key; if (W > 1) { A = field(key); B = null; mo = null; } }
    /* transforme le dessin courant en un autre. Par défaut, la composition se recompose : chaque ligne se casse en segments,
       qui retombent à plat puis remontent au nouveau dessin, rangée après rangée, en moins de 0,7 s. 'grow' : seules les
       parties qui changent poussent, du bas vers le haut. Un nouvel appel pendant la transition repart de ce qui est affiché. */
    const hs = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
    const back = (k) => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2; // arrive avec un léger dépassement
    let tk = 0; // avancement de la dernière cellule calculée : 0 pas partie, 1 arrivée
    function tv(i, r, j, y0, mt) {
      const a = A[i], b = B[i];
      if (mo.grow) { tk = clamp((mt - (1 - y0 / H) * 420) / 460, 0, 1); return a + (b - a) * smooth(0, 1, tk); }
      tk = clamp((mt - (r / rows) * 240 - hs(j >> 2, r) * 120) / 300, 0, 1); // un segment = 4 colonnes, chacun part à son heure
      if (tk <= 0) return a; if (tk >= 1) return b;
      const v = tk < 0.45 ? a * (1 - smooth(0, 1, tk / 0.45)) : tk > 0.55 ? b * back((tk - 0.55) / 0.45) : 0;
      return Math.round(v * 5) / 5; // par marches : des pixels, pas une courbe
    }
    function morph(key, mode) {
      if (key === keyA && !mo) return;
      if (!A) return show(key);
      const now = performance.now();
      if (mo) { const S = new Float32Array(A.length), mt = now - mo.t; for (let r = 0; r < rows; r++) { const y0 = y0r(r); for (let j = 0; j < cols; j++) S[r * cols + j] = tv(r * cols + j, r, j, y0, mt); } A = S; }
      keyA = key; B = field(key); mo = { t: now, grow: mode === 'grow', end: mode === 'grow' ? 900 : 680 };
    }
    /* un appui : le dessin s’enfonce et rebondit, sans onde */
    function hit() { press = { t: performance.now() }; }

    function render(now) {
      if (!A) return false;
      ptr.x += (ptr.tx - ptr.x) * 0.2; ptr.y += (ptr.ty - ptr.y) * 0.2; ptr.a += (ptr.ta - ptr.a) * 0.12;
      let mt = 0; if (mo) { mt = now - mo.t; if (mt > mo.end) { A = B; B = null; mo = null; } }
      let pk = 1; if (press) { const d = (now - press.t) / 520; if (d >= 1) press = null; else pk = 1 - 0.75 * Math.exp(-d * 5) * Math.cos(d * 9); }
      const lift = st.lift * P, weight = st.weight * P, tt = now * 0.0015, fn = typeof amt === 'function' ? amt : null, s2 = 2 * (P * 5) ** 2;
      const hot = ptr.a > 0.05 && st.heat, hr = Math.max(30, P * 9 * ptr.a);
      /* une rangée : hauteurs et épaisseurs ; renvoie vrai s’il y a du dessin */
      const row = (r) => {
        const y0 = y0r(r); let any = false;
        for (let j = 0; j < cols; j++) {
          const x = xs[j], i = r * cols + j;
          let v = A[i]; mv[j] = 0;
          if (mo) { v = tv(i, r, j, y0, mt); if (!mo.grow && tk > 0 && tk < 1) mv[j] = Math.max(A[i], B[i]) > 0.05 && hs(j >> 2, r + 7) < 0.17 ? 2 : 1; } // 2 : un segment sur trois du dessin passe à l’orange
          v *= (fn ? fn(x / W, y0 / H) : amt) * pk;
          let dy = -lift * v;
          if (v > 0.01) { any = true; if (st.breathe) dy += Math.sin(x * 0.016 + y0 * 0.03 + tt) * P * st.breathe * v; }
          if (ptr.a > 0.01) { const dx = x - ptr.x, d = y0 - ptr.y; dy += (d >= 0 ? 1 : -1) * P * 0.9 * Math.exp(-(dx * dx + d * d) / s2) * ptr.a; }
          ys[j] = y0 + dy; ws[j] = (st.outside ? st.hair : 0) + (weight + (st.outside ? 0 : st.hair)) * Math.max(0, v);
          if (mv[j] && ((j & 3) === 0 || (j & 3) === 3)) ws[j] = 0; // les lignes en mouvement se cassent en segments
        }
        return any;
      };
      // carte graphique : même géométrie, en triangles
      const ok = LIGNES.share(g, W, H, dpr, { ink: st.ink, accent: st.accent, bg: st.bg || '#fff' }, (api) => {
        const L = { x: xs, y: ys, w: hw, t: ht, a: one, gx: xs, gy: gnd };
        for (let r = 0; r < rows; r++) {
          const any = row(r); if (!any && !st.outside) continue;
          const y0 = y0r(r);
          for (let j = 0; j < cols; j++) {
            hw[j] = ws[j] / 2; gnd[j] = y0 + 0.5; ht[j] = 0;
            if (mv[j] === 2) ht[j] = 1;
            else if (hot) ht[j] = Math.min(1, Math.max(0, (1 - Math.hypot(xs[j] - ptr.x, ys[j] - ptr.y) / hr) / 0.65));
          }
          if (any && st.bg) api.curtain(L, 0, cols);
          api.line(L, 0, cols, 0, 1);
        }
      });
      if (!ok) {
        g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
        let ink = st.ink;
        if (hot) { const gr = g.createRadialGradient(ptr.x, ptr.y, 0, ptr.x, ptr.y, hr); gr.addColorStop(0, st.accent); gr.addColorStop(0.35, st.accent); gr.addColorStop(1, st.ink); ink = gr; }
        for (let r = 0; r < rows; r++) {
          const any = row(r); if (!any && !st.outside) continue;
          const y0 = y0r(r);
          if (any && st.bg) { g.fillStyle = st.bg; g.beginPath(); g.moveTo(xs[0], ys[0]); for (let j = 1; j < cols; j++) g.lineTo(xs[j], ys[j]); g.lineTo(xs[cols - 1], y0 + 0.5); g.lineTo(xs[0], y0 + 0.5); g.closePath(); g.fill(); }
          g.fillStyle = ink; g.beginPath(); g.moveTo(xs[0], ys[0] - ws[0] / 2);
          for (let j = 1; j < cols; j++) g.lineTo(xs[j], ys[j] - ws[j] / 2);
          for (let j = cols - 1; j >= 0; j--) g.lineTo(xs[j], ys[j] + ws[j] / 2);
          g.closePath(); g.fill();
        }
      }
      return !!(mo || press) || Math.abs(ptr.ta - ptr.a) > 0.01 || Math.abs(ptr.tx - ptr.x) > 0.4 || Math.abs(ptr.ty - ptr.y) > 0.4;
    }
    /* branche la souris sur un élément : chaleur au survol, enfoncement au clic (ou down(x, y, e) à la place) */
    function listen(el, down) {
      const pos = (e) => { const b = cv.getBoundingClientRect(), k = W / (b.width || 1); return [(e.clientX - b.left) * k, (e.clientY - b.top) * k]; };
      const mv = (e) => { const [x, y] = pos(e); if (ptr.a < 0.05) { ptr.x = x; ptr.y = y; } ptr.tx = x; ptr.ty = y; ptr.ta = 1; };
      const lv = () => { ptr.ta = 0; }, dn = (e) => (down ? down(...pos(e), e) : hit());
      el.addEventListener('pointermove', mv); el.addEventListener('pointerleave', lv); el.addEventListener('pointerdown', dn);
      return () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerleave', lv); el.removeEventListener('pointerdown', dn); };
    }
    /* où tombe la boîte 100 × 100 du dessin dans le canevas (pixels CSS), lignes levées comprises */
    const box = () => { const s = Math.min(W, H) * (1 - st.pad * 2); return { x: (W - s) / 2, y: (H - s) / 2 + P * st.lift * 0.35 - P * st.lift, s, P, weight: st.weight, hair: st.hair, r0: y0r(0) - P * st.lift }; };
    const warm = (ks) => { if (W > 1) ks.forEach(field); }; // prépare des dessins à l’avance (10 à 40 ms chacun)
    return { size, show, morph, hit, render, listen, box, warm, set amt(v) { amt = v; }, get amt() { return amt; }, get W() { return W; }, get H() { return H; }, get key() { return keyA; }, st };
  }

  return { D, PAGES, LEAF, leafPath, paint, relief, kit, ids: Object.keys(D) };
})();
