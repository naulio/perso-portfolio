/* UCLICKED — version téléphone : l’appli.
   Un écran par page, qui s’enclenche au doigt. Une barre d’onglets en bas, et la souris qui s’y tient debout sur l’onglet actif.
   Textes, tarifs et dessins viennent du site ordinateur (site.js, phrase.js, signes.js) : rien n’est recopié à la main.
   Règle de couleur : l’orange marque l’endroit où le doigt touche. */
const APP = (() => {
  const { clamp, smooth } = TRAME;
  const lerp = (a, b, u) => a + (b - a) * u;
  const EZ = {
    io: (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2),
    out: (u) => 1 - (1 - u) ** 3,
    back: (u) => { const c = 1.6; return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2; },
  };
  const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NB = ' ';
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const buzz = (ms = 8) => { try { const ua = navigator.userActivation; if (navigator.vibrate && (!ua || ua.hasBeenActive)) navigator.vibrate(ms); } catch (e) { /* pas de vibreur */ } }; // seulement après un premier toucher
  const setFont = (g, f) => { g.font = f.css; if ('fontStretch' in g) g.fontStretch = f.stretch || 'normal'; };
  const DISP = (fs, st) => ({ css: `900 ${fs.toFixed(1)}px Anybody, "Arial Black", sans-serif`, stretch: st || 'normal' });
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const on = (el, ev, f, o) => el.addEventListener(ev, f, o);

  const { SERV, STEPS, MAINT, INC, PLACES, STATEMENT, MARK } = SITE;
  const { OPT, BASE, MOIS, GROUPS } = PHRASE;
  const mt = MAINT.a; // la plante (vote v6)
  const TABS = [['studio', 'Studio'], ['services', 'Services'], ['methode', 'Méthode'], ['tarif', 'Tarif'], ['contact', 'Contact']];
  const TAB_OF = { accueil: 0, studio: 0, services: 1, realisations: 1, methode: 2, tarif: 3, estimation: 3, entretien: 3, contact: 4, fin: 4 };

  /* ---------------- Le balisage ---------------- */
  const H2 = (lines) => `<h2 class="h2" aria-label="${esc(lines.join(' '))}">${lines.map((l, i) => `<span class="ln" aria-hidden="true"><span style="--d:${i}">${l}</span></span>`).join('')}</h2>`;
  const SG = (k) => `<span class="sg" data-sg="${k}" aria-hidden="true"><canvas></canvas></span>`;
  const statement = STATEMENT.replace(/ \{/g, NB + '{').split(' ').map((w) => {
    const m = w.match(/^([^{]*)\{(\w+)\}(.*)$/);
    if (!m) return `<span class="w">${w}</span>`;
    return `<span class="nb"><span class="w">${m[1].replace(NB, '')}</span>${NB}${SG(m[2])}${m[3] ? `<span class="w">${m[3]}</span>` : ''}</span>`;
  }).join(' ');
  // la phrase d’estimation, à plat : '@clé' = un mot à allumer, '#' = le nombre de pages
  const PH = ['Un site', '#', ', avec', '@galerie', ',', '@carte', ',', '@reseaux:mes réseaux en direct', ', où l’on peut', '@rdv', ',', '@form', ',', '@pay', 'ou', '@shop', '. Il me faut aussi', '@textes', ',', '@logo', ',', '@langue', 'et', '@seo:plus de Google', '. Ensuite,', '@mois:vous l’entretenez', '.'];
  const phHTML = PH.map((w) => {
    const sp = /^[,.]/.test(w) ? '' : ' ';
    if (w === '#') return `${sp}<span class="ph-n"><span class="ph-de">d’</span><b>une page</b><button type="button" data-pg="-1" aria-label="Une page de moins">−</button><button type="button" data-pg="1" aria-label="Une page de plus, 100 €">+</button></span>`;
    if (w[0] !== '@') return `${sp}${esc(w)}`;
    const [k, t] = w.slice(1).split(':'), o = k === 'mois' ? { f: t, d: '39 € par mois' } : OPT[k];
    return `${sp}<button class="ph-o" type="button" data-k="${k}" aria-pressed="false" aria-label="${esc((t || o.f) + ', ' + o.d)}">${esc(t || o.f)}</button>`;
  }).join('').trim();
  const besoin = [...SERV.map((s) => [s.k, s.opt]), ['nsp', 'en parler d’abord']].map(([v, t]) => `<option value="${v}"${v === 'nsp' ? ' selected' : ''}>${esc(t)}</option>`).join('');

  const app = $('#app');
  app.innerHTML = `
  <header class="top">
    <div class="brand"><a class="logo" href="#accueil" data-go="accueil" aria-label="uclicked, retour à l’accueil">${MARK}<span>uclicked</span></a><button class="re" type="button" data-replay aria-label="Revoir l’intro"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.6 9.2A7 7 0 1 1 5 13.6"/><path d="M4.4 4.6v4.9h4.9"/></svg></button></div>
    <a class="pill sm hd-dv" href="#contact" data-go="contact"><span>Devis</span><i aria-hidden="true">→</i></a>
  </header>
  <main class="pages" id="pages">
    <section class="pg pg-home" id="accueil">
      <canvas class="home-cv" aria-hidden="true"></canvas>
      <h1 class="sr-only">Bon, vous avez cliqué.</h1>
      <div class="home-low">
        <p class="sub"><b>Studio web indépendant, par Lucas Dupont.</b> On conçoit et on développe des sites sur mesure pour les commerces, les artisans et les indépendants.</p>
        <div class="act"><a class="pill cta" href="#contact" data-go="contact"><span>Demander un devis</span><i aria-hidden="true">→</i></a><a class="lnk" href="#tarif" data-go="tarif">Voir le prix de départ</a></div>
      </div>
    </section>

    <section class="pg" id="studio"><div class="in">
      <h2 class="sr-only">Le studio</h2>
      <p class="state">${statement}</p>
    </div></section>

    <section class="pg dk" id="services"><div class="in">
      <h2 class="sr-only">Services</h2>
      <div class="sv-cv" aria-hidden="true"><canvas></canvas></div>
      <div class="sv-track" tabindex="0" aria-label="Services : faites glisser">${SERV.map((s, i) => `<article class="sv-card" aria-label="${i + 1} sur ${SERV.length}"><h3>${s.t.map((l) => `<span>${l}</span>`).join('<br>')}</h3><p>${s.d || mt.s}</p><a class="pill inv" href="#contact" data-go="contact" data-pick="${s.k}"><span>C’est ce qu’il me faut</span><i aria-hidden="true">→</i></a></article>`).join('')}</div>
      <div class="sv-dots">${SERV.map((s, i) => `<button type="button" data-i="${i}" aria-label="${esc(s.t.join(' '))}"${i ? '' : ' aria-current="true"'}><b></b><span aria-hidden="true">${esc(s.t.join(' '))}</span></button>`).join('')}</div>
    </div></section>

    <section class="pg" id="realisations"><div class="in">
      ${H2(['Trois places', 'à prendre'])}
      <p class="p rv" style="--d:2;margin-top:1.4cqh">Les réalisations du studio s’afficheront ici, avec l’accord des clients. Pour l’instant, ces trois emplacements sont libres.</p>
      <div class="wk">${PLACES.map((p, i) => `<a class="wk-i rv" style="--d:${3 + i}" href="#contact" data-go="contact" data-pick="nsp"><span class="wk-cv"><canvas data-pg="${p.k}" aria-hidden="true"></canvas></span><span class="wk-t"><b>${p.n}</b><em>Place libre, <i>je la prends →</i></em></span></a>`).join('')}</div>
    </div></section>

    <section class="pg" id="methode"><div class="in">
      ${H2(['Comment', 'ça se passe'])}
      <ol class="mt">${STEPS.map((s, i) => `<li class="rv" style="--d:${2 + i * 1.6}"><span class="mt-cv"><canvas data-sg="${s.sg}" aria-hidden="true"></canvas></span><div><b>${s.t}</b><p>${s.d}</p></div></li>`).join('')}</ol>
    </div></section>

    <section class="pg" id="tarif"><div class="in">
      ${H2(['Prix', 'de départ'])}
      <p class="p rv" style="--d:2;margin-top:1.2cqh">Chaque site fait l’objet d’un devis. Ce montant sert à savoir tout de suite si on peut travailler ensemble.</p>
      <div class="pr"><canvas aria-hidden="true"></canvas><span class="pr-from rv" style="--d:3" aria-hidden="true">à partir de</span><p class="sr-only">À partir de 400 euros.</p></div>
      <p class="pr-no rv" style="--d:4">C’est le prix d’un site vitrine d’une page. Chaque ajout a son prix, juste en dessous.</p>
      <div class="act rv" style="--d:5;padding-bottom:1.6cqh"><button class="pill out" type="button" data-sheet="compris"><span>Ce qui est compris</span><i aria-hidden="true">→</i></button></div>
    </div></section>

    <section class="pg dk" id="estimation"><div class="in">
      ${H2(['Et pour', 'le vôtre ?'])}
      <p class="p rv" style="--d:2;margin-top:1cqh">Allumez les mots qui vous conviennent.</p>
      <p class="ph rv" style="--d:3" role="group" aria-label="Composez votre site : chaque mot souligné est une option">${phHTML}</p>
      <div class="tp rv" style="--d:4"><p class="tp-r" aria-hidden="true"><span>à partir de</span><b class="tp-tot">400${NB}€</b></p><p class="tp-m" aria-hidden="true"></p><div class="tp-bar" aria-hidden="true"><div class="tp-seg"></div></div><p class="sr-only" role="status" aria-live="polite" data-say></p></div>
      <p class="op-note rv" style="--d:5" data-note></p>
      <div class="es-act rv" style="--d:6"><a class="pill inv" href="#contact" data-send><span>Envoyer cette phrase</span><i aria-hidden="true">→</i></a><button class="lnk" type="button" data-sheet="prix">Tous les prix</button><button class="lnk" type="button" data-off hidden>Tout éteindre</button></div>
    </div></section>

    <section class="pg" id="entretien"><div class="in">
      <div class="ho rv"><span class="ho-cv"><canvas aria-hidden="true"></canvas></span><div><h2>${mt.t}</h2><p>${mt.d}</p></div></div>
      <p class="ho-p rv" style="--d:1"><b>39${NB}€</b><span>par mois</span></p>
      <p class="p rv" style="--d:2">Jusqu’à trois petites modifications par mois, non reportées. Un changement plus gros passe par un devis.</p>
      <div class="ho-a rv" style="--d:3"><h3>L’hébergeur, c’est vous qui le choisissez</h3><p>Le compte est à votre nom et il le reste. On vous aide à choisir, à ouvrir le compte et à tout brancher.</p><p>Le nom de domaine et l’hébergement se paient chez le fournisseur. Son prix dépend de votre site : on le regarde ensemble avant de commencer.</p></div>
    </div></section>

    <section class="pg dk grow" id="contact"><div class="in">
      ${H2(['Écrivez-nous'])}
      <form class="fm-w" novalidate aria-label="Demande de devis">
        <div class="fm">
          <label class="fl"><span aria-hidden="true">Bonjour, je m’appelle</span><input name="nom" aria-label="Votre nom" autocomplete="name" placeholder="votre nom" required aria-describedby="m-st"></label>
          <label class="fl"><span aria-hidden="true">Je suis</span><input name="metier" aria-label="Votre activité (facultatif)" autocomplete="organization-title" placeholder="fleuriste, ostéo, électricien…"></label>
          <label class="fl"><span aria-hidden="true">Je voudrais</span><select name="besoin" aria-label="Votre besoin">${besoin}</select></label>
          <label class="fl"><span aria-hidden="true">Répondez-moi à</span><input name="email" type="email" inputmode="email" aria-label="Votre adresse e-mail" autocomplete="email" placeholder="mon adresse e-mail" required aria-describedby="m-st"></label>
        </div>
        <div class="fm-est" hidden><div><b>Votre estimation part avec le message</b><span data-est></span></div><button type="button" data-unest>Retirer</button><input type="hidden" name="estimation"></div>
        <label class="fm-msg">Autre chose à nous dire ? (facultatif)<textarea name="msg" rows="2"></textarea></label>
        <label class="ck"><input type="checkbox" name="ok" required aria-describedby="m-st"><span>J’accepte que ces informations servent à me recontacter. [Politique de confidentialité à rédiger]</span></label>
        <div class="fm-end"><button class="pill inv" type="submit"><span>Envoyer</span><i aria-hidden="true">→</i></button></div>
        <p class="st" id="m-st" role="status" aria-live="polite"></p>
        <p class="fm-alt">Ou directement par e-mail : [adresse à définir]</p>
      </form>
    </div></section>

    <section class="pg grow" id="fin"><div class="in">
      <h2 class="sr-only">Pour finir</h2>
      <p class="ft">Vous avez <span class="nb">cliqué${NB}${SG('clic')},</span> <span class="nb">défilé${NB}${SG('molette')}</span> et même tout <span class="nb">lu${NB}${SG('loupe')}.</span> Alors soit <a href="#contact" data-go="contact">vous nous <span class="nb"><span class="hand">écrivez</span>${NB}${SG('enveloppe')}</span></a>, soit <a href="#contact" data-go="contact" data-pick="nsp">on prend un <span class="nb">café${NB}${SG('tasse')}</span></a>.</p>
      <div class="ft-field" aria-hidden="true"><canvas></canvas></div>
      <nav class="ft-nav" aria-label="Plan du site">${TABS.map(([id, t]) => `<a href="#${id}" data-go="${id}">${t}</a>`).join('')}</nav>
      <div class="ft-small">
        <p>Mentions légales, confidentialité, cookies <em>[à rédiger]</em></p>
        <div class="ft-row"><button type="button" data-up>Retour en haut ↑</button><button type="button" data-share hidden>Partager</button><button type="button" data-install hidden>Installer l’appli</button><a href="../?pc">Version ordinateur</a></div>
        <p data-ios hidden>Sur iPhone : Partager, puis « Sur l’écran d’accueil ». Le site s’ouvre alors comme une appli.</p>
        <p>© 2026 UCLICKED · Lucas Dupont</p>
      </div>
    </div></section>
  </main>
  <nav class="tabs" aria-label="Navigation principale">${TABS.map(([id, t]) => `<a href="#${id}" data-go="${id}">${t}</a>`).join('')}</nav>
  <canvas class="mouse" aria-hidden="true"></canvas>
  <div class="sheet" hidden><div class="scrim" data-close></div><div class="panel" role="dialog" aria-modal="true" aria-labelledby="sh-t"><div class="grab" aria-hidden="true"></div><div class="sh-hd"><h2 id="sh-t"></h2><button type="button" data-close>Fermer</button></div><div class="sh-body"></div></div></div>
  <div class="turn" aria-hidden="true"><p>Cette version se lit en hauteur.<small>Tournez votre téléphone.</small></p></div>`;
  $$('.state .w').forEach((w, i) => w.style.setProperty('--d', i));

  const pages = $('.pages'), PG = $$('.pg'), tabsEl = $('.tabs'), topEl = $('.top'), tabA = $$('a', tabsEl);
  let W = 0, H = 0, T = null, ready = false, cur = -1;

  /* ---------------- Le titre de l’accueil : quatre lignes, chacune à sa largeur de police ----------------
     En hauteur, « Bon, vous avez cliqué. » se lit sur quatre lignes. La taille remplit l’écran,
     et chaque mot prend la largeur de police (Anybody, 50 à 150 %) qui le fait tenir. */
  const STRETCH = [['ultra-condensed', 50], ['extra-condensed', 62.5], ['condensed', 75], ['semi-condensed', 87.5], ['normal', 100], ['semi-expanded', 112.5], ['expanded', 125], ['extra-expanded', 150]];
  function fitTitle(top, bottom) {
    const can = 'fontStretch' in CanvasRenderingContext2D.prototype, ST = can ? STRETCH : [['normal', 100]];
    const pad = Math.round(clamp(W * 0.05, 16, 28)), avail = W - pad * 2, words = ['Bon,', 'vous', 'avez', 'cliqué.'];
    let fs = Math.min(230, (bottom - top) / 3.42);
    for (const w of words) fs = Math.min(fs, (avail * 100) / TRAME.measure(DISP(100, ST[0][0]), w).w);
    const lines = words.map((t) => {
      let best = ST[0]; for (const s of ST) if (TRAME.measure(DISP(fs, s[0]), t).w <= avail) best = s;
      const font = DISP(fs, best[0]), m = TRAME.measure(font, t);
      return { t, font, w: m.w, asc: m.asc, desc: m.desc, st: best[1] };
    });
    const cap = TRAME.measure(DISP(fs), 'B').asc, lh = fs * 0.84, block = cap + lh * 3 + lines[3].desc;
    const y0 = top + Math.max(0, (bottom - top - block) * 0.3) + cap;
    lines.forEach((L, i) => { L.x = pad; L.y = y0 + i * lh; });
    return { pad, fs, lh, cap, lines, P: clamp(Math.round(fs / 15), 7, 11) };
  }
  function buildTitle() {
    const homeLow = $('.home-low'), t = fitTitle(topEl.offsetHeight + 4, homeLow.offsetTop - 10);
    t.sc = TRAME.scene({ x0: -W, w: W * 3, y0: -H * 0.8, h: H * 3.8, pitch: t.P, texts: [], font: DISP(10) }); // assez large pour la vue de loin de l’intro
    t.band = [-1e9, homeLow.offsetTop - t.P * 2]; // sur l’accueil, les filets s’arrêtent avant le texte
    t.layers = t.lines.map((L) => TRAME.layer(t.sc, { x: L.x - 6, y: L.y - L.asc - 8, s: Math.max(L.w + 12, L.asc + L.desc + 16) }, (g, x, y) => { setFont(g, L.font); g.fillStyle = '#fff'; g.fillText(L.t, x + 6, y + 8 + L.asc); }));
    return t;
  }
  const one = () => 1;
  /* trace le titre (et d’éventuels dessins en plus) dans un tiroir TRAME. o : cam, amt(i, x, y), extra, ptr, heat, wave, accent, swell */
  function paintTitle(D, now, o = {}) {
    const P = T.P, tt = now * 0.0011, sw = o.swell ?? 1;
    // o.lines : combien de lignes du titre sont déjà là (les autres ne coûtent rien)
    const L = T.layers.slice(0, o.lines ?? 4).map((l, i) => ({ l, amt: o.amt ? (x, y) => o.amt(i, x, y) : one }));
    if (o.extra) L.push(...o.extra);
    T.sc.band = o.band === undefined ? T.band : o.band;
    const z = o.z || 1;
    D.render(T.sc, { z, cx: W / 2, cy: H / 2 + (o.cam || 0) }, {
      color: '#111', accent: o.accent || null, bg: '#fff', hair: 1, hairPx: 0.6, lift: 0.95, weight: 0.5, coarse: Math.round(8 / z), swellInk: true, // vue de loin : filets plats encore moins détaillés
      ptr: o.ptr || null, heat: o.heat ?? 1, wave: o.wave || null, layers: L,
      swell: sw > 0.001 && !RM() ? (x, y) => Math.sin(x * 0.011 + y * 0.019 + tt) * P * 0.1 * sw : null,
    });
  }

  /* ---------------- L’accueil ---------------- */
  const home = (() => {
    const sec = $('#accueil'), cv = $('.home-cv'), D = TRAME.drawer(cv, 2);
    const ptr = { x: 0, y: 0, a: 0, ta: 0, down: 0 };
    let wave = null, riseAt = -1e9, amtFn = null, hidden = false;
    const pos = (e) => { const r = sec.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    on(sec, 'pointerdown', (e) => { if (e.target.closest('a, button') || !ready) return; [ptr.x, ptr.y] = pos(e); ptr.ta = 1; ptr.down = performance.now(); wake(); });
    on(sec, 'pointermove', (e) => { if (!ptr.down) return; [ptr.x, ptr.y] = pos(e); wake(); });
    const up = (cancel) => {
      if (!ptr.down) return; const now = performance.now(), held = now - ptr.down; ptr.ta = 0; ptr.down = 0;
      if (!cancel) wave = { x: ptr.x, y: ptr.y, t: now, tint: held > 380 }; // un appui long : l’orange part avec l’onde
      wake();
    };
    on(window, 'pointerup', () => up(false)); on(window, 'pointercancel', () => up(true));
    return {
      size() { D.size(W, H); },
      rise(now) { riseAt = now; },
      set amt(f) { amtFn = f; }, set hidden(v) { hidden = v; },
      render(now) {
        if (hidden) return false;
        ptr.a += (ptr.ta - ptr.a) * 0.16;
        const heat = ptr.down ? smooth(140, 700, now - ptr.down) : ptr.a;
        let w = null; if (wave) { const d = now - wave.t; if (d > 1100) wave = null; else w = { x: wave.x, y: wave.y, R: d * 0.42, a: 0.5 * (1 - d / 1100) }; }
        const rt = now - riseAt, rising = rt < 1500;
        const amt = amtFn || (rising ? (i, x) => EZ.back(clamp((rt - 60 - i * 90 - (x / W) * 380) / 430, 0, 1)) : null);
        paintTitle(D, now, { amt, ptr: ptr.a > 0.01 ? { x: ptr.x, y: ptr.y, a: ptr.a } : null, heat, wave: w, accent: heat > 0.04 || (w && wave.tint) ? '#E8432A' : null });
        return !!(w || rising || ptr.down || ptr.a > 0.02);
      },
    };
  })();

  /* ---------------- Les reliefs des pages (signes.js) ---------------- */
  const RL = [];
  function relief(cv, o, key, pitch, listenEl) {
    const r = SIGNES.relief(cv, o), e = { r, cv, key, pitch, pg: cv.closest('.pg') };
    if (listenEl) r.listen(listenEl);
    RL.push(e); return e;
  }
  const inl = { outside: false, lift: 0.5, weight: 0.64, pad: 0.02, blur: 0.2, breathe: 0.12, heat: 0 };
  $$('.state .sg canvas, .ft .sg canvas').forEach((c) => relief(c, inl, c.parentElement.dataset.sg, (b) => Math.max(2.4, b.height / 7.5)));
  let tallTop = 0;
  const tall = ({ g }, w, h) => { // « 400 € », aussi large que l’écran
    const set = (px) => { g.font = `900 ${px}px Anybody`; if ('fontStretch' in g) g.fontStretch = 'condensed'; /* serré : le chiffre gagne en hauteur */ const a = g.measureText('400'), b = g.measureText('€'); return { a: a.width, w: a.width + b.width + px * 0.14, h: a.actualBoundingBoxAscent }; };
    let m = set(100); const fs = Math.min((h * 62) / m.h, (w * 92) / m.w); m = set(fs); const y = (h + m.h) / 2 + h * 0.06, x = (w - m.w) / 2; g.fillText('400', x, y); g.fillText('€', x + m.a + fs * 0.14, y); tallTop = y - m.h;
  };
  const Rserv = relief($('.sv-cv canvas'), { ink: '#fff', bg: '#111', hair: 0.55, lift: 2.3, pad: 0.1, breathe: 0.16 }, SERV[0].sg, (b) => clamp(b.height / 40, 5, 9), $('.sv-cv'));
  $$('.wk-cv canvas').forEach((c) => relief(c, { draw: SIGNES.PAGES, hair: 0.5, lift: 2.2, weight: 0.6, blur: 0.25 }, c.dataset.pg, (b) => clamp(b.height / 24, 4, 7), c.closest('.wk-i')));
  $$('.mt-cv canvas').forEach((c) => relief(c, { hair: 0.5, lift: 2, pad: 0.04, outside: false, breathe: 0.14 }, c.dataset.sg, (b) => clamp(b.height / 15, 3.2, 6), c.parentElement));
  relief($('.pr canvas'), { draw: { p: tall }, hair: 0.5, lift: 1.8, weight: 0.55, blur: 0.2 }, 'p', (b) => clamp(b.height / 34, 5, 9), $('.pr'));
  relief($('.ho-cv canvas'), { hair: 0.5, lift: 2.1, outside: true, pad: 0.07, breathe: 0.14 }, mt.sg, (b) => clamp(b.height / 30, 4, 7), $('.ho-cv'));
  relief($('.ft-field canvas'), { draw: { vide: () => {} }, hair: 0.5, breathe: 0 }, 'vide', (b) => clamp(W / 36, 8, 12), $('#fin'));

  /* ---------------- La boucle : on ne redessine que ce qui se voit, et seulement quand il se passe quelque chose ---------------- */
  let raf = 0, awake = 0;
  function wake(ms = 3200) { awake = Math.max(awake, performance.now() + ms); if (!raf && ready) raf = requestAnimationFrame(loop); }
  function loop(now) {
    raf = 0; if (document.hidden) return;
    let more = now < awake;
    if (PG[0]._vis > 0) more = home.render(now) || more;
    for (const e of RL) if (e.pg._vis > 0 && e.r.render(now)) more = true;
    if (more) raf = requestAnimationFrame(loop);
  }
  on(document, 'visibilitychange', () => { if (!document.hidden) wake(); });

  /* ---------------- La souris : debout sur l’onglet actif, elle suit votre doigt des yeux ---------------- */
  const mouse = (() => {
    const cv = $('.mouse'), M = SOURIS.create(cv), K = 1.6, TAB_S = 0.62;
    const m = { x: -300, y: -300, s: TAB_S, turn: SOURIS.UP, z: 0, press: 0, look: [0, -0.5], lid: 0, a: 1 };
    let mode = 'off', mv = null, raf = 0, blinkAt = 0, blinkT = 0, look = [0, -0.5], spot = null, jump = 0;
    // la place se calcule sans les transformations : elle reste juste pendant que la barre glisse
    const stand = (i) => {
      const a = tabA[i], textTop = tabsEl.offsetTop + a.offsetTop + a.offsetHeight - 11 - 12.5;
      return { x: tabsEl.offsetLeft + a.offsetLeft + a.offsetWidth / 2, y: textTop - 4 - SOURIS.LEN * K * TAB_S, s: TAB_S, turn: SOURIS.UP };
    };
    const finSpot = () => { const r = $('.ft-field').getBoundingClientRect(); return { x: r.left + r.width * 0.58, y: r.top + Math.min(r.height * 0.3, 90), s: 1, turn: 0.18 }; };
    function go(to, dur = 480, hop = 10) { mv = { t0: performance.now(), dur: RM() ? 1 : dur, from: { x: m.x, y: m.y, s: m.s, turn: m.turn }, to, hop: RM() ? 0 : hop }; kick(); }
    function kick() { if (!raf && mode !== 'film' && mode !== 'off') raf = requestAnimationFrame(step); }
    function step(now) {
      raf = 0; let more = false;
      if (mv) {
        const u = clamp((now - mv.t0) / mv.dur, 0, 1), e = EZ.io(u), dx = mv.to.x - mv.from.x, dy = mv.to.y - mv.from.y;
        m.x = lerp(mv.from.x, mv.to.x, e); m.y = lerp(mv.from.y, mv.to.y, e); m.s = lerp(mv.from.s, mv.to.s, e);
        m.turn = lerp(mv.from.turn, mv.to.turn, e) + Math.sin(Math.PI * u) * 0.22 * clamp(dx / 120, -1, 1); // elle se penche dans le saut
        m.z = Math.sin(Math.PI * u) * mv.hop; m.press = u > 0.92 ? (1 - u) * 6 : 0;
        const l = Math.hypot(dx, dy) || 1; m.look = [dx / l, dy / l];
        if (u >= 1) { mv = null; m.z = 0; m.press = 0; } else more = true;
      } else {
        if (mode === 'fin') { const s = finSpot(); m.x = s.x; m.y = s.y; }
        m.look[0] += (look[0] - m.look[0]) * 0.2; m.look[1] += (look[1] - m.look[1]) * 0.2;
        if (Math.abs(look[0] - m.look[0]) + Math.abs(look[1] - m.look[1]) > 0.01) more = true;
      }
      if (jump) { const u = (now - jump) / 520; if (u >= 1) { jump = 0; m.z = 0; m.press = 0; } else { m.z = Math.sin(Math.PI * Math.min(1, u * 1.25)) * 16; m.press = u > 0.8 ? (1 - u) * 4 : 0; more = true; } }
      if (now >= blinkAt) { if (!blinkT) blinkT = now; const d = (now - blinkT) / 170; m.lid = d < 1 ? Math.sin(Math.PI * d) : 0; if (d >= 1) { blinkT = 0; blinkAt = now + 2400 + Math.random() * 3200; } else more = true; }
      M.draw(m);
      if (more) raf = requestAnimationFrame(step);
      else setTimeout(kick, Math.max(30, blinkAt - performance.now()));
    }
    return {
      M, m, K,
      size() { M.size(K); },
      get mode() { return mode; },
      film(st) { mode = 'film'; Object.assign(m, st); M.draw(m); },
      standAt: stand,
      tab(i, instant) { mode = 'tab'; m.a = 1; const s = stand(i); if (instant || Math.hypot(s.x - m.x, s.y - m.y) < 3) { Object.assign(m, s, { z: 0, press: 0 }); mv = null; M.draw(m); kick(); } else go(s, 460, 9); },
      fin() { mode = 'fin'; go(finSpot(), 560, 18); },
      lookAt(x, y) { const dx = x - (m.x + 6 * m.s * K), dy = y - (m.y + 12 * m.s * K), l = Math.hypot(dx, dy) || 1; look = [dx / Math.max(l, 60), dy / Math.max(l, 60)]; kick(); },
      poke(x, y) { if (mode === 'film' || jump) return false; const dx = x - (m.x + 7 * m.s * K), dy = y - (m.y + 14 * m.s * K); if (Math.hypot(dx, dy) > 30 * m.s * K) return false; jump = performance.now(); buzz(12); kick(); return true; },
      park() { mode = 'tab'; },
      relayout() { if (mode === 'tab') this.tab(TAB_OF[PG[cur].id] ?? 0, true); else if (mode === 'fin') { Object.assign(m, finSpot()); M.draw(m); } },
    };
  })();
  on(document, 'pointerdown', (e) => { mouse.lookAt(e.clientX, e.clientY); mouse.poke(e.clientX, e.clientY); wake(); }, { passive: true });
  on(document, 'pointermove', (e) => { if (e.pointerType !== 'mouse' || e.buttons) mouse.lookAt(e.clientX, e.clientY); }, { passive: true });

  /* ---------------- Pages : laquelle est à l’écran ---------------- */
  function onScroll() {
    if (!H) return; const y = pages.scrollTop; let idx = 0;
    PG.forEach((p, i) => {
      const t = p.offsetTop - y, vis = Math.max(0, Math.min(H, t + p.offsetHeight) - Math.max(0, t)) / H; p._vis = vis;
      if (p.offsetTop <= y + H * 0.5) idx = i;
      if (vis > 0.28) p.classList.add('on'); else if (vis === 0) p.classList.remove('on');
    });
    // la barre du haut prend la couleur de la page qui passe dessous
    const under = PG.find((p) => p.offsetTop <= y + topEl.offsetHeight / 2 && p.offsetTop + p.offsetHeight > y + topEl.offsetHeight / 2);
    if (under && under.classList.contains('dk')) app.dataset.dark = ''; else delete app.dataset.dark;
    if (idx !== cur) setPage(idx);
    else if (mouse.mode === 'fin') mouse.relayout();
    wake();
  }
  function setPage(i) {
    const was = cur; cur = i; const id = PG[i].id, t = TAB_OF[id] ?? 0, lit = id === 'accueil' ? -1 : t; // sur l’accueil, aucun onglet allumé (la souris attend quand même sur Studio)
    tabA.forEach((a, k) => { if (k === lit) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    const re = $('.re'), dv = $('.hd-dv'), home = id === 'accueil'; // « Revoir l’intro » seulement sur l’accueil ; un seul bouton de devis à la fois (vote de l’affinage)
    if (re) { re.classList.toggle('off', !home); re.inert = !home; }
    if (dv) { dv.classList.toggle('off', home); dv.inert = home; dv.toggleAttribute('aria-hidden', home); }
    if (mouse.mode === 'off' || mouse.mode === 'film') return;
    if (id === 'fin' && !RM()) mouse.fin();
    else if (was < 0 || TAB_OF[PG[was].id] !== t || mouse.mode === 'fin') { mouse.tab(t); if (was >= 0) buzz(6); }
  }
  let sRaf = 0; on(pages, 'scroll', () => { if (!sRaf) sRaf = requestAnimationFrame(() => { sRaf = 0; onScroll(); }); }, { passive: true });

  /* aller à une page ; de loin, vers l’accueil, on ne rembobine pas tout : on fond et on se pose */
  function goTo(id) {
    const el = document.getElementById(id); if (!el) return;
    if (id === 'accueil' && pages.scrollTop > H * 2.5 && !RM()) {
      const a = pages.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 170, easing: 'ease-in', fill: 'forwards' });
      a.onfinish = () => { pages.scrollTop = 0; onScroll(); home.rise(performance.now()); pages.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' }); a.cancel(); wake(); };
      return;
    }
    pages.scrollTo({ top: el.offsetTop, behavior: RM() ? 'auto' : 'smooth' });
  }
  on(app, 'click', (e) => {
    const g = e.target.closest('[data-go]');
    if (g) { e.preventDefault(); const p = g.dataset.pick; if (p) form.elements.besoin.value = p; if (g.closest('.tabs')) buzz(6); goTo(g.dataset.go); return; }
    if (e.target.closest('[data-up]')) { goTo('accueil'); return; }
    if (e.target.closest('[data-replay]')) { if (RM() || !api.onReplay) goTo('accueil'); else api.onReplay(); return; } // mouvement réduit : simplement l’accueil
    const sh = e.target.closest('[data-sheet]'); if (sh) { sheet.open(sh.dataset.sheet); return; }
    if (e.target.closest('[data-close]')) sheet.close();
  });

  /* ---------------- Services : on fait glisser les cartes, le dessin se transforme ---------------- */
  const track = $('.sv-track'), dots = $$('.sv-dots button'); let svI = 0;
  on(track, 'scroll', () => {
    const i = clamp(Math.round(track.scrollLeft / (track.clientWidth || 1)), 0, SERV.length - 1); if (i === svI) return; svI = i;
    dots.forEach((d, k) => { if (k === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
    Rserv.r.morph(SERV[i].sg, Rserv.r.W * (i > svI ? 0.9 : 0.1), Rserv.r.H * 0.6); buzz(5); wake();
  }, { passive: true });
  dots.forEach((d) => on(d, 'click', () => track.scrollTo({ left: +d.dataset.i * track.clientWidth, behavior: RM() ? 'auto' : 'smooth' })));

  /* ---------------- L’estimation : les mêmes prix que le site ordinateur ---------------- */
  const es = (() => {
    const root = $('#estimation'), S = { pages: 1, on: [], mois: false };
    const tot = $('.tp-tot', root), month = $('.tp-m', root), seg = $('.tp-seg', root), bar = $('.tp-bar', root), note = $('[data-note]', root), say = $('[data-say]', root), offB = $('[data-off]', root);
    const nEl = $('.ph-n b', root), de = $('.ph-de', root), minus = $('[data-pg="-1"]', root), plus = $('[data-pg="1"]', root);
    const PAGES = ['', 'une page', 'deux pages', 'trois pages', 'quatre pages', 'cinq pages', 'six pages'];
    let shown = BASE, craf = 0;
    const price = (k) => OPT[k].p * (OPT[k].each ? S.pages : 1);
    const total = () => BASE + (S.pages - 1) * OPT.page.p + S.on.reduce((a, k) => a + price(k), 0);
    const eur = (n) => n.toLocaleString('fr-FR').replace(/\s/g, NB) + NB + '€';
    const join = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' et ' + a[a.length - 1]);
    const ORDER = ['galerie', 'carte', 'reseaux', 'rdv', 'form', 'pay', 'shop', 'textes', 'logo', 'langue', 'seo'];
    const sentence = () => {
      const by = (g) => ORDER.filter((k) => S.on.includes(k) && OPT[k].g === g).map((k) => OPT[k].f), a = by('avec'), b = by('peut'), c = by('faut');
      return `Je veux un site ${S.pages === 1 ? 'd’une page' : `de ${PAGES[S.pages]}`}${a.length ? `, avec ${join(a)}` : ''}${b.length ? `, où l’on peut ${join(b)}` : ''}.${c.length ? ` Il me faut aussi ${join(c)}.` : ''}${S.mois ? ' Ensuite, vous l’entretenez chaque mois.' : ''}`;
    };
    const label = () => `à partir de ${eur(total())}${S.on.includes('shop') ? ', plus la boutique sur devis' : ''}${S.mois ? `, puis ${MOIS}${NB}€ par mois` : ''}`;
    function count(t) {
      cancelAnimationFrame(craf); const a = shown, t0 = performance.now(), D = RM() ? 0 : 560;
      const put = (u) => { const e = 1 - (1 - u) ** 4; shown = u >= 1 ? t : Math.round(lerp(a, t, e) / 10) * 10; tot.textContent = eur(shown); tot.style.fontStretch = (RM() || a === t ? 130 : 130 - 55 * Math.sin(Math.PI * Math.min(1, u * 1.15))).toFixed(1) + '%'; };
      if (!D) return put(1); const st = (n) => { const u = clamp((n - t0) / D, 0, 1); put(u); if (u < 1) craf = requestAnimationFrame(st); }; craf = requestAnimationFrame(st);
    }
    function tape() {
      const t = total(), max = t <= 900 ? 1000 : Math.ceil((t + 150) / 200) * 200, w = bar.clientWidth; if (!w) return; const sc = w / max;
      bar.style.setProperty('--u', (100 * sc).toFixed(2) + 'px');
      const want = [['site', 'Le site', BASE]]; if (S.pages > 1) want.push(['page', `+${S.pages - 1} p.`, (S.pages - 1) * OPT.page.p]); S.on.forEach((k) => { if (price(k)) want.push([k, OPT[k].s, price(k)]); });
      const have = new Map([...seg.children].filter((e) => !e.dataset.out).map((e) => [e.dataset.k, e]));
      want.forEach(([k, n, p]) => {
        let e = have.get(k); if (!e) { e = document.createElement('div'); e.dataset.k = k; e.innerHTML = '<span></span>'; e.style.width = '0px'; seg.append(e); void e.offsetWidth; } have.delete(k);
        const px = p * sc; e.style.width = px.toFixed(1) + 'px'; e.firstElementChild.textContent = `${n} ${p}`; e.classList.toggle('slim', px < (n.length + String(p).length + 1) * 6.2 + 10);
      });
      have.forEach((e) => { e.dataset.out = '1'; e.style.width = '0px'; setTimeout(() => e.remove(), RM() ? 0 : 560); });
      count(t);
    }
    function sync(speak) {
      $$('.ph-o', root).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === 'mois' ? S.mois : S.on.includes(b.dataset.k))));
      nEl.textContent = PAGES[S.pages]; de.textContent = S.pages === 1 ? 'd’' : 'de' + NB; minus.disabled = S.pages <= 1; plus.disabled = S.pages >= 6;
      const parts = [S.on.includes('shop') && 'boutique sur devis', S.mois && `puis ${MOIS}${NB}€ par mois`].filter(Boolean); month.textContent = parts.length ? '+ ' + parts.join(', ') : '';
      const ext = S.on.filter((k) => OPT[k].ext), N = [];
      if (ext.length) N.push(`${join(ext.map((k) => ({ rdv: 'la prise de rendez-vous', pay: 'le paiement', shop: 'la boutique' }[k]))).replace(/^l/, 'L')} ${ext.length > 1 ? 'passent' : 'passe'} souvent par un service extérieur. Son abonnement ou ses commissions se règlent à part, directement chez lui.`);
      else N.push('C’est une estimation, pas une facture : le devis fixe le prix exact selon votre projet.');
      N.push('Le nom de domaine et l’hébergement ne sont pas dans ce total.'); note.textContent = N.join(' ');
      offB.hidden = !(S.on.length || S.pages > 1 || S.mois);
      tape(); if (speak) say.textContent = `Estimation : ${label()}.`;
    }
    on(root, 'click', (e) => {
      const o = e.target.closest('.ph-o'), p = e.target.closest('[data-pg]');
      if (o) { const k = o.dataset.k; if (k === 'mois') S.mois = !S.mois; else S.on = S.on.includes(k) ? S.on.filter((x) => x !== k) : [...S.on, k]; o.classList.add('flash'); setTimeout(() => o.classList.remove('flash'), 320); buzz(8); sync(true); }
      else if (p) { S.pages = clamp(S.pages + +p.dataset.pg, 1, 6); buzz(6); sync(true); }
      else if (e.target.closest('[data-off]')) { Object.assign(S, { pages: 1, on: [], mois: false }); sync(true); }
      else if (e.target.closest('[data-send]')) { e.preventDefault(); attach(sentence(), label()); goTo('contact'); }
    });
    return { sync, fit: tape };
  })();

  /* ---------------- Le formulaire : vérifié pour de vrai, l’envoi n’est pas branché ---------------- */
  const form = $('.fm-w'), stEl = $('#m-st'), strip = $('.fm-est');
  // la même démonstration que sur ordinateur : deux exemples tapés à la main, puis l’aide reste (s’arrête au premier geste)
  PHRASE.demo(form, [['nom', [['Camille'], ['Sacha']]], ['metier', [['fleuir', 2, 'riste'], ['ostéopathe']]]], { on, rm: RM });
  function attach(text, total) { strip.hidden = false; $('[data-est]', strip).textContent = `« ${text} » Estimation ${total}.`; form.elements.estimation.value = `${text} Estimation ${total}.`; }
  on(strip, 'click', (e) => { if (e.target.closest('[data-unest]')) { strip.hidden = true; form.elements.estimation.value = ''; } });
  on(form, 'submit', (e) => {
    e.preventDefault();
    const f = form.elements, errs = [], first = [];
    const check = (el, ok, lab) => { (el.closest('.fl') || el.closest('label')).classList.toggle('bad', !ok); el.setAttribute('aria-invalid', String(!ok)); if (!ok) { errs.push(lab); first.push(el); } };
    check(f.nom, !!f.nom.value.trim(), 'votre nom');
    check(f.email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value.trim()), 'une adresse e-mail valide');
    check(f.ok, f.ok.checked, 'votre accord');
    stEl.classList.toggle('err', errs.length > 0);
    stEl.textContent = errs.length ? `Il manque ${errs.join(', ').replace(/, ([^,]*)$/, ' et $1')}.` : 'Tout est bon. Ceci est une maquette : l’envoi n’est pas encore branché et rien n’est parti.';
    buzz(errs.length ? [10, 60, 10] : 18);
    if (first[0]) first[0].focus();
  });
  // pendant la saisie, les pages ne s’enclenchent plus : le clavier ne doit pas faire sauter l’écran
  on(form, 'focusin', () => pages.classList.add('typing'));
  on(form, 'focusout', () => setTimeout(() => { if (!form.contains(document.activeElement)) pages.classList.remove('typing'); }, 60));

  /* ---------------- La feuille du bas ---------------- */
  const sheet = (() => {
    const el = $('.sheet'), panel = $('.panel', el), body = $('.sh-body', el), title = $('#sh-t', el); let last = null;
    const C = {
      compris: ['Ce qui est compris à chaque fois', () => `<div class="acc">${INC.map(([t, l], i) => `<details${i ? '' : ' open'}><summary>${t}</summary><ul>${l.map((x) => `<li>${x}</li>`).join('')}</ul></details>`).join('')}</div>
        <div class="notes"><div><h3>À préparer de votre côté</h3><p>Vos textes, vos photos et vos éléments de marque. S’il en manque, on peut s’en charger en option.</p></div><div><h3>Corriger ou ajouter</h3><p>Ajuster ce qui était prévu, c’est compris, en deux séries. Une nouvelle page ou une nouvelle fonction, c’est un autre devis.</p></div><div><h3>Payé à part</h3><p>Le nom de domaine, l’hébergement et les licences extérieures, directement chez ceux qui les vendent.</p></div></div>`],
      prix: ['Tous les prix', () => `<div class="prices">${GROUPS.map(([t, ks]) => `<h3>${t}</h3><ul>${ks.map((k) => `<li><span>${OPT[k].n}</span><b>${OPT[k].d}</b></li>`).join('')}</ul>`).join('')}</div>`],
    };
    const outside = [pages, topEl, tabsEl];
    function open(k) {
      last = document.activeElement; title.textContent = C[k][0]; body.innerHTML = C[k][1](); body.scrollTop = 0;
      el.hidden = false; outside.forEach((x) => { x.inert = true; }); panel.style.transform = '';
      requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('open'))); $('.sh-hd button', el).focus({ preventScroll: true }); buzz(6);
    }
    function close() {
      if (el.hidden) return; el.classList.remove('open'); panel.style.transform = ''; outside.forEach((x) => { x.inert = false; });
      setTimeout(() => { el.hidden = true; }, RM() ? 0 : 450); if (last) last.focus({ preventScroll: true });
    }
    // on la referme en la tirant vers le bas
    let drag = null;
    $$('.grab, .sh-hd', el).forEach((h) => on(h, 'pointerdown', (e) => { if (e.target.closest('button')) return; drag = { y: e.clientY, dy: 0 }; panel.style.transition = 'none'; h.setPointerCapture(e.pointerId); }));
    on(el, 'pointermove', (e) => { if (!drag) return; drag.dy = Math.max(0, e.clientY - drag.y); panel.style.transform = `translateY(${drag.dy}px)`; });
    const end = () => { if (!drag) return; panel.style.transition = ''; const d = drag.dy; drag = null; if (d > 90) close(); else panel.style.transform = ''; };
    on(el, 'pointerup', end); on(el, 'pointercancel', end);
    on(document, 'keydown', (e) => { if (e.key === 'Escape') close(); });
    return { open, close };
  })();

  /* ---------------- Le bas de page : partager, installer ---------------- */
  const shareB = $('[data-share]'), instB = $('[data-install]'); let deferred = null;
  const rootURL = new URL('../', location.href).href;
  if (navigator.share) { shareB.hidden = false; on(shareB, 'click', () => navigator.share({ title: 'UCLICKED', text: 'Bon, vous avez cliqué.', url: rootURL }).catch(() => null)); }
  on(window, 'beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; instB.hidden = false; });
  on(instB, 'click', async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice.catch(() => null); deferred = null; instB.hidden = true; });
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) && !standalone) $('[data-ios]').hidden = false;

  /* ---------------- Mise en page : à l’ouverture, et quand l’écran change ---------------- */
  function fitText() {
    // un titre trop large se serre (largeur de police), il ne passe jamais à la ligne
    for (const s of $$('.h2 .ln > span, .sv-card h3 span')) {
      s.style.fontStretch = ''; s.style.display = 'inline-block';
      for (let k = 0; k < 2; k++) { const box = s.parentElement.clientWidth, w = s.getBoundingClientRect().width; if (w <= box || !box) break; const cs = parseFloat(getComputedStyle(s).fontStretch) || 112; s.style.fontStretch = Math.max(52, (cs * box) / w - 1).toFixed(1) + '%'; }
    }
  }
  function layout() {
    W = pages.clientWidth; H = pages.clientHeight; if (!W || !H) return;
    fitText();
    T = buildTitle(); home.size();
    for (const e of RL) { const b = e.cv.getBoundingClientRect(); if (b.width < 2 || b.height < 2) continue; e.r.size(b.width, b.height, e.pitch(b)); if (!e.r.key) e.r.show(e.key); }
    $('.pr-from').style.top = Math.max(0, tallTop - 34) + 'px'; // « à partir de » juste au-dessus du chiffre
    mouse.size(); es.fit(); onScroll(); mouse.relayout(); wake();
  }
  let rRaf = 0, lw = 0, lh = 0;
  const ro = new ResizeObserver(() => { if (pages.clientWidth === lw && pages.clientHeight === lh) return; lw = pages.clientWidth; lh = pages.clientHeight; cancelAnimationFrame(rRaf); rRaf = requestAnimationFrame(() => { if (ready) { layout(); if (api.onResize) api.onResize(); } }); });

  // on n’attend que les polices dessinées sur les canevas ; le texte HTML s’affiche de toute façon
  const fonts = Promise.all(['900 100px Anybody', '600 16px "Familjen Grotesk"'].map((f) => document.fonts.load(f).catch(() => null)));
  const api = {
    EZ, RM, buzz, paintTitle, mouse, home, wake, layout,
    get W() { return W; }, get H() { return H; }, get T() { return T; }, get tabA() { return tabA; },
    setIntro(s) { if (s) app.dataset.intro = s; else delete app.dataset.intro; },
    cta() { const r = $('.home-low .cta').getBoundingClientRect(); return { x: r.left, y: r.top + pages.scrollTop, w: r.width, h: r.height, el: $('.home-low .cta') }; },
    ready: Promise.race([fonts, new Promise((r) => setTimeout(r, 2400))]).then(() => { ready = true; lw = pages.clientWidth; lh = pages.clientHeight; layout(); ro.observe(pages); }),
    /* l’appli prend la main : la souris va sur son onglet */
    start() { api.setIntro(null); home.hidden = false; home.amt = null; PG[0].classList.add('on'); mouse.park(); onScroll(); mouse.tab(TAB_OF[PG[cur].id] ?? 0, mouse.m.x < -100 || !mouse.m.a); wake(); },
    onResize: null,
    onReplay: null, // posé par intro.js : « Revoir l’intro »
  };
  return api;
})();
