/* UCLICKED — v8 : intro « Le tracé » + accueil.
   Une seule horloge t (ms) pilote tout : relecture, saut à un plan, image fixe et « passer l’intro » restent cohérents.

   L’histoire : vous cliquez, la page est vide. La pointe de la souris est un crayon. Elle tire un cadre, trace le titre ligne par ligne,
   rattrape l’accent oublié, file voir la suite de la page, se cache dans le zéro de 400 €, puis dessine le bouton et appuie dessus.
   Vote du porteur sur la v6 : « trop d’effet de gouttes orange, pas assez d’exploration et de conception, littéralement avec effet contour ».
   Donc : plus aucune onde orange dans le film ; l’orange est la couleur du trait, et lui seul.
   Règles de caméra, décidées avec lui :
   - la caméra suit la souris, centrée, jusqu’à un plan où elle s’arrête ; là seulement, la souris se promène dans le cadre ;
   - un seul mouvement simple par plan, deux coupes, aucun retard de caméra ;
   - la souris a son propre canevas, au-dessus des flous : elle est toujours nette.
   v8, vote sur la v7 : « deux trois mouvements bizarres ». Mesuré : quatorze demi-tours à plus de 600°/s, un nez qui hoche sans arrêt,
   un tremblement en écrivant et une ligne tracée à l’envers. Nouvelles règles pour la souris :
   - elle garde la pose d’un vrai curseur, pointe en haut à gauche : c’est aussi celle d’un crayon qu’on tient ;
   - elle écrit toujours de gauche à droite ; entre deux lignes, elle se lève et revient en un seul arc ;
   - un seul vrai demi-tour, quand elle part en courant ; ailleurs, ce sont ses yeux qui disent où elle va. */
