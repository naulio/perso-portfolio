/* UCLICKED — v8 : le tracé (aucune dépendance).
   Retour du porteur sur la v6 : « pas assez de conception, littéralement avec effet contour, comme dans les premières versions ».
   Ici le contour n’est pas un cadre décoratif : on suit le bord réel de chaque lettre (marching squares), on le garde en coordonnées de page,
   et on le redessine dans la perspective du film. Un trait peut donc s’écrire au stylo, se remplir, et se poser sur le relief.
   - CONTOUR.text(font, t, x, y)        : les boucles d’un texte posé en (x, y), ligne de base ;
   - CONTOUR.pill(x, y, w, h)           : le bord d’un bouton arrondi ;
   - CONTOUR.pen(canvas)                : le canevas des traits, cadres, poignées et cotes. */
const CONTOUR = (() => {
  const { clamp } = TRAME;
  const setFont = (g, f) => { g.font = f.css; if ('fontStretch' in g) g.fontStretch = f.stretch || 'normal'; };

  /* boucle : { p: [x, y, …], s: longueurs cumulées, len, x0, y0, x1, y1 } */
  function loop(p) {
    const n = p.length / 2, s = new Float32Array(n + 1); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < n; i++) { const a = p[i * 2], b = p[i * 2 + 1], j = (i + 1) % n; x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); s[i + 1] = s[i] + Math.hypot(p[j * 2] - a, p[j * 2 + 1] - b); }
    return { p, s, n, len: s[n], x0, y0, x1, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  }
  /* on retire les points qui n’apportent rien (Douglas-Peucker) */
  function thin(p, eps) {
    const n = p.length / 2; if (n < 8) return p;
    const keep = new Uint8Array(n); let far = 0, fd = -1; for (let i = 1; i < n; i++) { const d = (p[i * 2] - p[0]) ** 2 + (p[i * 2 + 1] - p[1]) ** 2; if (d > fd) { fd = d; far = i; } }
    keep[0] = keep[far] = 1; const st = [[0, far], [far, n]];
    while (st.length) {
      const [a, b] = st.pop(), ax = p[a * 2], ay = p[a * 2 + 1], bi = b % n, dx = p[bi * 2] - ax, dy = p[bi * 2 + 1] - ay, l = Math.hypot(dx, dy) || 1; let m = 0, at = -1;
      for (let i = a + 1; i < b; i++) { const d = Math.abs((p[i * 2] - ax) * dy - (p[i * 2 + 1] - ay) * dx) / l; if (d > m) { m = d; at = i; } }
      if (m > eps) { keep[at] = 1; st.push([a, at], [at, b]); }
    }
    const o = []; for (let i = 0; i < n; i++) if (keep[i]) o.push(p[i * 2], p[i * 2 + 1]); return o;
  }

  /* Le bord des lettres. Chaque case traversée donne un segment orienté (le plein à gauche) ; on les chaîne en boucles. */
  const mc = document.createElement('canvas'), mg = mc.getContext('2d', { willReadFrequently: true });
  const CASE = { 1: 'LT', 2: 'TR', 4: 'RB', 8: 'BL', 3: 'LR', 6: 'TB', 12: 'RL', 9: 'BT', 7: 'LB', 14: 'TL', 13: 'RT', 11: 'BR', 5: 'LTRB', 10: 'TRBL' };
  function text(font, t, x, y) {
    const fs = +(font.css.match(/([\d.]+)px/) || [0, 100])[1], r = clamp(150 / fs, 0.25, 4), m = TRAME.measure(font, t), pad = 4;
    const w = Math.ceil(m.w * r + fs * r * 0.3) + pad * 2, asc = Math.ceil(m.asc * r) + pad, h = asc + Math.ceil(Math.max(0, m.desc) * r) + pad;
    mc.width = w; mc.height = h; mg.setTransform(r, 0, 0, r, pad + fs * r * 0.12, asc); setFont(mg, font); mg.fillStyle = '#fff'; mg.fillText(t, 0, 0);
    const d = mg.getImageData(0, 0, w, h).data, A = (i, j) => d[(j * w + i) * 4 + 3], ISO = 128, N = w * h, next = new Int32Array(N * 2).fill(-1);
    for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
      const c = (A(i, j) >= ISO ? 1 : 0) | (A(i + 1, j) >= ISO ? 2 : 0) | (A(i + 1, j + 1) >= ISO ? 4 : 0) | (A(i, j + 1) >= ISO ? 8 : 0), q = CASE[c]; if (!q) continue;
      const E = { T: j * w + i, B: (j + 1) * w + i, L: N + j * w + i, R: N + j * w + i + 1 };
      for (let k = 0; k < q.length; k += 2) next[E[q[k]]] = E[q[k + 1]];
    }
    const pt = (e) => { // croisement interpolé sur l’arête
      const v = e >= N, k = v ? e - N : e, i = k % w, j = (k - i) / w, a = A(i, j), b = v ? A(i, j + 1) : A(i + 1, j), u = clamp((ISO - a) / (b - a || 1), 0, 1);
      return [((i + 0.5 + (v ? 0 : u)) - pad) / r - fs * 0.12 + x, ((j + 0.5 + (v ? u : 0)) - asc) / r + y];
    };
    const out = [];
    for (let e = 0; e < N * 2; e++) {
      if (next[e] < 0) continue; const p = []; let k = e;
      while (next[k] >= 0) { const n = next[k]; next[k] = -1; p.push(...pt(k)); k = n; }
      if (p.length > 10) out.push(loop(thin(p, 0.32 / r)));
    }
    return out.sort((a, b) => a.x0 - b.x0);
  }
  /* départ au milieu du bord gauche, puis le haut, la droite, le bas */
  function pill(x, y, w, h) {
    const r = h / 2, p = [], arc = (cx, a0, a1) => { for (let i = 0; i <= 14; i++) { const a = a0 + ((a1 - a0) * i) / 14; p.push(cx + Math.cos(a) * r, y + r + Math.sin(a) * r); } };
    arc(x + r, Math.PI, Math.PI * 1.5); for (let i = 1; i < 8; i++) p.push(x + r + ((w - h) * i) / 8, y); arc(x + w - r, -Math.PI / 2, Math.PI / 2); for (let i = 1; i < 8; i++) p.push(x + w - r - ((w - h) * i) / 8, y + h); arc(x + r, Math.PI / 2, Math.PI * 0.98); return loop(p);
  }
  const at = (L, u) => { const d = clamp(u, 0, 1) * L.len; let i = 0; while (i < L.n - 1 && L.s[i + 1] < d) i++; const k = (d - L.s[i]) / (L.s[i + 1] - L.s[i] || 1), j = (i + 1) % L.n; return { x: L.p[i * 2] + (L.p[j * 2] - L.p[i * 2]) * k, y: L.p[i * 2 + 1] + (L.p[j * 2 + 1] - L.p[i * 2 + 1]) * k }; };

  /* ---------------- Le stylo : tout est projeté dans la vue C (RELIEF3D.camera) ---------------- */
  function pen(canvas, maxDpr) {
    const g = canvas.getContext('2d'); let W = 1, H = 1, dpr = 1, C = null, dirty = false;
    const P = (x, y, z) => C.project(x, y, z || 0);
    const api = {
      scale: 1, // poignées et cotes grandissent avec l’écran
      size(w, h) { dpr = Math.min(maxDpr || 2, window.devicePixelRatio || 1); W = w; H = h; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); },
      clear() { if (!dirty) return; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); dirty = false; },
      begin(cam) { api.clear(); C = cam; dirty = true; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.lineJoin = g.lineCap = 'round'; },
      /* boucles tracées jusqu’à la part u (0 → 1) de leur longueur */
      trace(loops, o) {
        g.strokeStyle = o.color; g.lineWidth = o.w || 1.5;
        for (const L of loops) {
          const u = o.u(L), a = o.a ? o.a(L) : 1; if (u <= 0 || a <= 0.01) continue; const z = o.z ? o.z(L) : 0, end = u * L.len; g.globalAlpha = a; g.beginPath(); let q = P(L.p[0], L.p[1], z); g.moveTo(q.x, q.y);
          let i = 1; for (; i < L.n && L.s[i] <= end; i++) { q = P(L.p[i * 2], L.p[i * 2 + 1], z); g.lineTo(q.x, q.y); }
          if (u >= 1) g.closePath(); else { const e = at(L, u); q = P(e.x, e.y, z); g.lineTo(q.x, q.y); }
          g.stroke();
        }
        g.globalAlpha = 1;
      },
      /* un mot entier, rempli (les creux des lettres restent vides) */
      fill(loops, color, a) { if (a <= 0.01) return; g.globalAlpha = a; g.fillStyle = color; g.beginPath(); for (const L of loops) { for (let i = 0; i < L.n; i++) { const q = P(L.p[i * 2], L.p[i * 2 + 1]); if (i) g.lineTo(q.x, q.y); else g.moveTo(q.x, q.y); } g.closePath(); } g.fill('evenodd'); g.globalAlpha = 1; },
      line(x0, y0, x1, y1, color, w, a = 1) { if (a <= 0.01) return; const p = P(x0, y0), q = P(x1, y1); g.globalAlpha = a; g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); g.globalAlpha = 1; },
      sheet(b, color, a) { if (a <= 0.01) return; g.globalAlpha = a; g.fillStyle = color; g.beginPath(); [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]].forEach(([x, y], i) => { const q = P(x, y); if (i) g.lineTo(q.x, q.y); else g.moveTo(q.x, q.y); }); g.closePath(); g.fill(); g.globalAlpha = 1; },
      /* cadre de sélection : quatre bords (u = part tracée), poignées, cote */
      frame(b, o) {
        const a = o.a ?? 1, u = o.u ?? 1; if (a <= 0.01 || u <= 0) return; const c = [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]], q = c.map(([x, y]) => P(x, y));
        g.globalAlpha = a; g.strokeStyle = o.color; g.lineWidth = o.w || 1.5; g.beginPath(); g.moveTo(q[0].x, q[0].y);
        for (let i = 0; i < 4; i++) { const k = clamp(u * 4 - i, 0, 1); if (!k) break; const e = c[i], f = c[(i + 1) % 4], n = P(e[0] + (f[0] - e[0]) * k, e[1] + (f[1] - e[1]) * k); g.lineTo(n.x, n.y); }
        g.stroke();
        const e = api.scale, s = (o.grip ?? 7) * e; if (s) q.forEach((p, i) => { if (u * 4 < i) return; g.fillStyle = '#fff'; g.fillRect(p.x - s / 2, p.y - s / 2, s, s); g.strokeRect(p.x - s / 2, p.y - s / 2, s, s); });
        if (o.label) { const p = q.reduce((m, v) => (v.y < m.y - 4 || (v.y < m.y + 4 && v.x < m.x) ? v : m)); g.font = `600 ${(13.5 * e).toFixed(1)}px "Familjen Grotesk"`; const tw = g.measureText(o.label).width; g.fillStyle = '#fff'; g.fillRect(p.x + 4 * e, p.y - 28 * e, tw + 8 * e, 19 * e); g.fillStyle = o.ink || o.color; g.fillText(o.label, p.x + 8 * e, p.y - 13.5 * e); }
        g.globalAlpha = 1;
      },
    };
    return api;
  }
  return { text, pill, at, loop, pen };
})();
