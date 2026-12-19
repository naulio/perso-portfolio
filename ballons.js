/* UCLICKED — la pression : un petit secret de « Ce qui est compris » (Prix de départ).
   Appuyer sur la catégorie choisie la fait gonfler doucement, toutes les lettres à la fois, dans son cadre orange
   qui, lui, ne bouge pas et ne grandit pas.
   Chaque lettre est un petit corps mou : ses quatre coins sont reliés par des ressorts (côtés et diagonales) dont la
   longueur grandit avec le gonflage. Les coins heurtent pour de vrai le cadre et les autres lettres : un coin entré
   chez une voisine en ressort, et la voisine recule d’autant. Les lettres se tassent, se penchent, s’écrasent.
   Chacune est dessinée en ballon (trait rond, reflet, couture orange) sur la forme que la physique lui laisse.
   Le calcul ne tourne que pendant le mouvement ; ensuite l’image reste figée. */
const BALLONS = (() => {
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
  const rnd = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
  const rgb = (c) => {
    if (c[0] === '#') { const h = c.length === 4 ? c.slice(1).split('').map((x) => x + x).join('') : c.slice(1, 7), n = parseInt(h, 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
    return (c.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number);
  };
  const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;

  /* span : le texte de la catégorie ; host : le conteneur positionné ; box : l’intérieur du cadre, dans host (px CSS) */
  function press(span, host, box, o = {}) {
    const P = Object.assign({ ink: '#111111', seam: '#E8432A', foil: 'rgba(255,255,255,.26)', gloss: 0.42, puff: 0.2, grow: 0.7, soft: 0.04, min: 0.3, seamF: 0.035, tIn: 2200, tOut: 800 }, o);
    const R = Math.min(2, window.devicePixelRatio || 1), cs = getComputedStyle(span), fs = parseFloat(cs.fontSize);
    const F = Math.max(48, Math.round(fs * R * 2)), s = fs / F, font = `${cs.fontStyle} ${cs.fontWeight} ${F}px ${cs.fontFamily}`;
    const sp = document.createElement('canvas'), sc = sp.getContext('2d');
    sc.font = font;
    const fm = sc.measureText('Hg'), A = fm.fontBoundingBoxAscent, D = fm.fontBoundingBoxDescent;

    /* chaque lettre part exactement de là où la page l’a posée */
    const hr = host.getBoundingClientRect(), k = hr.width / (host.offsetWidth || hr.width) || 1;
    const node = span.firstChild, txt = node && node.nodeType === 3 ? node.textContent : '', rg = document.createRange(), L = [];
    let iwM = 1, ihM = 1;
    for (let i = 0; i < txt.length; i++) {
      const c = txt[i]; if (/\s/.test(c)) continue;
      rg.setStart(node, i); rg.setEnd(node, i + 1); const r = rg.getBoundingClientRect();
      const m = sc.measureText(c), lft = m.actualBoundingBoxLeft, rgt = m.actualBoundingBoxRight, asc = m.actualBoundingBoxAscent, dsc = m.actualBoundingBoxDescent;
      const iw = Math.max(1, lft + rgt), ih = Math.max(1, asc + dsc);
      const top = (r.top - hr.top) / k, base = top + (A ? A * s : (r.height / k) * 0.8), px = (r.left - hr.left) / k - box.x, by = base - box.y;
      const rest = [px - lft * s, by - asc * s, px + rgt * s, by - asc * s, px + rgt * s, by + dsc * s, px - lft * s, by + dsc * s];
      const n = L.length, q = rest.map((v, j) => v - (rnd(n, j + 3) - 0.5) * 0.3); // un rien de désordre : sinon tout gonflerait trop sagement
      L.push({ c, lft, asc, iw, ih, rest, p: rest.slice(), q, g: 0.85 + 0.3 * rnd(n, 1), x0: 0, y0: 0, x1: 0, y1: 0 });
      iwM = Math.max(iwM, iw); ihM = Math.max(ihM, ih);
    }
    const pad = Math.ceil(P.puff * F + P.seamF * F + 3);
    sp.width = Math.ceil(iwM + 2 * pad); sp.height = Math.ceil(ihM + 2 * pad);

    const cv = document.createElement('canvas'), ctx = cv.getContext('2d'), W = box.w, H = box.h;
    cv.className = 'bl-cv'; cv.setAttribute('aria-hidden', 'true');
    Object.assign(cv.style, { left: box.x + 'px', top: box.y + 'px', width: W + 'px', height: H + 'px' });
    cv.width = Math.round(W * R); cv.height = Math.round(H * R);
    host.append(cv);
    const ink = rgb(P.ink), from = rgb(cs.color);
    let col0 = from, prog = 0, dir = 1, raf = 0, last = 0, calm = 0, tEnd = 0, alive = true;

    /* une lettre en ballon : corps, reflet, fine couture qui garde la lettre, liseré orange qui la détache des voisines */
    function sprite(l, u, rad, sF, fill) {
      const gx = pad + l.lft, gy = pad + l.asc;
      sc.setTransform(1, 0, 0, 1, 0, 0); sc.globalCompositeOperation = 'source-over'; sc.globalAlpha = 1; sc.clearRect(0, 0, sp.width, sp.height);
      sc.font = font; sc.lineJoin = 'round'; sc.lineCap = 'round'; sc.fillStyle = sc.strokeStyle = fill;
      if (rad > 0.2) { sc.lineWidth = rad * 2; sc.strokeText(l.c, gx, gy); }
      sc.fillText(l.c, gx, gy);
      if (u < 0.01) return;
      sc.globalCompositeOperation = 'source-atop';
      const hx = pad + l.iw * 0.28, hy = pad + l.ih * 0.16, g = sc.createRadialGradient(hx, hy, 0, hx, hy, Math.max(l.iw, l.ih) * 0.34 + rad * 0.6);
      g.addColorStop(0, `rgba(255,255,255,${(P.gloss * Math.min(1, u * 2)).toFixed(3)})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      sc.fillStyle = g; sc.fillRect(0, 0, sp.width, sp.height);
      sc.globalAlpha = Math.min(1, u * 1.4); sc.strokeStyle = P.foil; sc.lineWidth = F * 0.026; sc.strokeText(l.c, gx, gy); sc.globalAlpha = 1;
      if (sF > 0.1) { sc.globalCompositeOperation = 'destination-over'; sc.strokeStyle = P.seam; sc.lineWidth = (rad + sF) * 2; sc.strokeText(l.c, gx, gy); }
    }

    /* la lettre suit sa forme molle : on pose le ballon sur le parallélogramme le plus proche des quatre coins */
    function draw(u) {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
      const rad = P.puff * F * u, sF = P.seamF * F * Math.min(1, u * 3), fill = mix(col0, ink, clamp(u * 3, 0, 1));
      for (const l of L) {
        sprite(l, u, rad, sF, fill);
        const p = l.p, cw = l.iw + 2 * rad, ch = l.ih + 2 * rad, cx = pad + l.iw / 2, cy = pad + l.ih / 2;
        const ux = (p[2] - p[0] + p[4] - p[6]) / 2, uy = (p[3] - p[1] + p[5] - p[7]) / 2, vx = (p[6] - p[0] + p[4] - p[2]) / 2, vy = (p[7] - p[1] + p[5] - p[3]) / 2;
        const mx = (p[0] + p[2] + p[4] + p[6]) / 4, my = (p[1] + p[3] + p[5] + p[7]) / 4, a = ux / cw, b = uy / cw, c = vx / ch, d = vy / ch;
        ctx.setTransform(R * a, R * b, R * c, R * d, R * (mx - a * cx - c * cy), R * (my - b * cx - d * cy));
        ctx.drawImage(sp, 0, 0);
      }
    }

    /* ressort entre deux coins */
    function link(p, a, b, len, kk) {
      a *= 2; b *= 2;
      const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dd = Math.hypot(dx, dy) || 1e-6, f = ((dd - len) / dd) * 0.5 * kk;
      p[a] += dx * f; p[a + 1] += dy * f; p[b] -= dx * f; p[b + 1] -= dy * f;
    }
    /* la lettre veut sa taille de ballon et pousse doucement vers elle (ressorts mous : la pression monte sans traverser
       les voisines) ; ses deux diagonales restent égales, pour qu’elle s’écrase sans se tordre en losange */
    function shape(l, u) {
      const rad = P.puff * F * u, g = 1 + P.grow * u * l.g, w = (l.iw + 2 * rad) * s * g, h = (l.ih + 2 * rad) * s * g, p = l.p, kk = P.soft;
      for (const [a, b, len] of [[0, 1, w], [3, 2, w], [1, 2, h], [0, 3, h]]) {
        const dd = Math.hypot(p[b * 2] - p[a * 2], p[b * 2 + 1] - p[a * 2 + 1]) || 1e-6;
        link(p, a, b, len, kk * clamp(len / dd, 1, 5)); // plus elle est écrasée, plus elle pousse : la pression monte
      }
      const d = (Math.hypot(p[4] - p[0], p[5] - p[1]) + Math.hypot(p[6] - p[2], p[7] - p[3])) / 2;
      link(p, 0, 2, d, 0.3); link(p, 1, 3, d, 0.3);
    }
    /* collision entre deux lettres. Le cadre est à peine plus haut qu’elles : aucune ne peut passer par-dessus sa voisine,
       elles se poussent donc par leurs flancs, dans l’ordre de lecture. On mesure de combien chacune est entrée derrière
       le flanc de l’autre (côté droit de A, côté gauche de B) ; par le flanc le moins enfoncé, les coins entrés ressortent
       et le flanc recule d’autant. Même enfoncées profondément, deux lettres ne se traversent jamais. */
    function side(p, e, q) { // enfoncement de q derrière le côté e de p (négatif s’il y a contact)
      const b = (e + 2) & 7, ex = p[b] - p[e], ey = p[b + 1] - p[e + 1], len = Math.hypot(ex, ey) || 1e-6, nx = ey / len, ny = -ex / len;
      let m = Infinity; for (let v = 0; v < 8; v += 2) m = Math.min(m, (q[v] - p[e]) * nx + (q[v + 1] - p[e + 1]) * ny);
      return m;
    }
    function hit(A, B, st) { // A est avant B dans le mot
      const sa = side(A.p, 2, B.p), sb = side(B.p, 6, A.p); // flanc droit de A (coins 1→2), flanc gauche de B (coins 3→0)
      if (sa >= 0 || sb >= 0) return;
      const [p, q, e] = sa >= sb ? [A.p, B.p, 2] : [B.p, A.p, 6];
      const b = (e + 2) & 7, ex = p[b] - p[e], ey = p[b + 1] - p[e + 1], len = Math.hypot(ex, ey) || 1e-6, nx = ey / len, ny = (-ex / len) * 0.35; // le plafond est tout près : on se pousse surtout de côté
      for (let v = 0; v < 8; v += 2) {
        const dd = (q[v] - p[e]) * nx + (q[v + 1] - p[e + 1]) * ny; if (dd >= 0) continue;
        const t = clamp(((q[v] - p[e]) * ex + (q[v + 1] - p[e + 1]) * ey) / (len * len), 0, 1), lam = (-dd / (1 + (1 - t) * (1 - t) + t * t)) * st;
        q[v] += nx * lam; q[v + 1] += ny * lam;
        p[e] -= nx * lam * (1 - t); p[e + 1] -= ny * lam * (1 - t); p[b] -= nx * lam * t; p[b + 1] -= ny * lam * t;
      }
    }
    /* elle ne s’écrase jamais complètement (un ballon garde toujours un peu d’air) et ne se retourne jamais :
       sa gauche reste à gauche, son haut en haut */
    function floor(l, u) {
      const rad = P.puff * F * u, g = 1 + P.grow * u * l.g, w = (l.iw + 2 * rad) * s * g * P.min, h = (l.ih + 2 * rad) * s * g * P.min, p = l.p;
      for (const [a, b, ax, len] of [[0, 1, 0, w], [3, 2, 0, w], [0, 3, 1, h], [1, 2, 1, h]]) {
        const d = p[b * 2 + ax] - p[a * 2 + ax]; if (d >= len) continue;
        const f = (len - d) / 2; p[a * 2 + ax] -= f; p[b * 2 + ax] += f;
      }
    }
    /* le cadre : personne n’en sort, et on frotte contre lui */
    function walls(l, st) {
      const p = l.p, q = l.q, m = 0.5;
      for (let v = 0; v < 8; v += 2) {
        if (p[v] < m || p[v] > W - m) { p[v] = lerp(p[v], clamp(p[v], m, W - m), st); q[v + 1] = lerp(q[v + 1], p[v + 1], 0.6); }
        if (p[v + 1] < m || p[v + 1] > H - m) { p[v + 1] = lerp(p[v + 1], clamp(p[v + 1], m, H - m), st); q[v] = lerp(q[v], p[v], 0.6); }
      }
    }
    function box4(l) { const p = l.p; l.x0 = Math.min(p[0], p[2], p[4], p[6]); l.x1 = Math.max(p[0], p[2], p[4], p[6]); l.y0 = Math.min(p[1], p[3], p[5], p[7]); l.y1 = Math.max(p[1], p[3], p[5], p[7]); }

    function step(now) {
      raf = 0; if (!alive) return;
      const dt = Math.min(0.034, last ? (now - last) / 1000 : 0.016); last = now;
      prog = clamp(prog + (dir * dt * 1000) / (dir > 0 ? P.tIn : P.tOut), 0, 1);
      const u = ease(prog), st = clamp(u * 4, 0, 1), home = dir < 0 ? (1 - u) ** 2 * 0.3 : 0;
      let mv = 0;
      for (const l of L) { const p = l.p, q = l.q; for (let v = 0; v < 8; v++) { const vel = clamp((p[v] - q[v]) * 0.82, -2.5, 2.5); q[v] = p[v]; p[v] += vel; mv = Math.max(mv, Math.abs(vel)); } }
      for (let it = 0; it < 12; it++) {
        for (const l of L) shape(l, u);
        if (home) for (const l of L) for (let v = 0; v < 8; v++) l.p[v] += (l.rest[v] - l.p[v]) * home; // en se dégonflant, chaque lettre retrouve sa place
        if (st > 0.01) {
          for (const l of L) box4(l);
          for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
            const a = L[i], b = L[j];
            if (a.x1 >= b.x0 && b.x1 >= a.x0 && a.y1 >= b.y0 && b.y1 >= a.y0) hit(a, b, st);
          }
        }
        for (const l of L) floor(l, u);
        for (const l of L) walls(l, st);
      }
      draw(u);
      if (dir < 0) { if (prog <= 0) { finish(); return; } }
      else if (prog >= 1) {
        if (!tEnd) tEnd = now;
        calm = mv < 0.015 ? calm + 1 : 0;
        if (calm > 20 || now - tEnd > 2500) { last = 0; return; } // tout est tassé : l’image reste figée, plus aucun calcul
      }
      raf = requestAnimationFrame(step);
    }
    const kick = () => { if (!raf && alive) { last = 0; raf = requestAnimationFrame(step); } };

    /* dégonflée : la page reprend son texte, le dessin s’efface dans le même temps */
    function finish() {
      alive = false; for (const l of L) l.p = l.rest.slice(); draw(0);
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