const INTRO = (() => {
  const { smooth, clamp } = TRAME;
  const lerp = (a, b, u) => a + (b - a) * u;
  const EZ = {
    lin: (u) => u,
    in3: (u) => u * u * u,
    ios: (u) => 0.5 - 0.5 * Math.cos(Math.PI * u),
    io3: (u) => (u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2),
    trap: (u) => { const a = 0.2, v = 1 / (1 - a); return u < a ? (v * u * u) / (2 * a) : u > 1 - a ? 1 - (v * (1 - u) ** 2) / (2 * a) : v * (u - a / 2); },
    outQ: (u) => 1 - (1 - u) * (1 - u),
    outExpo: (u) => (u >= 1 ? 1 : 1 - 2 ** (-10 * u)),
    back: (u) => { const c1 = 1.3, c3 = c1 + 1; return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2; },
  };
  const rm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // temps forts du film (ms). FLAT = la page est posée de face.
  const K = { SINK: 260, STOP: 2000, DRAG: 2090, DROP: 2780, W1: 2990, W1E: 3380, W2: 3700, W2E: 4320, W3: 4830, W3E: 5460, LOOK: 5560, ACC0: 5940, ACC: 6360, GO: 6560, CUT1: 8500, P1: 9130, IN0: 9210, UP: 9650, CUT2: 10120, INK: 10640, HOP: 10780, PRESS: 11120, BACK: 11270, HEAD: 11420, FLAT: 12750, END: 13000 };
  const SHOTS = [
    { t: 0, still: 1350, name: 'La page vide', d: 'Vous cliquez, le mot rentre dans les lignes. La caméra bascule et suit la souris, seule au milieu de rien.' },
    { t: K.STOP, still: 2560, name: 'Elle tire un cadre', d: 'La caméra s’arrête. La souris étire la zone du titre, avec ses poignées et sa taille, comme dans un logiciel de dessin.' },
    { t: K.W1 - 60, still: 4130, name: 'Elle trace le titre', d: 'Elle écrit chaque ligne, de gauche à droite. Le contour des lettres s’écrit, puis elles se lèvent derrière elle.' },
    { t: K.LOOK - 40, still: 6170, name: 'L’accent oublié', d: 'Elle lève les yeux : il manque quelque chose. Elle suit le bord de l’accent avec sa pointe, il sort.' },
    { t: K.GO, still: 7560, name: 'Elle file voir la suite', d: 'La caméra repart avec elle. Les services se tracent devant, elle les saute comme des haies, ils se remplissent derrière.' },
    { t: K.CUT1, still: 9960, name: 'Cachée dans le zéro', d: 'Coupe. Elle trace le prix de départ, plonge dans le zéro, et les chiffres se lèvent autour d’elle.' },
    { t: K.CUT2, still: 10500, name: 'Elle dessine le bouton', d: 'Coupe. Sa pointe fait le tour de « Demander un devis », le bouton se remplit, elle saute dessus.' },
    { t: K.BACK, still: 11950, name: 'La page se pose', d: 'La caméra recule. Le menu et les textes se tracent à leur tour. Vous avez la main.' },
  ];
  /* Le retour (visites suivantes), refait en v8 : elle dormait sur la page, ouvre les yeux, passe, tout se lève dans son sillage. */
  const R = { WAKE: 260, GO: 560, HEAD: 900, PRESS: 2060, FLAT: 2200, END: 2500 };
  const DISP = (fs) => ({ css: `900 ${fs}px Anybody`, stretch: 'extra-expanded' });
  const FONTS = ['extra-expanded 900 100px Anybody', '400 16px "Familjen Grotesk"', '500 16px "Familjen Grotesk"', '600 16px "Familjen Grotesk"'];
  const fontsReady = () => Promise.all(FONTS.map((f) => document.fonts.load(f).catch(() => null)));
  let uid = 0, warmed = false;
  const HGT = 1.15; // hauteur des lettres, en pas de ligne (v5 : 1,9)

  /* Vitesse dessinée : keys = [[t, v], …], raccords doux. Renvoie la part du trajet parcourue, de 0 à 1. */
  function profile(keys) {
    const t0 = keys[0][0], t1 = keys[keys.length - 1][0], dt = 10, n = Math.ceil((t1 - t0) / dt), S = new Float32Array(n + 2);
    const v = (t) => { for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], smooth(keys[i - 1][0], keys[i][0], t)); return keys[keys.length - 1][1]; };
    for (let i = 1; i <= n + 1; i++) S[i] = S[i - 1] + (v(t0 + (i - 0.5) * dt) * dt);
    const tot = S[n] || 1;
    return (t) => { const u = clamp((t - t0) / dt, 0, n), i = Math.floor(u); return Math.min(1, (S[i] + (S[i + 1] - S[i]) * (u - i)) / tot); };
  }
  /* Un passage doux de a à b entre t0 et t1 (dérivées nulles aux deux bouts, jusqu’à l’accélération). */
  const ease5 = (u) => { u = clamp(u, 0, 1); return u * u * u * (u * (u * 6 - 15) + 10); };
  const move = (t0, t1, a, b) => (t) => lerp(a, b, ease5((t - t0) / (t1 - t0)));

  /* o : { head: [lignes], short, dpr, mode: live|still|final, still, startAt, speed, onState, go (part tout de suite), onReplay (bouton « Revoir l’intro ») } */
  function create(host, opts) {
    const o = Object.assign({ head: ['Bon,', 'vous avez', 'cliqué.'], short: false, speed: 1, onState: null }, opts);
    const END = o.short ? R.END : K.END;
    const id = 'v8i' + (++uid);
    const root = document.createElement('div');
    root.className = 'v4-stage'; root.dataset.state = 'idle'; root.dataset.short = o.short ? '1' : '0';
    root.dataset.boot = o.mode === 'final' || (rm() && o.still == null) ? 'site' : 'film'; // rien ne s’affiche à moitié monté
    root.innerHTML = `
      <div class="v4-scroller" tabindex="-1">
        <div class="cam3d">
          <canvas class="cv-hero" aria-hidden="true"></canvas>
          <div class="cv-3w" aria-hidden="true"><canvas class="cv-3d"></canvas><canvas class="cv-pen"></canvas></div>
          <div class="world">${SITE.html(o)}</div>
        </div>
      </div>
      <canvas class="cv-idle" aria-hidden="true"></canvas>
      <div class="dof" aria-hidden="true"></div>
      <canvas class="cv-cur" aria-hidden="true"></canvas>
      <div class="idle-ui" aria-hidden="true"></div>
      <button class="idle-hit" type="button" aria-label="uclicked, sites web sur mesure : cliquer pour lancer l’intro"></button>
      <p class="idle-hint">Cliquez, ça ne mord pas</p>
      <div class="lbox lbox--t"></div>
      <div class="lbox lbox--b"><span class="prog"><i></i></span></div>
      <button class="skip" type="button">Passer l’intro <kbd>Échap</kbd></button>
      <div class="s-cur" aria-hidden="true"><b></b><em></em></div>
      <svg class="mb-defs" width="0" height="0" aria-hidden="true" focusable="false"><filter id="${id}mb" x="-3%" y="-3%" width="106%" height="106%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="0 0" edgeMode="duplicate"/></filter></svg>`;
    host.appendChild(root);

    const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];
    const scroller = $('.v4-scroller'), cam3d = $('.cam3d'), world = $('.world');
    const cvHero = $('.cv-hero'), cvIdle = $('.cv-idle'), cv3 = $('.cv-3d'), w3 = $('.cv-3w'), idleUI = $('.idle-ui'), hit = $('.idle-hit');
    const cvCur = $('.cv-cur'), dof = $('.dof'), band = $('.s-band'), cta = $('.s-cta');
    const lbT = $('.lbox--t'), lbB = $('.lbox--b'), prog = $('.prog i');
    const blurEl = $('.mb-defs feGaussianBlur'), skip = $('.skip');
    const dHero = TRAME.drawer(cvHero, o.dpr), dIdle = TRAME.drawer(cvIdle, o.dpr), d3 = RELIEF3D.drawer(cv3, { dpr: o.dpr || 2, flat: o.mode === 'still' }), dCur = RELIEF3D.cursor(cvCur, o.dpr), cvPen = $('.cv-pen'), pen = CONTOUR.pen(cvPen, o.dpr);
    const S = SITE.setters(world);
    S.inline();

    let W = 0, H = 0, P = 14, heroSc = null, idleSc = null, T = [], idl = {}, TL = null;
    let anims = [], colors = {};
    let state = 'idle', t0 = 0, tNow = 0, raf = 0, last = 0, clickPt = null, destroyed = false, site = null, autoT = 0;
    let mouse = null;
    const hp = { x: -1e4, y: -1e4, tx: -1e4, ty: -1e4, a: 0, ta: 0 }; // pointeur sur l’accueil
    const ip = { x: -1e4, y: -1e4, tx: -1e4, ty: -1e4, a: 0, ta: 0 }; // pointeur sur l’écran d’ouverture
    let waves = [];
    const rib = { ph: 0.6, off: 0 };
    let word = null, titleP = null, acc = null, INKS = null, swOff = 0; // le nom et le titre dans le champ 3D

    const setState = (s) => { state = s; root.dataset.state = s; delete root.dataset.boot; if (o.onState) o.onState(s); };
    function readColors() {
      const cs = getComputedStyle(root), g = (k) => cs.getPropertyValue(k).trim();
      colors = { bg: g('--bg') || '#fff', ink: g('--ink') || '#111', orange: g('--orange') || '#E8432A' };
    }
    function wbox(el) {
      let x = 0, y = 0, n = el;
      while (n && n !== world) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
      const w = el.offsetWidth, h = el.offsetHeight;
      return { x, y, w, h, cx: x + w / 2, cy: y + h / 2 };
    }

    /* ---------------- Mise en page ----------------
       Le lourd est rangé en deux files : « base » (ce que le site affiche) et « film » (ce que l’intro seule utilise).
       À l’écran d’ouverture elles se vident une tâche à la fois ; un clic ou Échap termine d’un coup ce qui manque. */
    let base = [], film = [], prepT = 0;
    const run = (q) => { while (q.length) q.shift()(); }, needSite = () => run(base), needFilm = () => { run(base); run(film); };
    function prepLater(then) {
      clearTimeout(prepT);
      const step = () => { if (destroyed || state !== 'idle') return; const f = base.shift() || film.shift(); if (!f) { then(); return; } f(); prepT = setTimeout(step, 12); };
      prepT = setTimeout(step, 30);
    }
    function layout() {
      W = root.clientWidth; H = root.clientHeight;
      if (!W || !H) return false;
      readColors();
      base = [() => { dHero.size(W, H); d3.size(W, H); }]; film = [];
      dIdle.size(W, H); { dCur.size(clamp(Math.min(W, H) * 0.42, 240, 640)); pen.size(W, H); }
      Object.assign(cvHero.style, { width: W + 'px', height: H + 'px' });

      // Titre : ferré à gauche, très grand, posé sur la grille de lignes
      const gut = parseFloat(getComputedStyle($('.s-head')).paddingLeft), low = $('.s-low'), lowY = low.offsetTop, n = o.head.length;
      const meas = (f) => o.head.map((s) => TRAME.measure(DISP(f), s));
      const m1 = meas(100), room = lowY - 84;
      let fs = Math.min(((W - 2 * gut) * 100) / Math.max(...m1.map((m) => m.w)), room / (n * 1.02 + 0.12));
      P = Math.max(5, Math.round(fs / 13)); fs = Math.round(fs);
      const ms = meas(fs), capH = TRAME.measure(DISP(fs), 'H').asc, lh = Math.round((fs * 0.99) / P) * P;
      root.style.setProperty('--P', P + 'px');
      const blockH = capH + lh * (n - 1);
      const base0 = Math.round((84 + (room - blockH) * 0.5 + capH) / P) * P;
      T = o.head.map((s, i) => { const y = base0 + i * lh; return { t: s, x: Math.round(gut - fs * 0.05), y, x1: Math.round(gut - fs * 0.05) + ms[i].w, top: y - ms[i].asc, base: y, desc: ms[i].desc }; });
      T.fs = fs; T.dot = TRAME.measure(DISP(fs), '.').w; T.xr = Math.max(...T.map((l) => l.x1));
      T.split = T.map((l, i) => (i < n - 1 ? (l.base + Math.max(l.desc, P * 0.5) + T[i + 1].top) / 2 : 1e9));
      base.push(() => { heroSc = TRAME.scene({ x0: -W * 0.5, w: W * 2, h: H, pitch: P, texts: T, font: DISP(fs), band: [84 + P * 2, lowY - P * 3] }); titleP = RELIEF3D.piece(heroSc); }, () => S.ribbonGeom(), () => S.inlineSize());

      // Écran d’ouverture : le mot
      const word0 = 'uclicked';
      let fsI = Math.min(W * 0.26, H * 0.42), mI = TRAME.measure(DISP(fsI), word0);
      if (mI.w > W * 0.82) fsI *= (W * 0.82) / mI.w;
      fsI = Math.round(fsI); mI = TRAME.measure(DISP(fsI), word0);
      const pI = Math.max(7, Math.round(fsI / 12)), capI = TRAME.measure(DISP(fsI), 'x').asc, ascI = TRAME.measure(DISP(fsI), 'k').asc;
      const xb = Math.round((W - mI.w) / 2), yb = Math.round((H / 2 + capI / 2) / pI) * pI;
      idl = { fs: fsI, p: pI, cap: capI, asc: ascI, x: xb, y: yb, w: mI.w };
      const open = () => { idleSc = TRAME.scene({ x0: -W * 0.5, w: W * 2, y0: -H * 0.4, h: H * 1.8, pitch: pI, texts: [{ t: word0, x: xb, y: yb }], font: DISP(fsI) }); };
      if (o.mode === 'final' || o.short) film.push(open); else open();

      /* Le nom, réduit au pas de la page et posé à l’endroit même où le titre va sortir : aucun trajet pour y aller. */
      if (!o.short) {
        const li = T.length - 1, f = DISP(fs), xc = W * 0.5; let lines, al, rows, fr;
        film.push(() => {
        const k = P / pI, ww = mI.w * k, at = { x: W / 2 - (W / 2 - xb) * k, y: Math.round((H * 0.46) / P) * P }, mg = P * 4;
        const sc = TRAME.scene({ x0: at.x - mg, w: ww + mg * 2, y0: at.y - ascI * k - mg, h: ascI * k + mg * 2, pitch: P, texts: [{ t: word0, x: at.x, y: at.y }], font: DISP(fsI * k) });
        word = { p: RELIEF3D.piece(sc), x: at.x, y: at.y, w: ww, k, lane: at.y + P * 2.2, X: (X) => at.x + (X - xb) * k, Y: (Y) => at.y + (Y - yb) * k };
        }, () => {
        // l’accent : la partie du dernier « é » qui dépasse un « e »
          const l = T[li], i = l.t.lastIndexOf('é');
        acc = i < 0 ? null : (() => { const a = TRAME.measure(f, l.t.slice(0, i)).w, b = TRAME.measure(f, l.t.slice(0, i + 1)).w, e = TRAME.measure(f, 'e').asc, h = TRAME.measure(f, 'é').asc; return { li, x0: l.x + a, x1: l.x + b, y: l.base - e - P * 0.4, cx: l.x + (a + b) / 2, cy: l.base - (e + h) / 2 }; })();
          // les contours : titre, services, prix. Préparés ici, pas au clic : le film démarre sans attendre
          lines = T.map((q) => ({ L: CONTOUR.text(f, q.t, q.x, q.y), ch: [...q.t].map((c, j) => ({ c, x0: q.x + TRAME.measure(f, q.t.slice(0, j)).w, x1: q.x + TRAME.measure(f, q.t.slice(0, j + 1)).w })) }));
          al = acc ? lines[li].L.find((q) => q.cy < acc.y && q.cx > acc.x0 && q.cx < acc.x1) : null; if (al) lines[li].L = lines[li].L.filter((q) => q !== al);
        }, () => {
          fr = clamp(Math.min((W * 0.6 * 100) / TRAME.measure(DISP(100), 'Sites vitrines').w, H * 0.2), 30, 220);
          rows = ['Sites vitrines', 'Refonte', 'Réservation'].map((t, j) => { const w2 = TRAME.measure(DISP(fr), t), x = xc - w2.w / 2, y = H * 1.26 + j * H * 0.42, L = CONTOUR.text(DISP(fr), t, x, y); return { t, y, L, b: { x0: x - fr * 0.14, x1: x + w2.w + fr * 0.14, y0: y - fr * 0.95, y1: y + fr * 0.24 } }; });
        }, () => {
          const fp = (W * 0.66 * 100) / TRAME.measure(DISP(100), '400 €').w, mp = TRAME.measure(DISP(fp), '400 €'), px = xc - mp.w / 2, py = Math.round((H * 3.6) / P) * P, mg2 = P * 4;
          const sp = TRAME.scene({ x0: px - mg2, w: mp.w + mg2 * 2, y0: py - mp.asc - mg2, h: mp.asc + mp.desc + mg2 * 2, pitch: P, texts: [{ t: '400 €', x: px, y: py }], font: DISP(fp) });
          const PL = CONTOUR.text(DISP(fp), '400 €', px, py), hole = PL.filter((q) => PL.some((r) => r !== q && r.x0 < q.x0 && r.x1 > q.x1 && r.y0 < q.y0 && r.y1 > q.y1)).sort((u, v) => u.cx - v.cx);
          INKS = { lines, al, rows, fr, xc, price: { p: RELIEF3D.piece(sp), L: PL, x: px, y: py, w: mp.w, asc: mp.asc, fs: fp, hole: hole[2] || hole[hole.length - 1] || PL[0], from: CONTOUR.text({ css: `700 ${fp * 0.17}px Anybody`, stretch: 'extra-expanded' }, 'À partir de', px + fp * 0.02, py - mp.asc - fp * 0.16) } };
        });
      }
      buildIdleUI();
      return true;
    }
    function buildIdleUI() {
      const { x, y, w, asc, p } = idl;
      // la réglette mesure le mot ; la cote, dessous, dit ce qu’on fabrique
      idleUI.innerHTML = `<i class="g-rule" style="left:${x}px;width:${w}px;top:${y + p * 2.2}px"></i><p class="g-cote" style="left:${x}px;width:${w}px;top:${Math.round(y + p * 2.2 + 22 + Math.max(22, p * 1.6))}px"><i></i><em>sites web sur mesure</em><i></i></p>`;
      Object.assign(hit.style, { left: x + 'px', top: (y - asc) + 'px', width: w + 'px', height: asc + p + 'px' });
    }

    /* ---------------- Plan-séquence ---------------- */
    function buildTimeline() {
      needFilm();
      anims.forEach((a) => a.cancel()); anims = [];
      world.querySelectorAll('.rv').forEach((el) => el.classList.remove('rv'));
      const push_ = (an) => { an.pause(); anims.push(an); return an; };
      const build = (el, at, dur) => { el.classList.add('rv'); push_(el.animate([{ '--rv': 0 }, { '--rv': 1 }], { duration: dur, delay: at, fill: 'both', easing: 'cubic-bezier(.3,0,.2,1)' })); };
      const q = (s) => world.querySelector(s), qa = (s) => [...world.querySelectorAll(s)];
      const mark = qa('.s-head .s-mark path'), wordEl = q('.s-word'), ruler = q('.s-ruler'), nav = qa('.s-nav a'), sub = q('.s-sub'), lnk = q('.s-lnk');
      const drawMark = (at, dur, gap) => mark.forEach((pth, i) => push_(pth.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: dur, delay: at + i * gap, fill: 'both', easing: 'cubic-bezier(.3,0,.2,1)' })));
      const wipe = (el, at, dur) => push_(el.animate([{ clipPath: 'inset(-4px 100% -4px 0)' }, { clipPath: 'inset(-4px 0% -4px 0)' }], { duration: dur, delay: at, fill: 'both', easing: 'cubic-bezier(.36,0,.64,1)' }));
      const line = (y) => { for (let i = 0; i < T.split.length; i++) if (y < T.split[i]) return i; return T.length - 1; };
      const p = clickPt || defaultClick(), CT = wbox(cta), fit = clamp(Math.min(W / 1440, H / 840), 0.85, 1.6), rad = Math.PI / 180;
      const keyed = (ks) => (t) => { if (t <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) return lerp(ks[i - 1][1], ks[i][1], ease5((t - ks[i - 1][0]) / (ks[i][0] - ks[i - 1][0]))); return ks[ks.length - 1][1]; };
      const blink = (bs) => (t) => { let v = 0; for (const b of bs) v = Math.max(v, 1 - Math.abs(t - b) / 85); return Math.max(0, v); };
      /* le regard : des yeux qui vont vers un point de la page, ramenés dans le repère de la flèche (qui tourne) */
      const gaze = (vx, vy, turn, r) => { const l = Math.hypot(vx, vy), k = l > 0.01 ? Math.min(1, l / r) / l : 0, cs = Math.cos(turn), sn = Math.sin(turn); return [(vx * cs + vy * sn) * k, (-vx * sn + vy * cs) * k]; };

      if (o.short) {
        /* Un seul geste : une courbe continue, du début des lignes jusqu’au bouton. Les lettres se lèvent dans son sillage, comme derrière un bateau. */
        const ym = (T[0].top + T[T.length - 1].base) / 2, A = { x: T[0].x + P * 2, y: ym }, B = { x: CT.x + CT.w * 0.6, y: CT.y + CT.h * 0.56 }, q1 = { x: lerp(A.x, T.xr, 0.72), y: ym - P * 1.5 }, q2 = { x: Math.max(T.xr, B.x) + W * 0.1, y: ym + P * 2 };
        const bez = (u) => { const v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, d = u * u * u; return { x: a * A.x + b * q1.x + c * q2.x + d * B.x, y: a * A.y + b * q1.y + c * q2.y + d * B.y }; };
        const go = profile([[R.GO, 0], [R.GO + 380, 1.15], [R.GO + 900, 0.95], [R.PRESS - 40, 0]]);
        const pos = (t) => ({ ...bez(go(t)), up: 0 });
        // l’heure où elle passe devant chaque abscisse ; au-delà de son virage, les dernières lettres suivent
        const N = 64, tx = new Float32Array(N + 1); { let far = -1e9, k = 0; for (let t = R.GO; t <= R.PRESS && k <= N; t += 8) { far = Math.max(far, pos(t).x); while (k <= N && A.x + ((T.xr - A.x) * k) / N <= far) tx[k++] = t; } const lt = k ? tx[k - 1] : R.GO; while (k <= N) tx[k++] = lt; }
        const title = (t) => (t > R.PRESS + 500 ? null : (x, y) => { const u = clamp((x - A.x) / (T.xr - A.x), 0, 1) * N, i = Math.min(N - 1, Math.floor(u)), at = lerp(tx[i], tx[i + 1], u - i) + (Math.abs(y - ym) / H) * 620; return EZ.back(clamp((t - at + 40) / 420, 0, 1)); });
        const press = (t) => Math.sin(Math.PI * clamp((t - R.PRESS + 70) / 310, 0, 1)), lid = blink([R.WAKE + 330, R.PRESS + 190]), z = move(120, R.FLAT - 100, 0, 1);
        const size = (t) => lerp(2.1 * fit, 1, smooth(R.GO + 700, R.PRESS, t)), nose = keyed([[0, 0], [R.WAKE, 0], [R.WAKE + 260, 0.16], [R.GO + 200, 0.05], [R.PRESS - 260, 0.14], [R.PRESS, -0.06], [R.PRESS + 160, 0]]), roll = keyed([[R.GO, 0], [R.GO + 420, 0.14], [R.PRESS - 420, 0.1], [R.PRESS - 40, 0]]);
        const turn = keyed([[R.GO - 60, 0], [R.GO + 420, 0.5], [R.GO + 950, 0.42], [R.PRESS - 60, 0]]);
        const mouseAt = (t, zc) => {
          const q = pos(t), f = pos(Math.min(t + 200, R.PRESS)), s = size(t) / zc, pr = press(t), tn = turn(t), wake = smooth(R.WAKE, R.WAKE + 170, t), up = (1.4 - 1.4 * pr) * s * wake * (1 - smooth(R.PRESS, R.FLAT, t)) + Math.max(0, nose(t)) * 22 * s;
          const side = t < R.GO ? smooth(R.WAKE + 120, R.WAKE + 260, t) : 0; // réveillée, elle regarde d’abord où elle va
          return { x: q.x, y: q.y, size: s, z: up, ground: 0, hover: up, turn: tn, nose: nose(t), roll: roll(t), press: pr, look: gaze(f.x - q.x + side * P * 6, f.y - q.y, tn, P * 4), lid: Math.max(1 - wake, lid(t)) };
        };
        const h0 = R.HEAD; drawMark(h0, 420, 60); build(wordEl, h0 + 80, 420); wipe(ruler, h0 + 200, 500); nav.forEach((e, i) => build(e, h0 + 120 + i * 60, 320)); // le bouton de devis de l’en-tête reste caché : il n’y arrive qu’en quittant l’accueil build(sub, h0 + 250, 520); build(lnk, h0 + 520, 340); build(cta, h0 + 560, 380);
        TL = { short: true, pos, mouseAt, title, press, view: () => ({ aim: () => ({ x: W / 2, y: H / 2 }), pitch: (t) => 17 * (1 - z(t)), yaw: (t) => -5 * (1 - z(t)), z: (t) => lerp(0.97, 1, z(t)) }) };
        return;
      }

      const c = { x: word.X(p.x), y: word.Y(p.y) }, z0 = 1 / word.k, o0 = { x: word.X(W / 2), y: word.Y(H / 2) };
      const ln = Math.log, n = T.length, PR = INKS.price;
      const L0 = T[0], L1 = T[Math.min(1, n - 1)], L2 = T[n - 1], li = n - 1, AL = INKS.al, ac = acc || { x0: 1e9, x1: 1e9, y: -1e9, cx: L2.x1 - P * 8, cy: L2.base - P * 8 };
      const dir = (a, b) => Math.atan2(b.y - a.y, b.x - a.x) / rad, mix = (a, b, u) => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) }), on = (t, a, b, f = 140) => smooth(a, a + f, t) * (1 - smooth(b - f, b, t));

      /* les repères du tracé */
      const FR = { x0: L0.x - P * 1.4, y0: L0.top - P * 1.4, x1: T.xr + P * 1.4, y1: L2.base + P * 1.6 }, BR = { x: FR.x1, y: FR.y1 }, TLc = { x: FR.x0, y: FR.y0 };
      const b1 = P * 1.5, R1a = { x: L0.x + P, y: L0.base + b1 }, R1b = { x: L0.x1 + P * 2, y: L0.base + b1 }, R2a = { x: L1.x + P, y: L1.base + b1 }, R2b = { x: L1.x1 + P * 1.5, y: L1.base + b1 }, R3a = { x: L2.x + P, y: L2.base + b1 }, R3b = { x: L2.x1 + P * 1.5, y: L2.base + b1 };
      const A0 = AL ? CONTOUR.at(AL, 0) : { x: ac.cx, y: ac.cy };
      // la descente : une seule course, les services en travers comme des haies
      const q0 = { x: A0.x, y: A0.y }, qEnd = INKS.rows[2].b.y1 + H * 0.2, xs = (y) => { const v = clamp((y - q0.y) / (qEnd - q0.y), 0, 1); return lerp(q0.x, INKS.xc, ease5(v / 0.62)) + W * 0.045 * Math.sin(v * 7.85) * ease5(v / 0.4); };
      const dash = profile([[K.GO, 0], [K.GO + 620, 1], [K.CUT1, 1.2]]);
      const down = (u) => { const y = lerp(q0.y, qEnd, u); return { x: xs(y), y }; };
      const hurdle = (y) => { for (const r of INKS.rows) { const a = r.b.y0 - INKS.fr * 0.62, b = r.b.y1 + INKS.fr * 0.5, v = (y - a) / (b - a); if (v > 0 && v < 1) return (4 * v * (1 - v)) ** 1.6; } return 0; };
      // le prix
      const P0 = { x: PR.x - W * 0.1, y: PR.y + P * 1.8 }, P1 = { x: PR.x + PR.w + P * 3, y: PR.y + P * 1.8 }, IN = { x: PR.hole.cx, y: PR.hole.cy + (PR.hole.y1 - PR.hole.y0) * 0.1 };
      // le bouton
      const BP = CONTOUR.pill(CT.x - 4, CT.y - 4, CT.w + 8, CT.h + 8), B2 = { x: CT.x + CT.w * 0.6, y: CT.y + CT.h * 0.56 };

      /* le trajet : une suite de gestes. h = hauteur du saut (en pas), e = allure, path = la pointe suit un bord */
      const run = (a, b) => { const f = profile([[a, 0.1], [a + (b - a) * 0.35, 1.1], [b - (b - a) * 0.3, 1], [b, 0]]); return (u) => f(a + u * (b - a)); };
      const soft = EZ.ios;
      const G = [
        { t0: 1000, t1: K.STOP - 40, a: c, b: BR, e: ease5 },
        { t0: K.DRAG, t1: K.DROP, a: BR, b: TLc, e: soft },
        { t0: K.DROP + 30, t1: K.W1 - 10, a: TLc, b: R1a, e: soft, h: 1.6 },
        { t0: K.W1, t1: K.W1E, a: R1a, b: R1b, e: run(K.W1, K.W1E) },
        { t0: K.W1E, t1: K.W2, a: R1b, b: R2a, e: soft, h: 2.6 },
        { t0: K.W2, t1: K.W2E, a: R2a, b: R2b, e: run(K.W2, K.W2E) },
        { t0: K.W2E, t1: K.W3, a: R2b, b: R3a, e: soft, h: 3 },
        { t0: K.W3, t1: K.W3E, a: R3a, b: R3b, e: run(K.W3, K.W3E) },
        { t0: K.ACC0 - 260, t1: K.ACC0, a: R3b, b: A0, e: soft, h: 2.2 },
        { t0: K.ACC0, t1: K.ACC - 40, a: A0, b: A0, e: ease5, path: AL ? (e) => CONTOUR.at(AL, e) : null },
        { t0: K.GO, t1: K.CUT1, a: A0, b: A0, e: (u) => dash(K.GO + u * (K.CUT1 - K.GO)), path: down, hop: 1 },
        { t0: K.CUT1, t1: K.P1, a: P0, b: P1, e: (() => { const f = profile([[K.CUT1, 1.2], [K.CUT1 + 380, 1], [K.P1, 0]]); return (u) => f(K.CUT1 + u * (K.P1 - K.CUT1)); })() },
        { t0: K.IN0, t1: K.UP, a: P1, b: IN, e: (u) => lerp(u, soft(u), 0.6), h: 7.5, jump: 1 },
        { t0: K.CUT2, t1: K.INK, a: BP, b: BP, e: (u) => u * u * (3 - 2 * u), path: (e) => CONTOUR.at(BP, e) },
        { t0: K.HOP, t1: K.PRESS, a: CONTOUR.at(BP, 1), b: B2, e: (u) => lerp(u, soft(u), 0.5), h: 4, jump: 1 },
      ];
      const legAt = (t) => { let g = null; for (const q of G) if (t >= q.t0) g = q; return g; };
      const pos = (t) => {
        const g = legAt(t); if (!g) return { x: c.x, y: c.y, up: 0 };
        const u = clamp((t - g.t0) / (g.t1 - g.t0), 0, 1), e = g.e(u), go = u > 0 && u < 1, q = g.path ? g.path(e) : mix(g.a, g.b, e), hd = g.hop ? hurdle(q.y) : 0;
        return { x: q.x, y: q.y, up: !go ? 0 : g.h ? g.h * P * (4 * u * (1 - u)) ** (g.jump ? 1 : 1.7) : g.hop ? hd * P * 3.6 : 0 }; // jump : un saut balistique ; sinon un arc qui décolle et se pose en douceur
      };
      const X = (t) => pos(t).x, Y = (t) => pos(t).y;
      /* l’heure à laquelle elle passe devant une abscisse (ou une ordonnée) */
      const when = (f, a, b, v) => { const up = f(b) > f(a); for (let t = a; t <= b; t += 8) if (up ? f(t) >= v : f(t) <= v) return t; return b; };

      /* chaque lettre : contour quand la souris passe, puis relief */
      const RUNS = [[K.W1, K.W1E], [K.W2, K.W2E], [K.W3, K.W3E]], LT = INKS.lines.map((q, i) => { const [a, b] = RUNS[Math.min(i, 2)]; return q.ch.map((ch) => ({ ...ch, t: when(X, a, b, (ch.x0 + ch.x1) / 2) })); });
      const letter = (i, x) => { const r = LT[i]; for (const q of r) if (x < q.x1) return q; return r[r.length - 1]; };
      INKS.lines.forEach((q, i) => q.L.forEach((L) => { L.t = letter(i, L.cx).t; }));
      const rise = (t, t1) => EZ.back(clamp((t - t1 - 330) / 360, 0, 1)), accAmt = (t) => EZ.back(clamp((t - K.ACC) / 320, 0, 1));
      const title = (t) => {
        if (t >= K.CUT2) return null; if (t < K.W1) return () => 0;
        const A = LT.map((r) => r.map((q) => rise(t, q.t))), ae = accAmt(t);
        return (x, y) => { const i = line(y); if (i === li && x > ac.x0 && x < ac.x1 && y < ac.y) return ae; const r = LT[i]; let k = 0; while (k < r.length - 1 && x > r[k].x1) k++; return A[i][k]; };
      };
      const price = (t) => (x) => EZ.back(clamp((t - K.UP - Math.abs(x - IN.x) * (170 / PR.w)) / 300, 0, 1));
      PR.L.forEach((L) => { L.t = when(X, K.CUT1, K.P1, L.cx); }); PR.from.forEach((L, i) => { L.t = K.CUT1 + 30 + i * 22; });
      INKS.rows.forEach((r) => { r.in = when(Y, K.GO, K.CUT1, r.b.y0 - INKS.fr * 0.25) - 430; r.out = when(Y, K.GO, K.CUT1, r.b.y1); });

      /* les attitudes : suites de clés [ms, valeur], raccords doux. cap = direction de la pointe (0 = droite, 90 = vers nous, −90 = vers le fond).
         REPOS est la pose d’un curseur à l’écran. On s’en écarte peu ; −270 (= 90) est le seul demi-tour du film, quand elle part en courant. */
      const REPOS = -116, lean = (t) => { const d = 170, dx = X(Math.min(K.CUT1 - 2, t + d)) - X(t - d), dy = Math.max(1, Y(Math.min(K.CUT1 - 2, t + d)) - Y(t - d)); return 20 * Math.tanh(Math.atan2(dx, dy) / rad / 32); };
      const cap0 = keyed([[1000, REPOS], [1480, -64], [1640, -64], [K.DRAG, -130], [K.DROP, -130], [K.W1, REPOS], [K.W1E, -103], [K.W2, -120], [K.W2E, -101], [K.W3, -120], [K.W3E, -101], [K.LOOK, -101], [K.ACC0, -126], [K.ACC, REPOS], [K.ACC + 40, REPOS], [K.GO + 520, -270], [K.CUT1 - 1, -270],
        [K.CUT1, REPOS], [K.P1, -104], [K.UP, -122], [K.CUT2 - 1, -106], [K.CUT2, -126], [K.INK, -110], [K.PRESS, REPOS]]);
      const cap = (t) => (t > K.GO && t < K.CUT1 ? cap0(t) - lean(t) * smooth(K.GO + 200, K.GO + 620, t) : cap0(t));
      // > 0 : elle lève le nez ; < 0 : elle pique, la queue en l’air, comme un crayon
      const nose = keyed([[0, 0], [260, 0], [520, 0.14], [900, 0.03], [K.STOP, 0.03], [K.DRAG + 90, -0.22], [K.DROP, -0.22], [K.W1 - 90, 0.06], [K.W1 + 60, -0.22], [K.W1E, -0.2], [K.W1E + 170, 0.08], [K.W2 + 40, -0.22], [K.W2E, -0.2], [K.W2E + 210, 0.08], [K.W3 + 40, -0.22], [K.W3E, -0.18],
        [K.LOOK + 140, 0.07], [K.ACC0 - 120, 0.1], [K.ACC0 + 60, -0.24], [K.ACC - 40, -0.24], [K.ACC + 200, 0.08], [K.GO + 500, -0.05], [K.CUT1 - 1, -0.05], [K.CUT1, -0.2], [K.P1, -0.16], [K.IN0 + 200, 0.2], [K.UP + 20, -0.1], [K.UP + 300, 0.14], [K.CUT2 - 1, 0.12],
        [K.CUT2, -0.24], [K.INK, -0.24], [K.HOP + 150, 0.18], [K.PRESS, -0.14], [K.PRESS + 260, 0], [K.FLAT, 0]]);
      const roll = keyed([[1000, 0], [1480, 0.1], [K.STOP, 0], [K.W1E, 0], [(K.W1E + K.W2) / 2, -0.1], [K.W2, 0], [K.W2E, 0], [(K.W2E + K.W3) / 2, -0.13], [K.W3, 0], [K.ACC + 40, 0], [K.GO + 160, 0.16], [K.GO + 560, 0], [K.P1, 0], [K.IN0 + 220, -0.12], [K.UP, 0]]);
      const press = (t) => { let v = 0; for (const [tp, k] of [[60, 1], [K.DRAG, 0.6], [K.ACC, 0.5], [K.IN0 - 40, 0.5], [K.UP, 0.8], [K.HOP - 40, 0.5], [K.PRESS, 1]]) { const d = t - tp; if (d > -70 && d < 240) v = Math.max(v, k * Math.sin(Math.PI * clamp((d + 70) / 310, 0, 1))); } return v; };
      const draws = (t) => Math.max(on(t, K.DRAG, K.DROP), on(t, K.W1 - 60, K.W1E + 60), on(t, K.W2 - 60, K.W2E + 60), on(t, K.W3 - 60, K.W3E + 60), on(t, K.ACC0 - 60, K.ACC), on(t, K.CUT1 - 200, K.P1), on(t, K.CUT2 - 200, K.INK + 40)); // la pointe touche la page
      const lid = blink([880, 2030, K.LOOK + 60, K.GO + 60, K.UP + 190, K.INK + 70, K.PRESS + 420]);
      /* où elle regarde : un peu en avance sur son geste. À l’arrêt, vers ce qui l’attend ; dans le zéro et à la fin, vers vous. */
      const look = (t, turn) => {
        if (t > K.LOOK - 60 && t < K.ACC0 - 120) { const q = pos(t), u = smooth(K.LOOK - 60, K.LOOK + 120, t), [a, b] = gaze(A0.x - q.x, A0.y - q.y, turn, 1); return [a * u, b * u]; }
        if (t > K.UP || t < 60) { if (t > K.CUT2 && t < K.PRESS) { const q = pos(t), f = pos(Math.min(K.PRESS, t + 180)); return gaze(f.x - q.x, f.y - q.y, turn, P * 2.5); } return [0, 0]; }
        const q = pos(t), lim = t < K.CUT1 ? K.CUT1 - 1 : K.CUT2 - 1, f = pos(Math.min(lim, t + 220)); return gaze(f.x - q.x, f.y - q.y, turn, P * 5);
      };
      const mouseAt = (t, z) => {
        const film = smooth(260, 1500, t) * (1 - smooth(K.BACK + 200, K.FLAT - 200, t)), close = t >= K.CUT2 ? 2 : t >= K.CUT1 ? 2.2 : 2.3, back = smooth(K.BACK, K.FLAT - 250, t);
        const size = lerp(1, close * fit, film) / z, q = pos(t), pr = press(t), lift = t > K.ACC && t < K.GO + 200 ? HGT * P * accAmt(t) * (1 - smooth(K.GO, K.GO + 200, t)) : 0;
        const hover = (1.5 - 1.5 * pr) * (t > 250 ? 1 : t / 250) * size * (1 - smooth(K.BACK + 300, K.FLAT - 200, t)) * (1 - draws(t)) + Math.max(0, nose(t)) * 22 * size, turn = rad * (cap(t) - REPOS) * (1 - back);
        return { x: q.x, y: q.y, size, z: q.up + lift + hover, ground: lift, hover, turn, nose: nose(t), roll: roll(t), press: pr, look: look(t, turn), lid: lid(t) };
      };

      /* la caméra : centrée sur la souris, posée sur le titre, repart avec elle, puis deux plans fixes */
      const S1 = { x: lerp(L0.x, T.xr, 0.52), y: lerp(L0.top, L2.base, 0.6) }, S2 = { x: PR.x + PR.w * 0.5, y: PR.y - PR.asc * 0.42 }, S3 = { x: CT.cx - CT.w * 0.06, y: CT.cy };
      const zw = Math.min(0.9, (W * 0.78) / (T.xr - L0.x)), zt = Math.min(1.02, zw * 1.3), follow = (t) => { const q = pos(t); return { x: lerp(INKS.xc, q.x, 0.55), y: q.y + H * 0.07 }; };
      /* le recul : la caméra se redresse et s’éloigne d’un seul mouvement. On ne dessine pas le chemin de la caméra mais celui du bouton :
         du centre de l’écran à sa place, tout droit. La visée est retrouvée par approximations (quatre suffisent). */
      const bk = (t) => ease5((t - K.BACK) / (K.FLAT - K.BACK)), L3 = { pitch: (t) => lerp(48 - move(K.CUT2, K.BACK, 0, 2)(t), 0, bk(t)), yaw: (t) => lerp(-17 + move(K.CUT2, K.BACK, 0, 3)(t), 0, bk(t)), z: (t) => Math.exp(lerp(move(K.CUT2, K.BACK, ln(1.9), ln(2.05))(t), 0, bk(t))) };
      const land = (t) => {
        const u = bk(t); if (u <= 0) return S3; if (u >= 1) return { x: W / 2, y: H / 2 };
        const want = mix({ x: W / 2, y: H / 2 }, S3, u), a = mix(S3, { x: W / 2, y: H / 2 }, u), z = L3.z(t), pitch = L3.pitch(t) * rad, yaw = L3.yaw(t) * rad, at = (x, y) => RELIEF3D.camera({ x, y, h: 0, z, pitch, yaw }, W, H).project(S3.x, S3.y, 0);
        for (let i = 0; i < 4; i++) { const p0 = at(a.x, a.y), px = at(a.x + 1, a.y), py = at(a.x, a.y + 1), ax = px.x - p0.x, bx = py.x - p0.x, ay = px.y - p0.y, by = py.y - p0.y, det = ax * by - bx * ay || 1, ex = want.x - p0.x, ey = want.y - p0.y; a.x += (ex * by - ey * bx) / det; a.y += (ey * ax - ex * ay) / det; }
        return a;
      };
      const V = [
        { to: K.CUT1, aim: (t) => mix(mix(mix(o0, pos(t), ease5((t - 200) / 900)), S1, ease5((t - 1300) / (K.STOP + 250 - 1300))), follow(Math.max(t, K.GO - 200)), ease5((t - K.GO + 120) / 760)), pitch: (t) => move(220, 2050, 0, 41)(t) + move(K.STOP, K.GO, 0, 2)(t) + move(K.GO - 100, K.CUT1, 0, 5)(t), yaw: (t) => move(220, 2150, 0, -16)(t) + move(K.STOP, K.GO + 200, 0, 7)(t) + move(K.GO - 100, K.CUT1 + 300, 0, 17)(t), z: (t) => Math.exp(move(260, K.STOP + 100, ln(z0), ln(zw))(t) + move(K.GO - 100, K.GO + 1100, 0, ln(zt / zw))(t)) },
        { to: K.CUT2, aim: () => S2, pitch: () => 51, yaw: (t) => 20 - move(K.CUT1 - 400, K.CUT2 + 400, 0, 8)(t), z: (t) => Math.exp(move(K.CUT1 - 400, K.CUT2 + 400, ln(0.98), ln(1.08))(t)) },
        { to: 1e9, aim: (t) => land(t), ...L3 },
      ];
      const view = (t) => V.find((v) => t < v.to);
      const sink = (t) => { const r = (t - K.SINK) * (word.w / 620); return (x, y) => 1 - ease5((r - Math.hypot(x - c.x, (y - c.y) * 2)) / (P * 12)); };

      /* la page elle-même : chaque élément a son cadre, puis son contenu */
      const D0 = K.HEAD, FRM = [], frm = (el, at, o2 = {}) => { if (!el) return; const b = wbox(el), m = o2.m ?? 7; FRM.push({ t: at, L: o2.pill ? [CONTOUR.pill(b.x, b.y, b.w, b.h)] : null, b: { x0: b.x - m, y0: b.y - m * 0.7, x1: b.x + b.w + m, y1: b.y + b.h + m * 0.7 }, label: o2.size ? `${b.w} × ${b.h}` : '' }); };
      frm(q('.s-logo'), D0, { m: 10 }); nav.forEach((e, i) => frm(e, D0 + 130 + i * 85, { m: 8 })); frm(sub, D0 + 60, { m: 12, size: 1 }); frm(lnk, D0 + 260);
      drawMark(D0 + 180, 420, 60); build(wordEl, D0 + 260, 420); wipe(ruler, D0 + 380, 600);
      nav.forEach((e, i) => build(e, D0 + 330 + i * 85, 300)); build(sub, D0 + 320, 560); build(lnk, D0 + 480, 340);
      push_(cta.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], { duration: 300, delay: K.INK - 130, fill: 'both', easing: 'cubic-bezier(.36,0,.3,1)' }));
      push_(band.animate([{ clipPath: 'inset(-60% 100% -60% -100%)' }, { clipPath: 'inset(-60% -100% -60% -100%)' }], { duration: 650, delay: K.FLAT - 420, fill: 'both', easing: 'cubic-bezier(.36,0,.3,1)' }));

      /* ---- tout ce que le crayon dessine ---- */
      const OR = colors.orange, INK = colors.ink, lw = clamp(1.7 * fit, 1.5, 3); pen.scale = fit;
      const size = (b) => `${Math.round(Math.abs(b.x1 - b.x0))} × ${Math.round(Math.abs(b.y1 - b.y0))}`;
      const sketch = (t, C) => {
        pen.begin(C);
        if (t < K.CUT1) {
          // dès le départ, elle laisse un trait derrière elle
          if (t > 1000 && t < K.DRAG + 300) for (let i = 0; i < 24; i++) { const u0 = Math.min(t, K.STOP) - (i + 1) * 26, A_ = pos(Math.max(1000, u0)), B_ = pos(Math.max(1000, u0 + 26)); if (u0 < 975) break; pen.line(A_.x, A_.y, B_.x, B_.y, OR, lw * 1.1, 0.95 * (1 - i / 24) * (1 - smooth(K.DRAG, K.DRAG + 300, t))); }
          // le cadre du titre, tiré à la souris
          if (t > K.DRAG && t < K.ACC + 200) { const m = pos(Math.min(t, K.DROP)), b = { x0: m.x, y0: m.y, x1: FR.x1, y1: FR.y1 }; pen.frame(b, { color: OR, w: lw, a: 1 - smooth(K.W3E, K.ACC, t), label: size(b) }); }
          // la ligne de base, tirée sous chaque mot
          RUNS.forEach(([a, b], i) => { if (t > a && t < b + 500 && i < n) { const s0 = pos(a + 1), m = pos(Math.min(t, b)); pen.line(s0.x, T[i].base, m.x, T[i].base, OR, lw * 0.8, 0.75 * (1 - smooth(b + 80, b + 480, t))); } });
          if (t > K.W1 - 20) INKS.lines.forEach((q, i) => pen.trace(q.L, { color: OR, w: lw, u: (L) => ease5((t - L.t + 60) / 400), a: (L) => 1 - smooth(L.t + 480, L.t + 800, t), z: (L) => HGT * P * rise(t, L.t) }));
          if (AL && t > K.ACC0) pen.trace([AL], { color: OR, w: lw * 1.25, u: () => ease5((t - K.ACC0) / (K.ACC - 40 - K.ACC0)), a: () => 1 - smooth(K.ACC + 180, K.ACC + 460, t), z: () => HGT * P * accAmt(t) });
          // la suite de la page
          INKS.rows.forEach((r) => {
            if (t < r.in) return; const k = t - r.in, f = smooth(r.out - 90, r.out + 190, t);
            pen.frame(r.b, { color: OR, w: lw, u: ease5(k / 380), a: 1 - smooth(r.out + 250, r.out + 600, t), label: k > 260 ? size(r.b) : '' });
            pen.fill(r.L, INK, f); pen.trace(r.L, { color: OR, w: lw, u: (L) => ease5((k - 60 - ((L.cx - r.b.x0) / (r.b.x1 - r.b.x0)) * 130) / 340), a: () => 1 - f });
          });
          if (t > K.GO) { const g = G.find((x) => x.hop), u = g.e(clamp((t - g.t0) / (g.t1 - g.t0), 0, 1)); for (let i = 0; i < 26; i++) { const a = u - (i + 1) * 0.011, b = u - i * 0.011; if (a < 0.02) break; const A_ = down(a), B_ = down(b); pen.line(A_.x, A_.y, B_.x, B_.y, OR, lw, 0.9 * (1 - i / 26)); } }
        } else if (t < K.CUT2) {
          pen.fill(PR.from, INK, smooth(K.CUT1 + 420, K.CUT1 + 620, t)); pen.trace(PR.from, { color: OR, w: lw * 0.85, u: (L) => ease5((t - L.t) / 260), a: () => 1 - smooth(K.CUT1 + 420, K.CUT1 + 620, t) });
          const m = pos(Math.min(t, K.P1)); pen.line(P0.x, PR.y, m.x, PR.y, OR, lw * 0.8, 0.75 * (1 - smooth(K.UP, K.UP + 250, t)));
          const pz = price(t); pen.trace(PR.L, { color: OR, w: lw * 1.2, u: (L) => ease5((t - L.t + 90) / 440), a: (L) => 1 - smooth(0.6, 1, pz(L.cx)) * 0.999, z: (L) => HGT * P * pz(L.cx) });
        } else {
          const e = ease5(0) + EZ.lin(clamp((t - K.CUT2) / (K.INK - K.CUT2), 0, 1)); pen.trace([BP], { color: OR, w: lw * 1.5, u: () => e * e * (3 - 2 * e), a: () => 1 - smooth(K.PRESS - 60, K.PRESS + 160, t) });
          for (const f of FRM) { const k = t - f.t; if (k < 0 || k > 900) continue; const a = 1 - smooth(560, 880, k); if (f.L) pen.trace(f.L, { color: OR, w: lw, u: () => ease5(k / 380), a: () => a }); else pen.frame(f.b, { color: OR, w: lw, u: ease5(k / 380), a, grip: 6, label: k > 240 ? f.label : '' }); }
        }
      };
      TL = { short: false, X, Y, pos, view, mouseAt, title, price, sink, sketch, c, press };
    }

    function defaultClick() { return { x: idl.x + idl.w * 0.12, y: idl.y - idl.cap * 0.5 }; }
    const RAD = Math.PI / 180;
    function camAt(t) {
      const v = TL.view(t), a = v.aim(t); return { x: a.x, y: a.y, h: 0, z: v.z(t), pitch: v.pitch(t) * RAD, yaw: v.yaw(t) * RAD };
    }

    /* ---------------- Rendus ---------------- */
    // houle : s’éteint loin des bords de la page pour se raccorder aux filets droits
    const swellAt = (tt, k = 1) => (x, y) => (Math.sin(x * 0.0052 + y * 0.011 + tt * 0.00085) * 0.2 + Math.sin(x * 0.0021 - y * 0.006 - tt * 0.0006) * 0.24) * P * k * smooth(-W * 0.45, 0, x) * (1 - smooth(W, W * 1.45, x));
    function renderIdle() {
      if (!idleSc) return false;
      ip.x += (ip.tx - ip.x) * 0.2; ip.y += (ip.ty - ip.y) * 0.2; ip.a += (ip.ta - ip.a) * 0.12;
      dIdle.render(idleSc, { z: 1, cx: W / 2, cy: H / 2 }, { color: colors.ink, accent: colors.orange, bg: colors.bg, hair: 1, hairPx: 0.6, ptr: ip, lift: 0.95, weight: 0.5 });
      return Math.abs(ip.tx - ip.x) + Math.abs(ip.ty - ip.y) > 0.3 || Math.abs(ip.ta - ip.a) > 0.005;
    }
    /* Le retour : la page est déjà là, posée presque de face, sans coupe ni plongée. */
    function renderReturn(t) {
      const c = camAt(t), C = RELIEF3D.camera(c, W, H), m = TL.mouseAt(t, c.z), k = t - R.PRESS, pr = TL.press(t), flat = smooth(R.GO, R.FLAT - 100, t);
      cvIdle.style.opacity = idleUI.style.opacity = 0; w3.style.visibility = 'visible'; cvHero.style.visibility = 'hidden'; world.style.visibility = '';
      d3.render(C, { P, ink: colors.ink, accent: colors.orange, bg: colors.bg, hair: 0.6, lift: 0.95, weight: 0.5, height: HGT, gap: [6.5, 2.6], pieces: [{ p: titleP, amt: TL.title(t) }],
        rowAlpha: (y) => lerp(1, bandA(y), flat), swell: swellAt(t, 1), heat: { x: m.x, y: m.y, a: 0.35 * smooth(R.WAKE, R.GO, t) * (1 - smooth(R.PRESS - 300, R.PRESS, t)), r: P * 2.4 } });
      world.style.transform = t >= R.FLAT ? 'none' : C.css();
      for (const an of anims) an.currentTime = t;
      cta.style.transform = k < 400 ? `scale(${(1 - 0.05 * pr).toFixed(4)}, ${(1 - 0.14 * pr).toFixed(4)})` : ''; cta.classList.toggle('hot', t > R.PRESS - 220);
      S.ribbon(rib.ph, H * 0.022, rib.off); S.statement(0);
      dCur.draw(C, m, { ink: colors.ink, accent: colors.orange }); cvCur.style.opacity = 1;
    }

    /* Première visite : le champ 3D, puis la page de face. */
    const bandA = (y) => { const b = heroSc.band; return smooth(b[0] - P * 3, b[0], y) * (1 - smooth(b[1], b[1] + P * 3, y)); };
    function renderFilm(t) {
      const c = camAt(t), page = t >= K.CUT2, C = RELIEF3D.camera(c, W, H), m = TL.mouseAt(t, c.z), flatU = smooth(K.BACK, K.FLAT - 150, t);
      cvIdle.style.opacity = 1 - smooth(200, 350, t); idleUI.style.opacity = 1 - smooth(200, 350, t);
      if (t < 350) dIdle.render(idleSc, { z: 1, cx: W / 2, cy: H / 2 }, { color: colors.ink, accent: colors.orange, bg: colors.bg, hair: 1, hairPx: 0.6, lift: 0.95, weight: 0.5, ptr: { x: ip.x, y: ip.y, a: ip.a * (1 - smooth(0, 260, t)) } });
      w3.style.visibility = 'visible'; cvHero.style.visibility = 'hidden'; world.style.visibility = page ? '' : 'hidden';
      const tt = t * 0.001, g = P * 0.5 * (1 - flatU), q2 = 2 * (P * 9) ** 2, moving = TL.pos(t), slow = Math.hypot(TL.X(t + 12) - TL.X(t - 12), TL.Y(t + 12) - TL.Y(t - 12)) / 24, d = t - K.PRESS;
      d3.render(C, {
        P, ink: colors.ink, accent: colors.orange, bg: colors.bg, hair: 0.6, lift: 0.95, weight: lerp(0.4, 0.5, page ? flatU : 1 - smooth(300, 1500, t)), height: HGT, gap: [6.5, 2.6],
        pieces: t < 1400 ? [{ p: word.p, amt: t < K.SINK ? null : TL.sink(t) }] : t >= K.CUT1 && !page ? [{ p: INKS.price.p, amt: TL.price(t) }] : [{ p: titleP, amt: TL.title(t) }],
        rowAlpha: page ? (y) => lerp(1, bandA(y), flatU) : null, swell: swellAt(t, smooth(300, 2500, t)),
        land: (x, y) => (Math.sin(x * 0.0041 + y * 0.0088 + tt * 0.75) * 0.5 + Math.sin(x * 0.0017 - y * 0.0046 - tt * 0.5) * 0.75) * g * (1 - Math.exp(-((y - moving.y) ** 2) / q2)),
        waves: d > 0 && d < 900 ? [{ x: moving.x, y: moving.y, R: d * (W / 1700), a: 0.3 * (1 - d / 900), tint: 0 }] : [], // une seule onde, sans couleur : l’appui sur le bouton
        heat: { x: moving.x, y: moving.y, a: 0.3 * smooth(500, 1200, t) * (1 - smooth(K.BACK, K.BACK + 700, t)) * Math.exp(-moving.up / (P * 2)), r: P * 1.9 },
        ruler: t < 1300 ? { y: word.lane, x0: word.x, x1: lerp(word.x + word.w, word.x, ease5((t - 320) / 850)), u: word.w / 100, big: 22 * word.k, small: 11 * word.k, v: 0, a: 1 } : null,
      });
      TL.sketch(t, C);
      // flou de filé quand la caméra court avec elle ; la souris est sur un autre canevas, donc toujours nette
      const ok = o.mb !== false && !rm(), sp = t < K.STOP || (t > K.GO && t < K.CUT1) ? slow * c.z : 0, dx = TL.X(t + 12) - TL.X(t - 12), dy = TL.Y(t + 12) - TL.Y(t - 12), cyw = Math.cos(c.yaw), syw = Math.sin(c.yaw);
      setBlur(ok ? Math.min(4, Math.max(0, sp - 0.5) * 3) : 0, Math.atan2((-dx * syw + dy * cyw) * Math.cos(c.pitch), dx * cyw + dy * syw));
      // flou de profondeur : les deux plans fixes seulement
      const dv = !ok ? 0 : page ? 1 - smooth(K.BACK, K.BACK + 800, t) : t >= K.CUT1 ? 1 : 0;
      dof.dataset.m = page ? 'macro' : 'vallee'; dof.style.opacity = dv.toFixed(3); dof.style.display = dv > 0.004 ? 'block' : 'none';
      world.style.transform = t >= K.FLAT ? 'none' : C.css();
      for (const an of anims) an.currentTime = t;
      if (page) { const pr = TL.press(t), k = t - K.INK - 120, kick = k > 0 && k < 420 ? Math.sin(k / 45) * Math.exp(-k / 110) * 0.05 : 0; cta.style.transform = t < K.PRESS + 700 ? `scale(${(1 - kick - 0.05 * pr).toFixed(4)}, ${(1 + kick - 0.14 * pr).toFixed(4)})` : ''; }
      cta.classList.toggle('hot', t > K.HOP + 40);
      const r = Math.max(0, t - K.CUT2); rib.ph = 0.6 + r * 0.0009; rib.off = r * 0.06;
      S.ribbon(rib.ph, H * lerp(0.05, 0.022, flatU), rib.off); S.statement(0);
      dCur.draw(C, m, { ink: colors.ink, accent: colors.orange }); cvCur.style.opacity = 1;
    }
    let blurOn = false;
    /* Le filtre ne sait flouter qu’à l’horizontale : on tourne son cadre dans l’axe du mouvement, et l’image en sens inverse. */
    function setBlur(b, th) {
      if (b < 0.4) { if (blurOn) { w3.style.filter = w3.style.transform = cv3.style.transform = cvPen.style.transform = ''; blurOn = false; } return; }
      blurEl.setAttribute('stdDeviation', `${b.toFixed(1)} 0`);
      if (!blurOn) { w3.style.filter = `url(#${id}mb)`; blurOn = true; }
      w3.style.transform = `rotate(${th}rad)`; cv3.style.transform = cvPen.style.transform = `rotate(${-th}rad)`;
    }
    function hud(t) {
      const lb = smooth(700, 1700, t) * (1 - smooth(K.FLAT - 1300, K.FLAT - 300, t));
      lbT.style.transform = `translateY(${(lb - 1) * 100}%)`; lbB.style.transform = `translateY(${(1 - lb) * 100}%)`;
      skip.style.opacity = 1 - smooth(K.HEAD - 300, K.HEAD + 200, t); skip.style.pointerEvents = t < K.HEAD ? '' : 'none';
      prog.style.left = `${(clamp(t / K.FLAT, 0, 1) * 100).toFixed(2)}%`;
    }
    function frame(t) {
      tNow = t;
      if (TL.short) renderReturn(t); else { renderFilm(t); hud(t); }
    }

    /* Accueil : le champ de lignes respire, réagit au pointeur et aux clics. Aucun pictogramme (retour du porteur sur la v5). */
    let heroY = -1, live3 = false, riseAt = -1e9;
    const FLATCAM = () => RELIEF3D.camera({ x: W / 2, y: H / 2, h: 0, z: 1, pitch: 0, yaw: 0 }, W, H);
    /* Pincer, tirer, lâcher : le premier geste de la souris dans l’intro est aussi à vous. */
    let grab = null;
    /* f = force du tiré, de 0 (simple clic) à 1 (tiré à fond). Un clic ne fait qu’un frisson sans couleur ; l’orange n’arrive qu’à partir de la moitié. */
    const ripple = (t, x, y, f) => ({ t, x, y, k: 0.05 + 0.5 * f ** 1.5, life: 420 + 900 * f, tint: smooth(0.45, 1, f) * 0.8 });
    const pluck = (now) => {
      if (!grab) return null;
      if (!grab.off) return { dx: grab.dx, dy: grab.dy };
      const d = now - grab.off; if (d > 1100) { grab = null; return null; }
      const f = Math.abs(grab.dy) / (P * 9), k = Math.exp(-d / (110 + 120 * f)) * Math.cos(d / 38); return { dx: 0, dy: grab.dy * k };
    };
    function heroLive(y, now) {
      const on = !!heroSc && y <= H;
      if (live3) w3.style.visibility = on ? 'visible' : 'hidden';
      if (!on) return;
      if (heroY !== y) { if (heroY >= 0) hp.ta = 0; heroY = y; }
      const still = rm();
      hp.x += (hp.tx - hp.x) * 0.2; hp.y += (hp.ty - hp.y) * 0.2; hp.a += (hp.ta - hp.a) * 0.12;
      waves = waves.filter((w) => now - w.t < w.life);
      const w = waves[waves.length - 1], d = w ? now - w.t : 0, e = y / H, sink = still ? 1 : 1 - smooth(0.3, 0.95, e); // en quittant l’accueil, les lettres rentrent dans les lignes
      const rt = now - riseAt, amt = rt < 1400 && !still ? (x, yy) => EZ.back(clamp((rt - 60 - (x / W) * 460 - (Math.abs(yy - H * 0.45) / H) * 420) / 420, 0, 1)) : sink < 1 ? (x, yy) => clamp(sink * 1.6 - (yy / H) * 0.6, 0, 1) : null, sw = still ? null : swellAt(now - swOff, 1 + e * 2.5), pl = still ? null : pluck(now);
      if (live3) {
        const sx = 2 * (P * 7) ** 2, sy = 2 * (P * 2.6) ** 2, swell = !pl ? sw : (x, yy) => sw(x, yy) + pl.dy * Math.exp(-((x - grab.x - pl.dx) ** 2) / sx - ((yy - grab.y) ** 2) / sy);
        d3.render(FLATCAM(), {
          P, ink: colors.ink, accent: colors.orange, bg: colors.bg, hair: 0.6, lift: 0.95, weight: 0.5, height: HGT, pieces: [{ p: titleP, amt }], rowAlpha: (yy) => (yy < y - P * 4 ? 0 : bandA(yy)), swell,
          heat: !still && hp.a > 0.01 && !(grab && !grab.off) ? { x: hp.x, y: hp.y, a: hp.a, r: P * 4.2 } : grab && !grab.off ? { x: grab.x, y: grab.y, a: 0.9, r: P * 4 } : null,
          waves: still ? [] : waves.map((q) => ({ x: q.x, y: q.y, R: (now - q.t) * (W / 1500), a: q.k * (1 - (now - q.t) / q.life) ** 1.4, tint: q.tint })),
        });
        return;
      }
      dHero.render(heroSc, { z: 1, cx: W / 2, cy: H / 2, px: W / 2, py: H / 2 }, {
        color: colors.ink, accent: colors.orange, hair: 1, hairPx: 0.6, lift: 0.95, weight: 0.5, infinite: true, amt, swell: sw,
        ptr: still ? null : hp, wave: !still && w ? { x: w.x, y: w.y, R: d * (W / 1500), a: w.k * (1 - d / w.life) } : null,
      });
    }

    function loop(now) {
      raf = 0;
      if (destroyed) return;
      const dt = last ? Math.min(64, now - last) : 16; last = now;
      if (state === 'playing' && TL) {
        const t = Math.max(0, (now - t0) * o.speed); // l’heure de l’image peut précéder celle du clic
        if (t >= END) { finish(); return; }
        frame(t); raf = requestAnimationFrame(loop);
      } else if (state === 'idle') { if (renderIdle()) raf = requestAnimationFrame(loop); }
    }
    const kick = () => { if (!raf && !destroyed) { last = 0; raf = requestAnimationFrame(loop); } };

    /* ---------------- États ---------------- */
    function resetSite() { if (site) { site.stop(); site = null; } $$('.hand').forEach((h) => h.remove()); delete root.dataset.hand; scroller.scrollTop = 0; world.inert = true; }
    function toIdle() {
      cancelAnimationFrame(raf); raf = 0; clearTimeout(autoT);
      resetSite(); setState('idle'); clickPt = null;
      if (o.mode === 'final') needFilm();
      if (o.short) { // elle dort déjà sur la page : pas d’écran d’ouverture, l’horloge attend juste que tout soit prêt
        if (rm()) finish(); else { lbT.style.transform = 'translateY(-100%)'; lbB.style.transform = 'translateY(100%)'; skip.style.opacity = 0; skip.style.pointerEvents = 'none'; setBlur(0, 0); pen.clear(); dof.style.display = 'none'; seek(0, true); t0 += 180; }
        return;
      }
      restIdle();
      if (o.mode !== 'still' && o.still == null && o.startAt == null && !rm()) openLater();
    }
    const openLater = () => prepLater(() => { buildTimeline(); prepT = setTimeout(warmUp, 60); });
    function restIdle() {
      setBlur(0, 0); pen.clear(); world.style.transform = 'none';
      cvIdle.style.opacity = 1; idleUI.style.opacity = 1; cvCur.style.opacity = 0; dof.style.display = 'none'; world.style.visibility = ''; w3.style.visibility = ''; cvHero.style.visibility = ''; cta.style.transform = ''; root.dataset.live = '0';
      lbT.style.transform = 'translateY(-100%)'; lbB.style.transform = 'translateY(100%)';
      ip.a = ip.ta = 0; skip.style.opacity = 1; skip.style.pointerEvents = ''; renderIdle();
    }
    /* La première fois qu’un flou ou un plan s’affiche, le navigateur compile ses effets et perd quelques images.
       On les joue donc une fois, cachés sous l’écran d’ouverture, avant le clic. */
    function warmUp() {
      if (warmed || destroyed || state !== 'idle') return; const q = [900, 1180, 1300, 1420, 1600, 1750, 3300, 7100, 7500, K.CUT1 - 100, 9500, K.CUT2 + 100, 10700, 11500, 11900, 12500];
      const step = () => {
        if (destroyed || state !== 'idle') return; const t = q.shift();
        if (t == null) { warmed = true; restIdle(); return; }
        renderFilm(t); cvIdle.style.opacity = idleUI.style.opacity = 1; cvCur.style.opacity = 0; setTimeout(() => requestAnimationFrame(step), 24);
      };
      step();
    }
    function start(pt) { if (rm()) return finish(); clickPt = pt || defaultClick(); seek(0, true); }
    /* Place l’horloge à t ; play = false : image fixe (storyboard, pause). */
    function seek(t, play = true) {
      if (rm() && o.still == null) return finish();
      clearTimeout(autoT);
      if (!clickPt) clickPt = defaultClick();
      resetSite(); buildTimeline();
      setState(play ? 'playing' : 'paused');
      t0 = performance.now() - t / o.speed; last = 0;
      if (t > 400) cvIdle.style.opacity = idleUI.style.opacity = 0;
      frame(t);
      if (play) kick();
    }
    function finish(fromSkip) {
      cancelAnimationFrame(raf); raf = 0; clearTimeout(autoT);
      if (!W || !H) return;
      needSite();
      const played = state === 'playing' && !fromSkip, now = performance.now();
      setState('done');
      anims.forEach((a) => a.cancel()); anims = [];
      world.querySelectorAll('.rv').forEach((el) => el.classList.remove('rv'));
      S.statement(0); setBlur(0, 0); cta.classList.remove('hot'); cta.style.transform = ''; live3 = d3.gl && !d3.lost; root.dataset.live = live3 ? '1' : '0'; grab = null;
      w3.style.visibility = live3 ? 'visible' : 'hidden'; cvHero.style.visibility = live3 ? 'hidden' : '';
      cvIdle.style.opacity = 0; idleUI.style.opacity = 0;
      cvCur.style.opacity = 0; dof.style.display = 'none'; world.style.visibility = '';
      lbT.style.transform = 'translateY(-100%)'; lbB.style.transform = 'translateY(100%)';
      pen.clear(); world.style.transform = 'none';
      const last3 = played ? TL.pos(END) : null;
      hp.a = hp.ta = 0; waves = []; heroY = -1; swOff = state === 'done' && played ? now - END : 0; // la houle continue sans à-coup
      world.inert = false; scroller.scrollTop = 0;
      S.ribbon(rib.ph, H * 0.022, rib.off); heroLive(0, now);
      if (o.mode !== 'still') site = SITE.activate({ root, scroller, world, S, rm, onHero: heroLive, onRise: (n) => { riseAt = n; }, ribbon: rib, onReplay: o.onReplay });
      if (played && mouse) handOver(last3);
      if (played && (document.activeElement === document.body || root.contains(document.activeElement))) scroller.focus({ preventScroll: true }); // lancée au clavier : on peut continuer au clavier
      if (fromSkip) { scroller.focus({ preventScroll: true }); if (!rm()) root.animate([{ opacity: 0.3 }, { opacity: 1 }], { duration: 380, easing: 'ease-out' }); }
    }
    /* Fin de l’intro : la souris quitte le bouton et rejoint la vôtre. */
    function handOver(from) {
      const h = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); h.setAttribute('viewBox', '0 0 22 30'); h.setAttribute('class', 'hand'); h.innerHTML = SITE.ARROW; root.appendChild(h); root.dataset.hand = '1';
      const at = (x, y) => `translate(${x - 1}px, ${y - 1}px)`, t1 = performance.now(), D1 = 480;
      const step = (now) => { const u = clamp((now - t1) / D1, 0, 1), e = EZ.ios(u); h.style.transform = at(lerp(from.x, mouse.x, e), lerp(from.y, mouse.y, e)); if (u < 1 && state === 'done') requestAnimationFrame(step); else { h.remove(); delete root.dataset.hand; } };
      h.style.transform = at(from.x, from.y); requestAnimationFrame(step);
    }

    /* ---------------- Entrées ---------------- */
    hit.addEventListener('click', (e) => {
      if (state !== 'idle') return;
      const r = root.getBoundingClientRect();
      start(e.detail ? { x: e.clientX - r.left, y: e.clientY - r.top } : null);
    });
    skip.addEventListener('click', () => finish(true));
    /* Le premier geste : faire défiler l’écran d’ouverture lance le film, comme un clic. */
    const nudge = () => { if (ready && state === 'idle' && !o.short && o.mode !== 'final' && o.startAt == null && o.still == null) start({ x: idl.x + idl.w / 2, y: idl.y - idl.cap * 0.5 }); }; // du milieu du mot, au centre de l’écran
    const keyNudge = (e) => { if (['ArrowDown', 'PageDown', ' ', 'Spacebar'].includes(e.key) && !e.target.closest?.('input, textarea, select') && state === 'idle') { e.preventDefault(); nudge(); } };
    root.addEventListener('wheel', (e) => { if (e.deltaY > 0) nudge(); }, { passive: true });
    root.addEventListener('touchmove', nudge, { passive: true });
    window.addEventListener('keydown', keyNudge);
    root.addEventListener('pointermove', (e) => {
      const r = root.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (e.pointerType === 'mouse') mouse = { x, y };
      if (grab && !grab.off) { grab.dx = clamp(e.clientX - grab.sx, -P * 8, P * 8); grab.dy = clamp(e.clientY - grab.sy, -P * 9, P * 9); }
      if (state === 'idle' && !rm()) { ip.tx = x; ip.ty = y; ip.ta = 1; kick(); }
      else if (state === 'done' && !rm()) { const wy = y + scroller.scrollTop; if (hp.a < 0.05) { hp.x = x; hp.y = wy; } hp.tx = x; hp.ty = wy; hp.ta = wy < H ? 1 : 0; }
    });
    root.addEventListener('pointerleave', () => { ip.ta = 0; hp.ta = 0; mouse = null; if (state === 'idle') kick(); });
    scroller.addEventListener('pointerdown', (e) => {
      if (state !== 'done' || rm() || e.target.closest('a, button, input, textarea, select, label')) return;
      const r = root.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top + scroller.scrollTop, now = performance.now();
      if (y < H) { grab = live3 ? { x, y, dx: 0, dy: 0, sx: e.clientX, sy: e.clientY, off: 0 } : null; if (!grab) waves.push(ripple(now, x, y, 0)); }
    });
    const letGo = () => { if (!grab || grab.off) return; const now = performance.now(), f = clamp(Math.abs(grab.dy) / (P * 9), 0, 1); waves.push(ripple(now, grab.x, grab.y, f)); if (f < 0.04) grab = null; else grab.off = now; };
    window.addEventListener('pointerup', letGo); window.addEventListener('pointercancel', letGo);

    function peek(t) { seek(t, false); }
    function relayout() {
      if (destroyed || !layout()) return;
      if (state === 'idle') { renderIdle(); openLater(); }
      else if (state === 'playing') { buildTimeline(); frame(tNow); }
      else if (state === 'paused') peek(tNow);
      else { const y = scroller.scrollTop; if (site) { site.stop(); site = null; } finish(); scroller.scrollTop = y; }
    }
    let roRaf = 0, lastW = 0, lastH = 0;
    const ro = new ResizeObserver(() => {
      if (root.clientWidth === lastW && root.clientHeight === lastH) return;
      lastW = root.clientWidth; lastH = root.clientHeight;
      cancelAnimationFrame(roRaf); roRaf = requestAnimationFrame(relayout);
    });
    let ready = false;
    world.inert = true;
    fontsReady().then(() => {
      if (destroyed) return;
      ready = true;
      layout(); lastW = W; lastH = H; ro.observe(root);
      if (o.mode === 'final' || (rm() && o.still == null)) { // mouvement réduit : directement le site, préparé lui aussi par petits morceaux
        const go = () => { if (destroyed || state !== 'idle') return; const f = base.shift(); if (f) { f(); prepT = setTimeout(go, 0); } else finish(); };
        prepT = setTimeout(go, 0);
      }
      else { toIdle(); if (o.startAt != null) seek(o.startAt); else if (o.still != null) peek(o.still); else if (o.go) requestAnimationFrame(() => requestAnimationFrame(nudge)); }
    });

    return {
      root, scroller,
      get state() { return state; }, get t() { return tNow; }, get end() { return END; }, get site() { return site; },
      replay() { if (ready) toIdle(); },
      skip() { if (ready && state !== 'done') finish(true); },
      seek(t) { if (ready) seek(t); },
      peek(t) { if (ready) peek(t); },
      refresh() { if (ready) relayout(); },
      // mesure des mouvements : caméra, souris (page et écran), coin du bouton à l’écran
      probe(t) { const c = camAt(t), m = TL.mouseAt(t, c.z), C = RELIEF3D.camera(c, W, H), b = wbox(cta), p = C.project(m.x, m.y, m.z), q = C.project(b.cx, b.cy, 0); return { x: p.x, y: p.y, turn: m.turn, nose: m.nose, roll: m.roll, up: m.z, size: m.size * p.k, cx: c.x, cy: c.y, z: c.z, pitch: c.pitch, yaw: c.yaw, bx: q.x, by: q.y }; },
      destroy() { destroyed = true; window.removeEventListener('keydown', keyNudge); window.removeEventListener('pointerup', letGo); window.removeEventListener('pointercancel', letGo); cancelAnimationFrame(raf); clearTimeout(autoT); ro.disconnect(); if (site) site.stop(); anims.forEach((a) => a.cancel()); if (d3) d3.destroy(); root.remove(); },
    };
  }

  return { create, SHOTS, END: K.END, RETOUR: R.END };
})();
