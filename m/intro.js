/* UCLICKED — version téléphone : l’intro, au format de votre écran (environ 10 s).
   Vous touchez : la souris tombe à cet endroit. Elle mesure votre écran et en trace le cadre, cote comprise (vos vrais pixels).
   Elle écrit « Bon, vous avez cliqué. » ligne par ligne, de gauche à droite, oublie l’accent puis revient le poser.
   La page descend jusqu’au prix, remonte ; elle dessine le vrai bouton, appuie dessus, et l’appli apparaît autour.
   Pour finir, elle saute dans la barre d’onglets, où elle reste.
   Visites suivantes : elle dort sur l’onglet, se réveille, et le titre se lève dans son sillage (2 s). */
const MINTRO = (() => {
  const { clamp } = TRAME;
  const lerp = (a, b, u) => a + (b - a) * u;
  const OR = '#E8432A';
  const F = {
    SINK: 420, LAND: 380, OPEN: 560, TL0: 1000, TL1: 1330, DR1: 2300, SNAP: 2620,
    L: [[2880, 3300], [3500, 3880], [4080, 4460], [4660, 5180]],
    ACC0: 5260, ACC1: 5640, ACC2: 5820, S0: 5960, S1: 6680, P0: 6700, P1: 7230, B0: 7330, B1: 8000,
    BT0: 8040, BT1: 8640, FILL: 8800, PRESS: 8880, UI: 9120, PK0: 9300, PK1: 9800, END: 9880,
  };
  const FILM_S = 0.94;
  const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);

  function play(A, o = {}) {
    return new Promise((done) => {
      const { EZ } = A, W = A.W, H = A.H, T = A.T, pagesEl = document.getElementById('pages');
      if (!T || !W) { done(); return; }
      pagesEl.inert = true; pagesEl.scrollTop = 0;
      if (o.short) { short(A, () => { pagesEl.inert = false; done(); }); return; }

      /* ---------------- Mise en place ---------------- */
      const el = document.createElement('div'); el.className = 'intro'; el.dataset.s = 'idle';
      el.innerHTML = `<canvas class="it-l" aria-hidden="true"></canvas><canvas class="it-s" aria-hidden="true"></canvas><canvas class="it-p" aria-hidden="true"></canvas><button class="it-hit" type="button" aria-label="uclicked : toucher pour lancer l’intro"></button><p class="it-hint" aria-hidden="true">Touchez, ça ne mord pas</p><button class="it-skip" type="button">Passer l’intro</button>`;
      document.body.append(el);
      const cvL = el.querySelector('.it-l'), cvP = el.querySelector('.it-p'), DL = TRAME.drawer(cvL, 2), g = cvP.getContext('2d');
      DL.size(W, H); const dpr = Math.min(2, window.devicePixelRatio || 1); cvP.width = Math.round(W * dpr); cvP.height = Math.round(H * dpr);
      A.setIntro('film'); A.home.hidden = true;

      const setFont = (gg, f) => { gg.font = f.css; if ('fontStretch' in gg) gg.fontStretch = f.stretch || 'normal'; };
      const DISP = (fs, st) => ({ css: `900 ${fs.toFixed(1)}px Anybody, "Arial Black", sans-serif`, stretch: st || 'normal' });
      const layer = (font, text, x, y) => { const m = TRAME.measure(font, text); return TRAME.layer(T.sc, { x: x - 6, y: y - m.asc - 8, s: Math.max(m.w + 12, m.asc + m.desc + 16) }, (gg, bx, by) => { setFont(gg, font); gg.fillStyle = '#fff'; gg.fillText(text, bx + 6, by + 8 + m.asc); }); };
      // le nom, sur l’écran d’ouverture : vu de loin (zoom Z0), il est écrit en grand dans le champ, donc lisible ; le toucher fait plonger la vue
      const Z0 = 0.4, toS = (x, y, z) => ({ x: W / 2 + (x - W / 2) / z, y: H / 2 + (y - H / 2) / z });
      const fW = DISP(100, 'semi-expanded'), fsI = Math.min(H * 0.1, (W * 0.8 * 100) / TRAME.measure(fW, 'uclicked').w);
      const fIS = DISP(fsI / Z0, 'semi-expanded'), mI = { w: TRAME.measure(fIS, 'uclicked').w * Z0 }, xI = (W - mI.w) / 2, yI = H * 0.46;
      const sI = toS(xI, yI, Z0), WL = layer(fIS, 'uclicked', sI.x, sI.y);
      const DIVE = 600; // la plongée : l’image de l’ouverture s’agrandit (carte graphique) et s’efface sur le film, déjà à sa taille
      // le prix, un écran plus bas
      const fP0 = DISP(100), wP0 = TRAME.measure(fP0, '400 €').w, fsP = Math.min((W * 0.86 * 100) / wP0, H * 0.3), fP = DISP(fsP), mP = TRAME.measure(fP, '400 €');
      const xP = (W - mP.w) / 2, yP = H + H * 0.56, PL = layer(fP, '400 €', xP, yP), CP = CONTOUR.text(fP, '400 €', xP, yP);
      // les contours du titre ; l’accent de « cliqué » à part
      const L3 = T.lines[3], xh = TRAME.measure(L3.font, 'x').asc, xE0 = L3.x + TRAME.measure(L3.font, 'cliqu').w, xE1 = xE0 + TRAME.measure(L3.font, 'é').w;
      const CT = T.lines.map((L) => CONTOUR.text(L.font, L.t, L.x, L.y));
      const isAcc = (lp) => lp.x0 > xE0 - 4 && lp.x1 < xE1 + 4 && lp.y1 < L3.y - xh * 0.98;
      const ACC = CT[3].filter(isAcc); CT[3] = CT[3].filter((lp) => !isAcc(lp));
      const accBox = ACC.length ? { x0: Math.min(...ACC.map((l) => l.x0)), x1: Math.max(...ACC.map((l) => l.x1)), y0: Math.min(...ACC.map((l) => l.y0)), y1: Math.max(...ACC.map((l) => l.y1)) } : { x0: xE0, x1: xE1, y0: L3.y - xh - T.fs * 0.2, y1: L3.y - xh };
      const inAcc = (x, y) => x > accBox.x0 - 3 && x < accBox.x1 + 3 && y < L3.y - xh * 0.98;
      // le bouton, à sa vraie place
      const cta = A.cta(), PILL = CONTOUR.pill(cta.x, cta.y, cta.w, cta.h);
      const stand = A.mouse.standAt(0);

      /* ---------------- Les trajets ---------------- */
      let tap = { x: W / 2, y: H * 0.56 };
      const C0 = { x: 14, y: 14 }, C1 = { x: W - 14, y: H - 14 }, Q1 = { x: W * 0.68, y: H * 0.7 };
      const wY = (L) => L.y - L.asc * 0.42;
      const LS = T.lines.map((L) => ({ x: L.x - 4, y: wY(L) })), LE = T.lines.map((L) => ({ x: L.x + L.w + 4, y: wY(L) }));
      const ACCP = { x: (accBox.x0 + accBox.x1) / 2, y: (accBox.y0 + accBox.y1) / 2 };
      const PS = { x: xP - 4, y: yP - mP.asc * 0.42 }, PE = { x: xP + mP.w + 4, y: PS.y }, CS = { x: cta.x + 2, y: cta.y + cta.h / 2 };
      const glide = (u, p, q, h) => { const e = EZ.io(u); return { x: lerp(p.x, q.x, e), y: lerp(p.y, q.y, e), z: Math.sin(Math.PI * u) * h }; };
      const writeU = (u) => u * 0.72 + u * u * (3 - 2 * u) * 0.28; // presque constant, adouci aux deux bouts
      const penX = (i, t) => { const [a, b] = F.L[i]; return lerp(LS[i].x, LE[i].x, writeU(seg(t, a, b))); };
      const pricePX = (t) => lerp(PS.x, PE.x, writeU(seg(t, F.P0, F.P1)));
      const camAt = (t) => (t < F.S0 ? 0 : t < F.S1 ? H * EZ.io(seg(t, F.S0, F.S1)) : t < F.B0 ? H : H * (1 - EZ.io(seg(t, F.B0, F.B1))));

      function mouseAt(t) {
        const m = { x: tap.x, y: tap.y, z: 0, lid: 0, press: 0, s: FILM_S, look: null };
        if (t < F.LAND) { const u = t / F.LAND; m.z = 34 * (1 - u * u); m.lid = 1; }
        else if (t < F.OPEN) { const u = seg(t, F.LAND, F.LAND + 110); m.press = Math.sin(Math.PI * u); m.lid = 1 - seg(t, F.OPEN - 90, F.OPEN); }
        else if (t < F.TL0) { m.look = t < 700 ? [-1, 0.15] : t < 840 ? [1, 0.15] : [0, 0.5]; }
        else if (t < F.TL1) Object.assign(m, glide(seg(t, F.TL0, F.TL1), tap, C0, 16));
        else if (t < F.DR1) { const e = EZ.io(seg(t, F.TL1, F.DR1)); m.x = lerp(C0.x, C1.x, e); m.y = lerp(C0.y, C1.y, e); }
        else if (t < F.SNAP) Object.assign(m, glide(seg(t, F.DR1, F.SNAP), C1, Q1, 12));
        else if (t < F.L[0][0]) Object.assign(m, glide(seg(t, F.SNAP, F.L[0][0]), Q1, LS[0], 20));
        else if (t < F.ACC0) {
          let i = 0; while (i < 3 && t >= F.L[i + 1][0]) i++;
          const [a, b] = F.L[i];
          if (t <= b) { const u = seg(t, a, b), L = T.lines[i]; m.x = penX(i, t); m.y = wY(L) + Math.sin(u * Math.PI * (L.t.length * 1.5)) * L.asc * 0.2 * Math.sin(Math.PI * u); m.look = [1, 0.1]; }
          else if (i < 3) Object.assign(m, glide(seg(t, b, F.L[i + 1][0]), LE[i], LS[i + 1], 22));
          else { m.x = LE[3].x; m.y = LE[3].y; m.look = [-1, -0.5]; }
        }
        else if (t < F.ACC1) { if (t < F.ACC0 + 160) { m.x = LE[3].x; m.y = LE[3].y; m.look = [-1, -0.6]; } else Object.assign(m, glide(seg(t, F.ACC0 + 160, F.ACC1), LE[3], ACCP, 24)); }
        else if (t < F.S0) { m.x = ACCP.x; m.y = ACCP.y; m.press = Math.sin(Math.PI * seg(t, F.ACC1, F.ACC1 + 150)); m.look = t > F.ACC2 ? [0.2, 1] : [0, 0.4]; }
        else if (t < F.P0) Object.assign(m, glide(seg(t, F.S0, F.P0), ACCP, PS, 12));
        else if (t < F.P1) { const u = seg(t, F.P0, F.P1); m.x = pricePX(t); m.y = PS.y + Math.sin(u * Math.PI * 7) * mP.asc * 0.18 * Math.sin(Math.PI * u); m.look = [1, 0]; }
        else if (t < F.B0) { m.x = PE.x; m.y = PE.y; m.look = [0, -1]; }
        else if (t < F.B1) Object.assign(m, glide(seg(t, F.B0, F.B1), PE, CS, 18));
        else if (t < F.BT1) { const p = CONTOUR.at(PILL, EZ.io(seg(t, F.BT0, F.BT1))); m.x = p.x; m.y = p.y; }
        else if (t < F.PK0) { m.x = CS.x; m.y = CS.y; m.press = t > F.PRESS ? Math.sin(Math.PI * seg(t, F.PRESS, F.PRESS + 200)) : 0; m.look = t > F.UI ? [0, 1] : [0.4, 0]; }
        else { const st = { x: stand.x, y: stand.y }; Object.assign(m, glide(seg(t, F.PK0, F.PK1), CS, st, 26)); m.s = lerp(FILM_S, stand.s, EZ.io(seg(t, F.PK0, F.PK1))); }
        return m;
      }
      const leanOf = (t) => { const a = mouseAt(t - 24), b = mouseAt(t + 24), vx = (b.x - a.x) / 48; return 0.2 * Math.tanh(vx * 0.9); };
      const upright = (t) => (t < F.PK0 ? 0 : SOURIS.UP * EZ.io(seg(t, F.PK0, F.PK1))); // elle finit debout, la pointe en haut

      /* ---------------- Ce que les lignes montrent ---------------- */
      const back = (v) => EZ.back(clamp(v, 0, 1));
      const lineAmt = (i, x, y, t) => {
        const a = F.L[i][0]; if (t < a) return 0;
        if (i === 3 && inAcc(x, y)) return t < F.ACC1 ? 0 : back((t - F.ACC1) / 240);
        return back((penX(i, t) - x - T.fs * 0.1) / (T.fs * 0.5));
      };
      const priceAmt = (x, t) => (t < F.P0 ? 0 : back((pricePX(t) - x - fsP * 0.08) / (fsP * 0.45)));
      const ptr = { x: -999, y: -999, a: 0, ta: 0 };

      /* ---------------- Le stylo ---------------- */
      const penClear = () => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cvP.width, cvP.height); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.lineJoin = g.lineCap = 'round'; };
      const pathLoops = (loops, cam) => { g.beginPath(); for (const L of loops) { for (let i = 0; i < L.n; i++) { const x = L.p[i * 2], y = L.p[i * 2 + 1] - cam; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.closePath(); } };
      function sweep(loops, x1, cam, a, w = 1.7) {
        if (a <= 0.01 || !loops.length) return; g.save(); g.beginPath(); g.rect(-20, -20, x1 + 20, H + 40); g.clip();
        pathLoops(loops, cam); g.globalAlpha = a; g.strokeStyle = OR; g.lineWidth = w; g.stroke(); g.restore(); g.globalAlpha = 1;
      }
      function frameRect(b, a, label) {
        if (a <= 0.01) return; g.globalAlpha = a; g.strokeStyle = OR; g.lineWidth = 1.6; g.strokeRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
        const s = 8; [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]].forEach(([x, y]) => { g.fillStyle = '#fff'; g.fillRect(x - s / 2, y - s / 2, s, s); g.strokeRect(x - s / 2, y - s / 2, s, s); });
        if (label) { g.font = '600 13px "Familjen Grotesk", system-ui, sans-serif'; const tw = g.measureText(label).width, cx = (b.x0 + b.x1) / 2, y = b.y1 - 34; g.fillStyle = OR; const r = 11; g.beginPath(); g.roundRect ? g.roundRect(cx - tw / 2 - 10, y, tw + 20, 22, r) : g.rect(cx - tw / 2 - 10, y, tw + 20, 22); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(label, cx, y + 15.5); g.textAlign = 'start'; }
        g.globalAlpha = 1;
      }
      function ruler(a) {
        if (a <= 0.01) return; const y = yI + fsI * 0.24, x0 = xI, x1 = xI + mI.w, n = 40; g.globalAlpha = a; g.strokeStyle = '#111'; g.lineWidth = 1.2;
        g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, h = i % 10 === 0 ? 9 : i % 5 === 0 ? 6 : 3.5; g.moveTo(x, y); g.lineTo(x, y + h); } g.stroke(); g.globalAlpha = 1;
      }

      // la cote, sous la réglette : ce qu’on fabrique. Le texte d’abord, puis le trait s’étire du milieu vers les bords
      function cote(k) {
        if (k <= 0) return; const y = Math.round(yI + fsI * 0.24 + 9 + Math.max(20, fsI * 0.36)), x0 = xI, x1 = xI + mI.w, cx = (x0 + x1) / 2, txt = 'sites web sur mesure';
        g.font = '600 13.5px "Familjen Grotesk", system-ui, sans-serif'; const tw = g.measureText(txt).width, a0 = cx - tw / 2 - 9, a1 = cx + tw / 2 + 9;
        g.globalAlpha = seg(k, 0, 0.35); g.fillStyle = '#fff'; g.fillRect(a0, y - 12, a1 - a0, 24); g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, cx, y + 0.5); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.globalAlpha = 1;
        const u = EZ.io(seg(k, 0.2, 0.82)), e = seg(k, 0.82, 1); g.strokeStyle = '#111'; g.lineWidth = 1.6; g.beginPath();
        if (u > 0) { g.moveTo(a0, y); g.lineTo(a0 - (a0 - x0) * u, y); g.moveTo(a1, y); g.lineTo(a1 + (x1 - a1) * u, y); }
        if (e > 0) { g.moveTo(x0, y - 7 * e); g.lineTo(x0, y + 7 * e); g.moveTo(x1, y - 7 * e); g.lineTo(x1, y + 7 * e); }
        g.stroke();
      }

      /* ---------------- Les images ---------------- */
      let state = 'idle', t0 = 0, raf = 0, swapped = false, ctaOn = false, pressed = false, ui = false, over = false;
      // au repos, le champ est dessiné une fois ; il ne bouge que sous le pointeur (souris d’ordinateur) : rien ne tourne pour rien
      let idleDrawn = false, idle0 = 0, coteK = -1;
      function renderIdle(now) {
        if (!idle0) idle0 = now;
        const was = ptr.a; ptr.a += (ptr.ta - ptr.a) * 0.14; if (Math.abs(ptr.ta - ptr.a) < 0.004) ptr.a = ptr.ta;
        if (!(idleDrawn && ptr.a === was && ptr.a < 0.004)) {
          const q = toS(ptr.x, ptr.y, Z0);
          A.paintTitle(DL, now, { z: Z0, band: null, lines: 0, swell: 0, extra: [{ l: WL, amt: () => 1 }], ptr: ptr.a > 0.01 ? { x: q.x, y: q.y, a: ptr.a } : null, heat: ptr.a, accent: ptr.a > 0.02 ? OR : null });
        }
        const ck = clamp((now - idle0 - 400) / 1100, 0, 1); // la cote se trace une fois, puis plus rien ne bouge
        if (!idleDrawn || ck !== coteK) { coteK = ck; penClear(); ruler(1); cote(ck); }
        idleDrawn = true;
      }
      function render(t, now) {
        const cam = camAt(t);
        if (t < F.B1) A.paintTitle(DL, now, {
          cam, amt: (i, x, y) => lineAmt(i, x, y, t), lines: F.L.filter(([a]) => t >= a).length,
          extra: t >= F.P0 ? [{ l: PL, amt: (x) => priceAmt(x, t) }] : [],
          wave: t > F.LAND && t < F.LAND + 800 ? { x: tap.x, y: tap.y, R: (t - F.LAND) * 0.45, a: 0.4 * (1 - (t - F.LAND) / 800) } : null, // elle atterrit : une onde swell: Math.min(1, t / 600),
          band: t < F.B0 ? null : [-1e9, lerp(H * 3, T.band[1], EZ.io(seg(t, F.B0, F.B1)))], // au retour, les filets se retirent sous le titre
        });
        else if (!swapped) { swapped = true; el.classList.add('thru'); cvL.style.visibility = 'hidden'; A.home.hidden = false; A.home.amt = null; A.wake(4000); }
        penClear();
        // le cadre de votre écran
        if (t >= F.TL1 && t < F.SNAP + 520) {
          const m = mouseAt(Math.min(t, F.DR1)), k = EZ.io(seg(t, F.DR1, F.SNAP)), ins = 14 * (1 - k);
          const b = t < F.DR1 ? { x0: C0.x, y0: C0.y, x1: Math.max(C0.x + 1, m.x), y1: Math.max(C0.y + 1, m.y) } : { x0: ins, y0: ins, x1: W - ins, y1: H - ins };
          frameRect(b, 1 - seg(t, F.SNAP + 80, F.SNAP + 520), t < F.DR1 ? `${Math.round(b.x1 - b.x0)} × ${Math.round(b.y1 - b.y0)}` : `${Math.round(W)} × ${Math.round(H)} · votre écran`);
        }
        // le titre au stylo, puis l’accent oublié
        T.lines.forEach((L, i) => { const [a, b] = F.L[i]; if (t >= a) sweep(CT[i], t < b ? penX(i, t) : W + 40, cam, 1 - seg(t, b + 220, b + 820)); });
        if (t >= F.ACC1) sweep(ACC, W + 40, cam, 1 - seg(t, F.ACC2 + 200, F.ACC2 + 700));
        // le prix
        if (t >= F.P0 - 120 && t < F.B1) {
          g.globalAlpha = seg(t, F.P0 - 120, F.P0 + 120); g.fillStyle = '#111'; g.font = '600 16px "Familjen Grotesk", system-ui, sans-serif'; g.fillText('à partir de', xP + 4, yP - mP.asc - 18 - cam); g.globalAlpha = 1;
          sweep(CP, pricePX(t), cam, 1 - seg(t, F.P1 + 150, F.P1 + 600));
        }
        // le bouton : tracé, rempli, puis c’est le vrai qui prend sa place
        if (t >= F.BT0 && t < F.FILL) {
          const u = EZ.io(seg(t, F.BT0, F.BT1)), d = u * PILL.len, e = CONTOUR.at(PILL, u); g.strokeStyle = OR; g.lineWidth = 1.8; g.beginPath(); g.moveTo(PILL.p[0], PILL.p[1]);
          for (let i = 1; i < PILL.n && PILL.s[i] <= d; i++) g.lineTo(PILL.p[i * 2], PILL.p[i * 2 + 1]); g.lineTo(e.x, e.y); if (u >= 1) g.closePath(); g.stroke();
          const f = seg(t, F.BT1, F.FILL); if (f > 0) { g.globalAlpha = f; g.fillStyle = '#111'; g.beginPath(); g.roundRect ? g.roundRect(cta.x, cta.y, cta.w, cta.h, cta.h / 2) : g.rect(cta.x, cta.y, cta.w, cta.h); g.fill(); g.globalAlpha = 1; }
        }
        if (t >= F.FILL && !ctaOn) { ctaOn = true; A.setIntro('cta'); }
        if (t >= F.PRESS && !pressed) { pressed = true; cta.el.classList.add('hot'); cta.el.style.transform = 'scale(.95)'; A.buzz(14); setTimeout(() => { cta.el.style.transform = ''; }, 200); setTimeout(() => cta.el.classList.remove('hot'), 700); }
        if (t >= F.UI && !ui) { ui = true; A.setIntro('ui'); }
        // la souris
        const m = mouseAt(t), v = mouseAt(t - 30), dx = m.x - v.x, dy = m.y - v.y, sp = Math.hypot(dx, dy);
        A.mouse.film({ x: m.x, y: m.y - cam, s: m.s, z: m.z, lid: m.lid, press: m.press, turn: upright(t) + (t < F.PK0 ? leanOf(t) : 0), look: m.look || (sp > 0.5 ? [dx / sp, dy / sp] : [0, 0.4]), a: 1 });
      }
      function loop(now) {
        raf = requestAnimationFrame(loop);
        if (state === 'idle') { renderIdle(now); return; }
        const t = now - t0; if (t >= F.END) { finish(false); return; }
        render(t, now);
      }
      function start(pt) {
        if (state !== 'idle') return; state = 'film'; el.dataset.s = 'film';
        if (pt) tap = { x: clamp(pt.x, 40, W - 60), y: clamp(pt.y, H * 0.2, H * 0.8) };
        t0 = performance.now(); A.buzz(10);
        const cs = el.querySelector('.it-s'), gs = cs.getContext('2d'); cs.width = cvL.width; cs.height = cvL.height; gs.drawImage(cvL, 0, 0); gs.drawImage(cvP, 0, 0);
        cs.style.transformOrigin = '50% 50%'; // le centre de la vue : agrandir l’image de loin donne exactement la vue de près
        cs.animate([{ transform: 'scale(1)', opacity: 1 }, { opacity: 1, offset: 0.3 }, { transform: `scale(${(1 / Z0).toFixed(3)})`, opacity: 0 }], { duration: DIVE, easing: 'cubic-bezier(.6, 0, .4, 1)', fill: 'forwards' }).onfinish = () => cs.remove();
      }
      function finish(skipped) {
        if (over) return; over = true; cancelAnimationFrame(raf);
        removeEventListener('keydown', key); A.onResize = null;
        cta.el.classList.remove('hot'); cta.el.style.transform = '';
        A.home.hidden = false; A.home.amt = null;
        if (skipped) { el.style.pointerEvents = 'none'; el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-out', fill: 'forwards' }); setTimeout(() => el.remove(), 300); A.mouse.film({ a: 0 }); }
        else el.remove();
        pagesEl.inert = false; A.setIntro(null); done();
      }
      const key = (e) => {
        if (e.key === 'Escape') finish(true);
        else if (state === 'idle' && ['ArrowDown', 'PageDown', ' ', 'Spacebar'].includes(e.key)) { e.preventDefault(); start(null); }
      };
      /* le premier geste : glisser ou faire défiler l’écran d’ouverture lance le film, comme un toucher */
      el.addEventListener('touchmove', (e) => { const p = e.touches[0]; if (state === 'idle') start(p ? { x: p.clientX, y: p.clientY } : null); }, { passive: true });
      el.addEventListener('wheel', (e) => { if (state === 'idle' && e.deltaY > 0) start(null); }, { passive: true });
      addEventListener('keydown', key);
      A.onResize = () => finish(true);
      el.querySelector('.it-hit').addEventListener('click', (e) => start(e.detail ? { x: e.clientX, y: e.clientY } : null));
      el.querySelector('.it-skip').addEventListener('click', () => finish(true));
      el.addEventListener('pointermove', (e) => { if (state === 'idle' && e.pointerType === 'mouse') { ptr.x = e.clientX; ptr.y = e.clientY; ptr.ta = 1; } });
      el.addEventListener('pointerleave', () => { ptr.ta = 0; });
      A.mouse.film({ x: -300, y: -300, a: 0 });
      el.querySelector('.it-hit').focus({ preventScroll: true });
      raf = requestAnimationFrame(loop);
      if (o.go) requestAnimationFrame(() => requestAnimationFrame(() => start(null))); // « Revoir l’intro » : le film part tout de suite
    });
  }

  /* Visites suivantes : 2 s. Elle dort sur l’onglet, se réveille, file à travers le titre, revient. */
  function short(A, done) {
    const { EZ } = A, W = A.W, T = A.T, st = A.mouse.standAt(0), fs = T.fs;
    const top = T.lines[0].y - T.lines[0].asc, bot = T.lines[3].y, mid = (top + bot) / 2;
    const p0 = { x: T.pad - 6, y: mid }, p1 = { x: W - T.pad + 6, y: mid };
    const R = { WAKE: 380, HOP: 700, RUN: 1380, BACK: 1820 };
    const mx = (t) => (t < R.HOP ? p0.x : t < R.RUN ? lerp(p0.x, p1.x, seg(t, R.HOP, R.RUN)) : W + 400);
    A.setIntro(null); A.home.hidden = false;
    A.home.amt = (i, x) => EZ.back(clamp((mx(tNow) - x - i * fs * 0.12) / (fs * 0.6), 0, 1));
    let t0 = performance.now(), tNow = 0, raf = 0, over = false;
    const glide = (u, p, q, h) => { const e = EZ.io(u); return { x: lerp(p.x, q.x, e), y: lerp(p.y, q.y, e), z: Math.sin(Math.PI * u) * h }; };
    function loop(now) {
      tNow = now - t0; const t = tNow;
      if (t >= R.BACK) return end();
      const m = { x: st.x, y: st.y, z: 0, s: st.s, turn: SOURIS.UP, lid: 0, look: [0, -0.6], press: 0 };
      if (t < R.WAKE) { m.lid = t < 200 ? 1 : 1 - seg(t, 200, R.WAKE); }
      else if (t < R.HOP) { Object.assign(m, glide(seg(t, R.WAKE, R.HOP), st, p0, 26)); const k = EZ.io(seg(t, R.WAKE, R.HOP)); m.s = lerp(st.s, FILM_S, k); m.turn = SOURIS.UP * (1 - k); }
      else if (t < R.RUN) { m.x = mx(t); m.y = mid + Math.sin(seg(t, R.HOP, R.RUN) * Math.PI * 5) * fs * 0.06; m.s = FILM_S; m.turn = 0.15; m.look = [1, 0]; }
      else { Object.assign(m, glide(seg(t, R.RUN, R.BACK), p1, st, 30)); const k = EZ.io(seg(t, R.RUN, R.BACK)); m.s = lerp(FILM_S, st.s, k); m.turn = lerp(0.15, SOURIS.UP, k); m.look = [-0.6, 0.8]; }
      A.mouse.film(m); A.wake(400);
      raf = requestAnimationFrame(loop);
    }
    function end() { if (over) return; over = true; cancelAnimationFrame(raf); A.home.amt = null; A.home.rise(-1e9); removeEventListener('pointerdown', end); A.wake(); done(); }
    addEventListener('pointerdown', end, { once: true });
    A.mouse.film({ x: st.x, y: st.y, s: st.s, turn: SOURIS.UP, lid: 1, a: 1 });
    raf = requestAnimationFrame(loop);
  }

  return { play, F };
})();

/* ---------------- Démarrage ---------------- */
APP.ready.then(() => {
  const h = location.hash; let vu = false;
  try { vu = !!localStorage.getItem('uclicked-vu-m'); } catch (e) { /* stockage indisponible */ }
  const mark = () => { try { localStorage.setItem('uclicked-vu-m', '1'); } catch (e) { /* rien */ } };
  /* « Revoir l’intro » (à côté du logo, seulement sur l’accueil) : la page fond, le film complet repart, il finit sur l’accueil */
  let busy = false;
  APP.onReplay = () => {
    if (busy) return; busy = true;
    const pg = document.getElementById('pages'), out = pg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: 'ease-in', fill: 'forwards' });
    out.onfinish = () => { MINTRO.play(APP, { go: true }).then(() => { APP.start(); busy = false; }); out.cancel(); };
  };
  if (APP.RM() || h === '#final') { APP.start(); mark(); return; }
  MINTRO.play(APP, { short: vu && h !== '#intro' }).then(() => { APP.start(); mark(); });
});
