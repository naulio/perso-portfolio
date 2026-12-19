/* UCLICKED — la pression : un petit secret de « Ce qui est compris » (Prix de départ).
   Appuyer sur la catégorie choisie la fait gonfler doucement, toutes les lettres à la fois, dans son cadre orange
   qui, lui, ne bouge pas et ne grandit pas.

   Deuxième version, après le retour du porteur : « pas du tout squishy, les collisions sont brutes ; de la même texture
   que le bandeau, de plus mou ; et qu’elles remplissent un peu plus ».
   - Chaque lettre est un petit corps mou : un treillis de points (trois rangées) qui tient à sa surface. Écrasée d’un côté,
     elle gonfle de l’autre ; elle tremble un peu, puis se pose, comme le ruban qu’on lâche.
   - Les lettres se heurtent pour de vrai, entre elles et contre le cadre : un point entré chez une voisine en ressort et
     repousse son bord. Ensemble, elles visent plus de surface que le cadre n’en offre : elles finissent par le remplir.
   - Le dessin : le vrai contour de la lettre (CONTOUR), plié en douceur par le treillis, plein et mat comme le ruban,
     un liseré blanc entre voisines.
   Le calcul ne tourne que pendant le mouvement ; ensuite l’image reste figée. */
const BALLONS = (() => {
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t * t * (3 - 2 * t);
  const rgb = (c) => {
    if (c[0] === '#') { const h = c.length === 4 ? c.slice(1).split('').map((x) => x + x).join('') : c.slice(1, 7), n = parseInt(h, 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
    return (c.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number);
  };
  const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;

  /* le contour d’une lettre, une fois pour toutes (CONTOUR suit le bord réel du glyphe : boucles extérieures et trous) */
  const cache = new Map();
  function glyph(font, c) {
    const key = font.css + '|' + c; if (cache.has(key)) return cache.get(key);
    const loops = typeof CONTOUR !== 'undefined' ? CONTOUR.text(font, c, 0, 0) : [];
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    loops.forEach((l) => { x0 = Math.min(x0, l.x0); y0 = Math.min(y0, l.y0); x1 = Math.max(x1, l.x1); y1 = Math.max(y1, l.y1); });
    const g = loops.length ? { loops: loops.map((l) => Float64Array.from(l.p)), x0, y0, x1, y1 } : null;
    cache.set(key, g); return g;
  }

  /* span : le texte de la catégorie ; host : le conteneur positionné ; box : l’intérieur du cadre, dans host (px CSS) */
  function press(span, host, box, o = {}) {
    const P = Object.assign({
      ink: '#111111', bg: '#ffffff',
      puff: 0.15,   // l’épaisseur prise par le trait, en fraction de la taille du texte : la lettre s’arrondit, ses trous se ferment
      fill: 1.22,   // surface visée par toutes les lettres, rapportée à celle du cadre : au-delà de 1, elles le remplissent
      seam: 1.1,    // liseré blanc entre voisines (px)
      keep: 0.07,   // mémoire de la forme : faible, la lettre est molle
      air: 0.42,    // tenue de la surface : forte, la lettre ne se laisse pas aplatir, elle gonfle ailleurs
      damp: 0.972,  // amortissement : assez peu pour trembler, assez pour se poser
      up: 0.008,
      line: 0.03,   // elle reste sur sa ligne : une lettre fine pincée entre deux grosses ne monte pas sur leurs épaules    // elle revient doucement debout : elle peut se pencher, pas se coucher sur sa voisine
      tIn: 2800, tOut: 900,
    }, o);
    const R = Math.min(2, window.devicePixelRatio || 1), cs = getComputedStyle(span), fs = parseFloat(cs.fontSize);
    const font = { css: `${cs.fontStyle} ${cs.fontWeight} ${fs}px ${cs.fontFamily}`, stretch: cs.fontStretch };
    const mc = document.createElement('canvas').getContext('2d'); mc.font = font.css;
    const ASC = mc.measureText('Hg').fontBoundingBoxAscent;

    /* chaque lettre part exactement de là où la page l’a posée */
    const hr = host.getBoundingClientRect(), k = hr.width / (host.offsetWidth || hr.width) || 1;
    const node = span.firstChild, txt = node && node.nodeType === 3 ? node.textContent : '', rg = document.createRange(), L = [];
    const W = box.w, H = box.h, rad1 = P.puff * fs, NY = 3;
    for (let i = 0; i < txt.length; i++) {
      const c = txt[i]; if (/\s/.test(c)) continue;
      const g = glyph(font, c); if (!g) continue;
      rg.setStart(node, i); rg.setEnd(node, i + 1); const r = rg.getBoundingClientRect();
      const ox = (r.left - hr.left) / k - box.x, base = (r.top - hr.top) / k + (ASC || (r.height / k) * 0.8) - box.y;
      const iw = Math.max(1, g.x1 - g.x0), ih = Math.max(1, g.y1 - g.y0);
      const nx = clamp(Math.round((NY * (iw + 2 * rad1)) / (ih + 2 * rad1)), 1, 4), N = (nx + 1) * (NY + 1);
      const per = []; // le tour de la lettre, dans le sens des aiguilles d’une montre
      for (let a = 0; a <= nx; a++) per.push(a);
      for (let b = 1; b <= NY; b++) per.push(b * (nx + 1) + nx);
      for (let a = nx - 1; a >= 0; a--) per.push(NY * (nx + 1) + a);
      for (let b = NY - 1; b >= 1; b--) per.push(b * (nx + 1));
      const l = { g, iw, ih, nx, N, per, cx: ox + (g.x0 + g.x1) / 2, cy: base + (g.y0 + g.y1) / 2, p: new Float64Array(N * 2), q: new Float64Array(N * 2), ext: new Float64Array((nx + 3) * (NY + 3) * 2), x0: 0, y0: 0, x1: 0, y1: 0 };
      for (let b = 0; b <= NY; b++) for (let a = 0; a <= nx; a++) { const v = (b * (nx + 1) + a) * 2; l.p[v] = l.cx + (a / nx - 0.5) * iw; l.p[v + 1] = l.cy + (b / NY - 0.5) * ih; }
      l.q.set(l.p); L.push(l);
    }
    let sumA = 0; for (const l of L) sumA += (l.iw + 2 * rad1) * (l.ih + 2 * rad1);
    L.forEach((l, i) => { l.d0 = i + 1 < L.length ? L[i + 1].cx - l.cx : 0; });
    const GM = clamp(Math.sqrt((P.fill * W * H) / (sumA || 1)), 1.08, 3); // la taille visée au bout du gonflage

    const cv = document.createElement('canvas'), ctx = cv.getContext('2d');
    cv.className = 'bl-cv'; cv.setAttribute('aria-hidden', 'true');
    Object.assign(cv.style, { left: box.x + 'px', top: box.y + 'px', width: W + 'px', height: H + 'px' });
    cv.width = Math.round(W * R); cv.height = Math.round(H * R);
    host.append(cv);
    const ink = rgb(P.ink), from = rgb(cs.color);
    let col0 = from, prog = 0, dir = 1, raf = 0, calm = 0, tEnd = 0, alive = true;

    /* taille de ballon visée, selon le gonflage u */
    const size = (l, u) => { const rad = rad1 * u, G = lerp(1, GM, u); return [(l.iw + 2 * rad) * G, (l.ih + 2 * rad) * G]; };
    /* la place de repos : droite, à l’endroit d’origine ; on y tire les points de poids f (1 = on les y pose) */
    function home(l, u, f) {
      const [w, h] = size(l, u), p = l.p, n1 = l.nx + 1;
      for (let b = 0; b <= NY; b++) for (let a = 0; a <= l.nx; a++) {
        const v = (b * n1 + a) * 2; p[v] += (l.cx + (a / l.nx - 0.5) * w - p[v]) * f; p[v + 1] += (l.cy + (b / NY - 0.5) * h - p[v + 1]) * f;
      }
    }

    /* chaque case du treillis garde un peu sa forme (elle peut tourner, pas se déformer) … */
    function keep(l, cw, ch, kk) {
      const p = l.p, n1 = l.nx + 1, rx = [-cw / 2, cw / 2, cw / 2, -cw / 2], ry = [-ch / 2, -ch / 2, ch / 2, ch / 2], id = [0, 0, 0, 0];
      for (let b = 0; b < NY; b++) for (let a = 0; a < l.nx; a++) {
        id[0] = (b * n1 + a) * 2; id[1] = id[0] + 2; id[2] = ((b + 1) * n1 + a + 1) * 2; id[3] = id[2] - 2;
        let mx = 0, my = 0; for (let m = 0; m < 4; m++) { mx += p[id[m]]; my += p[id[m] + 1]; } mx /= 4; my /= 4;
        let sn = 0, cn = 0; for (let m = 0; m < 4; m++) { const dx = p[id[m]] - mx, dy = p[id[m] + 1] - my; sn += rx[m] * dy - ry[m] * dx; cn += rx[m] * dx + ry[m] * dy; }
        const t = Math.atan2(sn, cn), c = Math.cos(t), s = Math.sin(t);
        for (let m = 0; m < 4; m++) { const v = id[m]; p[v] += (mx + rx[m] * c - ry[m] * s - p[v]) * kk; p[v + 1] += (my + rx[m] * s + ry[m] * c - p[v + 1]) * kk; }
      }
    }
    /* … et tient fort à sa surface : écrasée, elle pousse ailleurs (c’est l’air du ballon) */
    function air(l, At, kk) {
      const p = l.p, n1 = l.nx + 1;
      for (let b = 0; b < NY; b++) for (let a = 0; a < l.nx; a++) {
        const i0 = (b * n1 + a) * 2, i1 = i0 + 2, i2 = ((b + 1) * n1 + a + 1) * 2, i3 = i2 - 2;
        const ax = p[i0], ay = p[i0 + 1], bx = p[i1], by = p[i1 + 1], cx = p[i2], cy = p[i2 + 1], dx = p[i3], dy = p[i3 + 1];
        const A = 0.5 * (ax * by - bx * ay + bx * cy - cx * by + cx * dy - dx * cy + dx * ay - ax * dy);
        const g0x = 0.5 * (by - dy), g0y = 0.5 * (dx - bx), g1x = 0.5 * (cy - ay), g1y = 0.5 * (ax - cx), g2x = 0.5 * (dy - by), g2y = 0.5 * (bx - dx), g3x = 0.5 * (ay - cy), g3y = 0.5 * (cx - ax);
        const sg = g0x * g0x + g0y * g0y + g1x * g1x + g1y * g1y + g2x * g2x + g2y * g2y + g3x * g3x + g3y * g3y; if (sg < 1e-9) continue;
        const lam = ((A - At) / sg) * kk;
        p[i0] -= g0x * lam; p[i0 + 1] -= g0y * lam; p[i1] -= g1x * lam; p[i1 + 1] -= g1y * lam; p[i2] -= g2x * lam; p[i2 + 1] -= g2y * lam; p[i3] -= g3x * lam; p[i3 + 1] -= g3y * lam;
      }
    }
    function bounds(l) {
      const p = l.p; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const v of l.per) { const x = p[v * 2], y = p[v * 2 + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      l.x0 = x0; l.y0 = y0; l.x1 = x1; l.y1 = y1;
    }
    /* une vraie collision : chaque point du tour de A entré dans B en ressort par le bord le plus proche, et ce bord recule
       d’autant. Rien n’est poussé d’un coup : chaque passe n’en fait qu’une part, la lettre molle absorbe le reste. */
    function into(A, B, st) {
      const pa = A.p, pb = B.p, pr = B.per, n = pr.length;
      for (const v of A.per) {
        const x = pa[v * 2], y = pa[v * 2 + 1]; if (x < B.x0 || x > B.x1 || y < B.y0 || y > B.y1) continue;
        let inside = false;
        for (let e = 0, f = n - 1; e < n; f = e++) { const xe = pb[pr[e] * 2], ye = pb[pr[e] * 2 + 1], xf = pb[pr[f] * 2], yf = pb[pr[f] * 2 + 1]; if (ye > y !== yf > y && x < ((xf - xe) * (y - ye)) / (yf - ye) + xe) inside = !inside; }
        if (!inside) continue;
        let best = 1e9, bi = 0, bj = 0, bt = 0, bx = 0, by = 0;
        for (let e = 0; e < n; e++) {
          const i = pr[e] * 2, j = pr[(e + 1) % n] * 2, ex = pb[j] - pb[i], ey = pb[j + 1] - pb[i + 1], ll = ex * ex + ey * ey || 1e-9;
          const t = clamp(((x - pb[i]) * ex + (y - pb[i + 1]) * ey) / ll, 0, 1), qx = pb[i] + ex * t, qy = pb[i + 1] + ey * t, d = (qx - x) ** 2 + 5 * (qy - y) ** 2; // le cadre est bas : on ressort plutôt par le côté que par-dessus
          if (d < best) { best = d; bi = i; bj = j; bt = t; bx = qx; by = qy; }
        }
        const d = Math.hypot(bx - x, by - y) + 0.15;
        const nx = (bx - x) / d, ny = (by - y) / d, lam = (d / (1 + (1 - bt) ** 2 + bt * bt)) * st;
        pa[v * 2] += nx * lam; pa[v * 2 + 1] += ny * lam;
        pb[bi] -= nx * lam * (1 - bt); pb[bi + 1] -= ny * lam * (1 - bt); pb[bj] -= nx * lam * bt; pb[bj + 1] -= ny * lam * bt;
      }
    }
    /* l’ordre de lecture tient : une lettre peut se serrer contre sa voisine, jamais la doubler */
    const mid = (l) => { let s = 0; for (let v = 0; v < l.N * 2; v += 2) s += l.p[v]; return s / l.N; };
    function order(u) {
      for (let i = 0; i + 1 < L.length; i++) {
        const A = L[i], B = L[i + 1], gap = Math.min(A.d0 * 0.9, 0.3 * (size(A, u)[0] + size(B, u)[0]) / 2), dx = mid(B) - mid(A); if (dx >= gap) continue;
        const f = (gap - dx) / 2; for (let v = 0; v < A.N * 2; v += 2) A.p[v] -= f; for (let v = 0; v < B.N * 2; v += 2) B.p[v] += f;
      }
    }
    function upright(l, kk) {
      const p = l.p, n1 = l.nx + 1; let ax = 0, ay = 0, mx = 0, my = 0;
      for (let b = 0; b <= NY; b++) { const i = b * n1 * 2, j = (b * n1 + l.nx) * 2; ax += p[j] - p[i]; ay += p[j + 1] - p[i + 1]; }
      for (let v = 0; v < l.N * 2; v += 2) { mx += p[v]; my += p[v + 1]; } mx /= l.N; my /= l.N;
      const t = -Math.atan2(ay, ax) * kk, c = Math.cos(t), s = Math.sin(t);
      for (let v = 0; v < l.N * 2; v += 2) { const dx = p[v] - mx, dy = p[v + 1] - my; p[v] = mx + dx * c - dy * s; p[v + 1] = my + dx * s + dy * c; }
    }
    function line(l, kk) { let my = 0; for (let v = 1; v < l.N * 2; v += 2) my += l.p[v]; const f = (H / 2 - my / l.N) * kk; for (let v = 1; v < l.N * 2; v += 2) l.p[v] += f; }
    /* le cadre : personne n’en sort, et on frotte un peu contre lui */
    function walls(l) {
      const p = l.p, q = l.q, m = 0.6;
      for (let v = 0; v < l.N * 2; v += 2) {
        if (p[v] < m || p[v] > W - m) { p[v] = clamp(p[v], m, W - m); q[v + 1] = lerp(q[v + 1], p[v + 1], 0.35); }
        if (p[v + 1] < m || p[v + 1] > H - m) { p[v + 1] = clamp(p[v + 1], m, H - m); q[v] = lerp(q[v], p[v], 0.35); }
      }
    }

    function step(now, dt) {
      prog = clamp(prog + (dir * dt) / (dir > 0 ? P.tIn : P.tOut), 0, 1);
      const u = ease(prog), st = clamp(u * 5, 0, 1), hm = dir < 0 ? (1 - u) * (1 - u) * 0.22 : 0;
      let mv = 0;
      for (let sub = 0; sub < 2; sub++) {
        for (const l of L) { const p = l.p, q = l.q; for (let v = 0; v < l.N * 2; v++) { const vel = clamp((p[v] - q[v]) * P.damp, -3, 3); q[v] = p[v]; p[v] += vel; if (Math.abs(vel) > mv) mv = Math.abs(vel); } }
        for (let it = 0; it < 6; it++) {
          for (const l of L) { const [w, h] = size(l, u), cw = w / l.nx, ch = h / NY; keep(l, cw, ch, P.keep); air(l, cw * ch, P.air); if (hm) home(l, u, hm); }
          if (st > 0.01) {
            for (const l of L) bounds(l);
            for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
              const a = L[i], b = L[j]; if (a.x1 < b.x0 || b.x1 < a.x0 || a.y1 < b.y0 || b.y1 < a.y0) continue;
              into(a, b, st); bounds(a); bounds(b); into(b, a, st);
            }
          }
          order(u); for (const l of L) { upright(l, P.up * u); line(l, P.line * u * u); } // au début, rien ne bouge : la ligne de base reste celle du texte
          for (const l of L) walls(l);
        }
      }
      return [u, mv];
    }

    /* le dessin : le contour de la lettre plié par le treillis (spline de Catmull-Rom, sans cassure), plein comme le ruban */
    function grid(l) { // le treillis prolongé d’une case tout autour, pour que la spline aille jusqu’aux bords
      const p = l.p, n1 = l.nx + 1, e = l.ext, nw = l.nx + 3;
      const at = (a, b, c) => {
        if (a < 0) return 2 * at(0, b, c) - at(1, b, c); if (a > l.nx) return 2 * at(l.nx, b, c) - at(l.nx - 1, b, c);
        if (b < 0) return 2 * at(a, 0, c) - at(a, 1, c); if (b > NY) return 2 * at(a, NY, c) - at(a, NY - 1, c);
        return p[(b * n1 + a) * 2 + c];
      };
      for (let b = -1; b <= NY + 1; b++) for (let a = -1; a <= l.nx + 1; a++) { const v = ((b + 1) * nw + a + 1) * 2; e[v] = at(a, b, 0); e[v + 1] = at(a, b, 1); }
    }
    const wx = [0, 0, 0, 0], wy = [0, 0, 0, 0];
    const cr = (t, w) => { const t2 = t * t, t3 = t2 * t; w[0] = (-t3 + 2 * t2 - t) / 2; w[1] = (3 * t3 - 5 * t2 + 2) / 2; w[2] = (-3 * t3 + 4 * t2 + t) / 2; w[3] = (t3 - t2) / 2; };
    function area(l) { const p = l.p, r = l.per; let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += p[r[j] * 2] * p[r[i] * 2 + 1] - p[r[i] * 2] * p[r[j] * 2 + 1]; return Math.abs(s) / 2; }
    function draw(u) {
      ctx.setTransform(R, 0, 0, R, 0, 0); ctx.clearRect(0, 0, W, H); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      const rad = rad1 * u, col = mix(col0, ink, clamp(u * 3, 0, 1)), seam = P.seam * clamp(u * 4, 0, 1);
      for (const l of L) {
        grid(l);
        const e = l.ext, nw = l.nx + 3, bw = l.iw + 2 * rad, bh = l.ih + 2 * rad, g = l.g;
        ctx.beginPath();
        for (const lp of g.loops) {
          for (let m = 0; m < lp.length; m += 2) {
            const gx = ((rad + lp[m] - g.x0) / bw) * l.nx, gy = ((rad + lp[m + 1] - g.y0) / bh) * NY;
            const a0 = clamp(Math.floor(gx), 0, l.nx - 1), b0 = clamp(Math.floor(gy), 0, NY - 1);
            cr(gx - a0, wx); cr(gy - b0, wy);
            let X = 0, Y = 0;
            for (let jb = 0; jb < 4; jb++) { const row = (b0 + jb) * nw + a0; for (let ia = 0; ia < 4; ia++) { const w = wy[jb] * wx[ia], v = (row + ia) * 2; X += w * e[v]; Y += w * e[v + 1]; } }
            if (m) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
          }
          ctx.closePath();
        }
        const rp = rad * Math.sqrt(area(l) / (bw * bh)); // le trait suit l’échelle prise par la lettre
        if (seam > 0.05) { ctx.strokeStyle = P.bg; ctx.lineWidth = 2 * (rp + seam); ctx.stroke(); }
        ctx.fillStyle = col; ctx.fill('evenodd');
        if (rp > 0.05) { ctx.strokeStyle = col; ctx.lineWidth = 2 * rp; ctx.stroke(); }
      }
    }

    let last = 0;
    function frame(now) {
      raf = 0; if (!alive) return;
      const dt = Math.min(34, last ? now - last : 16); last = now;
      const [u, mv] = step(now, dt);
      draw(u);
      if (dir < 0) { if (prog <= 0) { finish(); return; } }
      else if (prog >= 1) {
        if (!tEnd) tEnd = now;
        calm = mv < 0.02 ? calm + 1 : 0;
        if (calm > 24 || now - tEnd > 4000) { last = 0; return; } // tout est posé : l’image reste figée, plus aucun calcul
      }
      raf = requestAnimationFrame(frame);
    }
    const kick = () => { if (!raf && alive) { last = 0; raf = requestAnimationFrame(frame); } };

    /* dégonflée : la page reprend son texte, le dessin s’efface dans le même temps */
    function finish() {
      alive = false; for (const l of L) home(l, 0, 1); draw(0);
      span.style.transition = ''; span.style.color = '';
      cv.style.transition = 'opacity .22s'; cv.style.opacity = '0'; setTimeout(() => cv.remove(), 260);
    }

    draw(0); span.style.transition = 'none'; span.style.color = 'transparent'; // le texte passe au dessin sans bouger d’un pixel
    kick();
    return {
      get alive() { return alive; },
      inflate() { if (!alive) return; dir = 1; tEnd = 0; calm = 0; col0 = from; kick(); },
      deflate(col) { if (!alive) return; if (col) col0 = rgb(col); dir = -1; calm = 0; kick(); },
      kill() {
        if (!alive) return; alive = false; cancelAnimationFrame(raf); raf = 0; cv.remove();
        span.style.transition = 'none'; span.style.color = ''; requestAnimationFrame(() => { span.style.transition = ''; });
      },
    };
  }
  return { press };
})();
