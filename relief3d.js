/* UCLICKED — v8 : le champ de lignes en vraie 3D, et la souris posée dessus (aucune dépendance).
   La page est un plan (X vers la droite, Y vers le bas, Z vers nous). Les lettres et les collines ont une hauteur Z.
   Vue de face, l’image est identique à celle de texture.js ; dès que la caméra s’incline, la hauteur devient réelle :
   chaque rangée projette un rideau blanc qui cache ce qu’il y a derrière. Rangées peintes de la plus lointaine à la plus proche.
   Deux sorties pour la même géométrie : WebGL (en direct) et Canvas 2D (vignettes du storyboard, ou secours sans WebGL).
   Canvas 2D seul tombait à 12 images par seconde sur grand écran dès que les lignes passaient en diagonale. */
const RELIEF3D = (() => {
  const { clamp, smooth } = TRAME;
  const lerp = (a, b, u) => a + (b - a) * u;
  const hex = (h) => { h = h.slice(1); if (h.length === 3) h = [...h].map((c) => c + c).join(''); const n = parseInt(h, 16); return [n >> 16, (n >> 8) & 255, n & 255]; };

  /* Une pièce = une scène TRAME réduite aux tronçons où il y a du relief, rangée par rangée. */
  function piece(sc) {
    const rows = new Map();
    for (const L of sc.rows) {
      if (!L.any) continue;
      const runs = []; let a = -1, gap = 0;
      for (let j = 0; j < L.row.length; j++) {
        if (L.row[j] > 0.004) { if (a < 0) a = j; gap = 0; } else if (a >= 0 && ++gap > 5) { runs.push([Math.max(0, a - 2), j - gap + 2]); a = -1; gap = 0; }
      }
      if (a >= 0) runs.push([Math.max(0, a - 2), L.row.length - 1]);
      rows.set(Math.round(L.y / sc.pitch - 0.5), { d: L.row, runs });
    }
    return { x0: sc.x0, step: sc.step, rows };
  }

  /* c : { x, y, h (point visé, au centre de l’écran), z (échelle à cet endroit), pitch, yaw (radians) } */
  function camera(c, W, H) {
    const F = 1.18 * Math.max(H, W * 0.56), d = F / c.z, h = c.h || 0;
    const cp = Math.cos(c.pitch), sp = Math.sin(c.pitch), cy = Math.cos(c.yaw), sy = Math.sin(c.yaw);
    return {
      F, d, cp, sp, cy, sy, W, H, h, x: c.x, y: c.y,
      tilt: smooth(0, 0.62, sp), // 0 de face, 1 dès que la vue est franchement inclinée
      project(X, Y, Z = 0) {
        const dx = X - c.x, dy = Y - c.y, e = Z - h, v = -dx * sy + dy * cy, D = d - v * sp - e * cp, k = F / Math.max(1, D);
        return { x: W / 2 + (dx * cy + dy * sy) * k, y: H / 2 + (v * cp - e * sp) * k, k, D };
      },
      /* même projection pour le HTML de la page : homographie du plan Z = 0 */
      css() {
        const wx = (sp * sy) / F, wy = (-sp * cy) / F, w0 = (d + h * cp) / F - wx * c.x - wy * c.y;
        const u0 = -c.x * cy - c.y * sy, v0 = cp * (c.x * sy - c.y * cy) + h * sp, f = (n) => +n.toFixed(9);
        return `matrix3d(${[(W / 2) * wx + cy, (H / 2) * wx - cp * sy, 0, wx, (W / 2) * wy + sy, (H / 2) * wy + cp * cy, 0, wy, 0, 0, 1, 0, (W / 2) * w0 + u0, (H / 2) * w0 + v0, 0, w0].map(f).join(',')})`;
      },
    };
  }

  /* ---------------- Sortie Canvas 2D : petits polygones ---------------- */
  function flatOut(canvas) {
    const g = canvas.getContext('2d'); let dpr = 1, ink, acc, bg;
    return {
      size(d) { dpr = d; },
      begin(W, H, st) { bg = st.bg; ink = hex(st.ink); acc = hex(st.accent); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = bg; g.fillRect(0, 0, W, H); },
      curtain(R, a, b) { g.fillStyle = bg; g.beginPath(); g.moveTo(R.x[a], R.y[a]); for (let i = a + 1; i < b; i++) g.lineTo(R.x[i], R.y[i]); for (let i = b - 1; i >= a; i--) g.lineTo(R.gx[i], Math.max(R.gy[i], R.y[i])); g.closePath(); g.fill(); },
      line(R, n0, n1, nx, ny) {
        for (let i = n0; i < n1 - 1;) {
          const t = Math.round(R.t[i] * 10), al = Math.round(R.a[i] * 24); let j = i + 1;
          while (j < n1 - 1 && j - i < 40 && Math.round(R.t[j] * 10) === t && Math.round(R.a[j] * 24) === al) j++;
          if (al > 0) {
            const q = t / 10; g.fillStyle = `rgba(${ink.map((c, k) => Math.round(lerp(c, acc[k], q))).join(',')},${al / 24})`; g.beginPath(); g.moveTo(R.x[i] - nx * R.w[i], R.y[i] - ny * R.w[i]);
            for (let k = i + 1; k <= j; k++) g.lineTo(R.x[k] - nx * R.w[k], R.y[k] - ny * R.w[k]);
            for (let k = j; k >= i; k--) g.lineTo(R.x[k] + nx * R.w[k], R.y[k] + ny * R.w[k]);
            g.closePath(); g.fill();
          }
          i = j;
        }
      },
      end() {}, lose() {}, lost: false,
    };
  }

  function drawer(canvas, o = {}) {
    const N = 6000, F32 = () => new Float32Array(N), R = { x: F32(), y: F32(), w: F32(), t: F32(), a: F32(), gx: F32(), gy: F32() }, xw = F32(), mm = F32(), cu = new Uint8Array(N);
    let out = (o.flat ? null : LIGNES.out(canvas)) || flatOut(canvas), W = 1, H = 1;

    function size(w, h) {
      const dpr = Math.min(o.dpr || 1.5, window.devicePixelRatio || 1); W = w; H = h;
      canvas.width = Math.max(1, Math.round(w * dpr)); canvas.height = Math.max(1, Math.round(h * dpr)); out.size(dpr);
    }

    /* st : { P, pieces [{ p, amt(x, y) }], ink, accent, bg, hair (px), rowAlpha(y), swell(x, y) (de face, en y), land(x, y) (incliné, en Z), hills (bool : le terrain cache ce qui est derrière),
              waves [{ x, y, R, a, tint (0 = sans orange) }], heat { x, y, a, r }, lift, weight, height (hauteur des lettres, en pas), ruler { y, x0, x1, u (une graduation), big, small (hauteurs), v (avance par image), a } } */
    function render(C, st) {
      const P = st.P, { F, d, cp, sp, cy, sy, h, tilt: s } = C;
      out.begin(W, H, st);
      // brume : une rangée s’efface avant que l’écart avec sa voisine ne devienne trop fin, sinon les lignes moirent
      const gapAt = (D) => ((P * F) / D) * Math.hypot(sy * 0.9, (cy * cp * d) / D), far = (e) => { let a = d * 0.3, b = d * 14; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (gapAt(m) > e) a = m; else b = m; } return a; };
      const gp = st.gap || [7, 2.6], fog1 = Math.max(far(gp[1]), d * 1.15), fog0 = Math.min(far(gp[0]), fog1 * 0.8), near = d * 0.12, d0 = d + h * cp;
      const lift = st.lift * P, weight = st.weight * P, hgt = st.height * P, M = 24;

      // empreinte de l’écran sur le plan : quelles rangées sont visibles ?
      let y0 = 1e9, y1 = -1e9;
      for (const [ex, ey] of [[-M, -M], [W + M, -M], [-M, H + M], [W + M, H + M], [W / 2, -M], [W / 2, H + M]]) {
        const a = (ex - W / 2) / F, b = (ey - H / 2) / F, q = b * sp + cp; let D = q > 1e-4 ? (d * cp + h) / q : 1e9, v;
        if (D > fog1) { D = fog1; v = sp > 1e-3 ? (d0 - D) / sp : (b * D) / cp; } else v = cp > 0.05 ? (b * D - h * sp) / cp : (d0 - D) / sp;
        const Y = C.y + a * D * sy + v * cy; y0 = Math.min(y0, Y); y1 = Math.max(y1, Y);
      }
      const k0 = Math.floor(y0 / P) - 2, k1 = Math.min(k0 + 460, Math.ceil(y1 / P) + 2 + Math.ceil((st.hills ? 9 : st.height * 2) * s));
      const waves = (st.waves || []).filter((w) => w.a > 0.01), heat = st.heat && st.heat.a > 0.01 ? st.heat : null;
      const kL = -(W / 2 + M) / F, kR = (W / 2 + M) / F, bx = sp * sy; // profondeur le long d’une rangée : D = D0 + bx·dx
      const place = (i, X, y, fy, fz, w) => {
        const dx = X - C.x, ddy = y + fy - C.y, e = fz - h, v = -dx * sy + ddy * cy, D = Math.max(near, d - v * sp - e * cp), k = F / D;
        R.x[i] = W / 2 + (dx * cy + ddy * sy) * k; R.y[i] = H / 2 + (v * cp - e * sp) * k; R.w[i] = w(k) / 2; return D;
      };
      // la règle, gravée dans le sol : elle passe sous la souris et donne la vitesse
      const ruler = () => {
        const r = st.ruler, u = r.u, a0 = Math.max(0, Math.floor((C.x - d * 3.2 - r.x0) / u)), a1 = Math.min(Math.floor((r.x1 - r.x0) / u + 0.01), Math.ceil((C.x + fog1 - r.x0) / u));
        const wd = (px) => (k) => clamp(px * k, 0.6, 14), sp1 = 1 - smooth(0.2, 0.5, r.v / u), far1 = fog1 * 0.8; // trop rapides, les petites graduations scintilleraient
        const seg = (x0, y0_, x1, y1_, px, al) => {
          const D0 = place(0, x0, y0_, 0, 0, wd(px)), D1 = place(1, x1, y1_, 0, 0, wd(px)); if (D0 <= near * 1.01 || D1 <= near * 1.01) return;
          const l = Math.hypot(R.x[1] - R.x[0], R.y[1] - R.y[0]); if (l < 0.5) return;
          R.t[0] = R.t[1] = 0; R.a[0] = al * (1 - smooth(fog0 * 0.6, far1, D0)); R.a[1] = al * (1 - smooth(fog0 * 0.6, far1, D1));
          out.line(R, 0, 2, -(R.y[1] - R.y[0]) / l, (R.x[1] - R.x[0]) / l);
        };
        for (let i = a0; i <= a1; i++) {
          const big = i % 10 === 0; if (!big && sp1 < 0.02) continue;
          const X = r.x0 + i * u, w = (big ? 1.5 : 0.8) + (big ? r.v * 0.22 : 0);
          seg(X, r.y, X, r.y + (big ? r.big : r.small), w, r.a * (big ? 1 : sp1));
        }
        const A = Math.max(r.x0, C.x - d * 3.2), B = Math.min(r.x1, C.x + fog1); let p = A; while (p < B) { const q = Math.min(B, p + P * 12); seg(p, r.y, q, r.y, 1.5, r.a); p = q; }
      };
      let ruled = !st.ruler || st.ruler.a < 0.01;

      // du plus loin au plus proche. Pour un vrai terrain, les rangées au-delà de l’aplomb de l’œil se peignent dans l’autre sens ;
      // pas pour les lettres : de face, elles se lèvent vers le haut de l’écran, et l’ordre inverse les effaçait quand la caméra se redresse (corrigé en v8)
      const kE = !st.hills ? k1 : clamp(Math.floor((C.y + d * sp * cy) / P), k0 - 1, k1), order = []; for (let k = k0; k <= kE; k++) order.push(k); for (let k = k1; k > kE; k--) order.push(k);
      for (const k of order) {
        const y = P * (k + 0.5), ra = st.rowAlpha ? st.rowAlpha(y) : 1;
        if (!ruled && y > st.ruler.y) { ruler(); ruled = true; }
        if (ra < 0.004) continue;
        const dy = y - C.y, D0 = d0 - dy * cy * sp;
        // tronçon visible : intersection de demi-droites (bords gauche et droit, plan proche, brume)
        let lo = -1e7, hi = 1e7; const half = (a, b) => { if (Math.abs(a) < 1e-9) { if (b < 0) hi = -1e8; } else if (a > 0) lo = Math.max(lo, -b / a); else hi = Math.min(hi, -b / a); };
        half(cy - kL * bx, dy * sy - kL * D0); half(kR * bx - cy, kR * D0 - dy * sy); half(bx, D0 - near * 1.5); half(-bx, fog1 - D0);
        if (hi - lo < 1) continue;
        const xa = C.x + lo, xb = C.x + hi, eA = C.project(xa, y), eB = C.project(xb, y), up = (st.hills ? P * 9 : hgt * 1.2) * s * Math.max(eA.k, eB.k);
        if (Math.max(eA.y, eB.y) < -M || Math.min(eA.y, eB.y) - up > H + M) continue;
        const dl = Math.hypot(eB.x - eA.x, eB.y - eA.y) || 1, nx = -(eB.y - eA.y) / dl, ny = (eB.x - eA.x) / dl;

        // abscisses : pas large dans le vide, pas fin dans les lettres et sous l’orange
        const nearFx = waves.some((w) => Math.abs(y - w.y) < w.R + P * 9) || (heat && Math.abs(y - heat.y) < heat.r * 2.6);
        const wide = nearFx ? P * 1.2 : st.hills ? P * 1.7 : P * 3.2;
        let n = 0; const put = (x) => { if (n < N) { xw[n] = x; mm[n++] = 0; } };
        const cover = []; for (const q of st.pieces) { const r = q.p.rows.get(k); if (r) for (const [a, b] of r.runs) { const A = Math.max(xa, q.p.x0 + a * q.p.step), B = Math.min(xb, q.p.x0 + b * q.p.step); if (B > A) cover.push([A, B, q, r]); } }
        cover.sort((a, b) => a[0] - b[0]);
        let x = xa;
        for (const [A, B, q, r] of cover) {
          if (B <= x) continue;
          if (A > x) { const c = Math.max(1, Math.ceil((A - x) / wide)); for (let i = 0; i < c; i++) put(x + ((A - x) * i) / c); }
          const b = Math.max(A, x), c = Math.max(1, Math.ceil((B - b) / q.p.step));
          for (let i = 0; i < c; i++) { const X = b + ((B - b) * i) / c, u = (X - q.p.x0) / q.p.step, j = Math.min(r.d.length - 2, Math.max(0, Math.floor(u))), val = r.d[j] + (r.d[j + 1] - r.d[j]) * (u - j); put(X); if (val > 0.001) mm[n - 1] = smooth(0, 1, val) * (q.amt ? q.amt(X, y) : 1); }
          x = B;
        }
        { const c = Math.max(1, Math.ceil((xb - x) / wide)); for (let i = 0; i <= c; i++) put(x + ((xb - x) * i) / c); }
        for (let i = 0; i < n; i++) {
          const X = xw[i], m = mm[i];
          let fy = -lift * m, fz = hgt * m, t = 0;
          if (st.swell) fy += st.swell(X, y);
          if (st.land) fz += st.land(X, y);
          if (heat) { const ex = X - heat.x, ey = y - heat.y, q = Math.exp(-(ex * ex + ey * ey) / (2 * heat.r * heat.r)); fy += (ey >= 0 ? 1 : -1) * P * 0.9 * q * heat.a; fz -= P * 0.9 * q * heat.a * (1 - Math.min(1, m)); t = q * heat.a * 0.95; }
          for (const w of waves) {
            const r = Math.hypot(X - w.x, y - w.y) - w.R, u = r / (P * 5);
            if (u > -3 && u < 3) { const e = Math.exp(-u * u) * w.a; fy += Math.sin(r / (P * 0.8)) * e * P * 0.9; fz += Math.cos(r / (P * 3)) * e * P * 1.7; t = Math.max(t, Math.min(1, e * 1.5) * (w.tint ?? 1)); }
          }
          fy *= 1 - s; fz *= s;
          const D = place(i, X, y, fy, fz, (kk) => lerp(st.hair, clamp(st.hair * kk, 0.45, 2.6), s) + weight * clamp(m, 0, 1.15) * kk * (1 - 0.3 * s));
          R.t[i] = t > 0.05 ? t : 0; R.a[i] = ra * (s > 0.02 ? 1 - smooth(fog0, fog1, D) : 1);
          cu[i] = s > 0.02 && (m > 0.004 || (st.hills && fz > P * 0.35)) ? 1 : 0;
          if (cu[i]) { const dx = X - C.x, v = -dx * sy + dy * cy, kg = F / Math.max(near, d0 - v * sp); R.gx[i] = W / 2 + (dx * cy + dy * sy) * kg; R.gy[i] = H / 2 + (v * cp + h * sp) * kg; }
        }
        // rideau : la face avant cache les rangées de derrière
        for (let i = 0; i < n;) { while (i < n && !cu[i]) i++; const i0 = i; while (i < n && cu[i]) i++; if (i - i0 > 1) out.curtain(R, i0, i); }
        out.line(R, 0, n, nx, ny);
      }
      if (!ruled) ruler();
      out.end();
    }
    return { size, render, gl: !!out.gl, destroy() { out.lose(); }, get lost() { return out.lost; } };
  }

  /* ---------------- La souris : une flèche découpée dans une plaque, posée sur le plan ----------------
     m : { x, y, z (pointe), ground (hauteur du sol), size (échelle du monde), turn (rotation à plat), nose (cabrage), roll, press (0…1) } */
  const ARROW = [[0, 0], [0, 23.4], [6.4, 17.6], [10.6, 27.4], [15.2, 25.4], [11, 15.8], [19.8, 15.3]], THICK = 3.6; // la silhouette de la v5, choisie par le porteur ; plaque un peu plus fine (5,2 en v5)
  const EYES = { x: 5.9, y: 11.6, gap: 2.55, r: 2.1, pupil: 1.15 };
  function cursor(canvas, maxDpr) {
    const g = canvas.getContext('2d'); let S = 0, dpr = 1;
    function size(s) { dpr = Math.min(maxDpr || 2, window.devicePixelRatio || 1); S = Math.round(s); canvas.width = canvas.height = Math.round(S * dpr); canvas.style.width = canvas.style.height = S + 'px'; }
    /* m.look : [-1…1, -1…1] direction du regard ; m.lid : 0 = œil ouvert, 1 = fermé */
    function draw(C, m, col) {
      const c = C.project(m.x, m.y, m.z), ct = Math.cos(m.turn), st = Math.sin(m.turn), cn = Math.cos(m.nose || 0), sn = Math.sin(m.nose || 0), cr = Math.cos(m.roll || 0), sr = Math.sin(m.roll || 0);
      canvas.style.transform = `translate(${(c.x - S / 2).toFixed(2)}px, ${(c.y - S / 2).toFixed(2)}px)`;
      const ox = c.x - S / 2, oy = c.y - S / 2, s = C.tilt, T = THICK * (1 - 0.55 * (m.press || 0)), SH = ARROW;
      // axe de la flèche : de la queue vers la pointe ; cabrer la flèche la fait tourner autour de sa pointe
      const ax = 0.44, ay = 0.9, at = (lx, ly, lz, flat) => {
        const al = lx * ax + ly * ay, ac = -lx * ay + ly * ax, u = al * cn + lz * sn, z1 = -al * sn + lz * cn, w = ac * cr - z1 * sr, z2 = ac * sr + z1 * cr;
        const X = (u * ax - w * ay) * m.size, Y = (u * ay + w * ax) * m.size;
        const p = C.project(m.x + X * ct - Y * st, m.y + X * st + Y * ct, flat ? m.ground : m.z + z2 * m.size); return [p.x - ox, p.y - oy, p.D];
      };
      const path = (P) => { g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); };
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, S, S); g.lineJoin = 'round';
      const px = m.size * c.k; // taille d’une unité à l’écran
      const eyes = (z) => {
        const lk = m.look || [0, 0], op = 1 - (m.lid || 0);
        for (const e of [-1, 1]) {
          const ex = EYES.x + e * EYES.gap * ay, ey = EYES.y - e * EYES.gap * ax, disc = (r, dx, dy, k) => path(Array.from({ length: 18 }, (_, i) => { const q = (i / 18) * 6.283, a = Math.cos(q) * r * k, b = Math.sin(q) * r; return at(ex + dx + a * ax + b * ay, ey + dy + a * ay - b * ax, z); }));
          disc(EYES.r, 0, 0, Math.max(0.13, op)); g.fillStyle = '#fff'; g.fill();
          if (op > 0.35) { disc(EYES.pupil, lk[0] * 0.85, lk[1] * 0.85, op); g.fillStyle = '#111'; g.fill(); }
        }
      };
      if (s > 0.02) {
        const up = Math.max(0, m.z - m.ground) / m.size, k = 2.2 + up * 0.35;
        path(SH.map(([x, y]) => at(x + k * 0.8, y + k * 0.5, 0, true))); g.fillStyle = `rgba(17,17,17,${(0.26 * s * Math.max(0.35, 1 - up * 0.03)).toFixed(3)})`; g.fill();
        const top = SH.map(([x, y]) => at(x, y, T * s)), low = SH.map(([x, y]) => at(x, y, 0));
        path(low); g.lineWidth = 1.5 * px; g.strokeStyle = '#fff'; g.stroke();
        SH.map((_, i) => { const j = (i + 1) % SH.length; return { q: [low[i], low[j], top[j], top[i]], D: (low[i][2] + low[j][2]) / 2 }; }).sort((a, b) => b.D - a.D)
          .forEach(({ q }) => { path(q); g.fillStyle = g.strokeStyle = col.accent; g.lineWidth = 0.6; g.fill(); g.stroke(); });
        path(top); g.fillStyle = g.strokeStyle = col.ink; g.lineWidth = 0.9 * px; g.fill(); g.stroke(); eyes(T * s);
      } else { path(SH.map(([x, y]) => at(x, y, 0))); g.fillStyle = col.ink; g.strokeStyle = '#fff'; g.lineWidth = 1.5 * px; g.fill(); g.stroke(); eyes(0); }
    }
    return { size, draw };
  }

  return { piece, camera, drawer, cursor };
})();
