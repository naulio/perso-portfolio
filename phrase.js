/* UCLICKED — v8 : les phrases qui s’ajustent.
   Une seule mécanique, tirée de la police Anybody (largeur variable de 50 à 150 %) : une ligne a une largeur fixe,
   et ses mots se serrent ou s’étalent pour la remplir exactement. Quatre usages :
   - ESTIM : la phrase d’estimation, entière sur un écran. On allume des mots, ils prennent la place des autres, le mètre ruban s’allonge ;
   - CHOIX : le menu du formulaire. Le trait sous le mot se déplie en lignes, une par réponse ;
   - LIGNES_FORM : les champs. Le texte saisi s’étale, puis se serre ; la phrase se tasse pour lui faire de la place ;
   - FIN : le pied de page, une grande phrase ponctuée de signes, et la souris de l’intro qui vous regarde. */
const PHRASE = (() => {
  const { clamp, smooth } = TRAME;
  const lerp = (a, b, u) => a + (b - a) * u;
  const NB = ' ';
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------------- Mesure : largeur d’un texte selon sa largeur de police ---------------- */
  const JUSTE = (() => {
    let probe = null; const memo = new Map(), PTS = [50, 75, 100, 125, 150];
    const table = (text, weight) => {
      const key = weight + '|' + text; if (memo.has(key)) return memo.get(key);
      if (!probe) { probe = document.createElement('span'); probe.setAttribute('aria-hidden', 'true'); probe.style.cssText = 'position:absolute;left:-99999px;top:0;visibility:hidden;white-space:pre;font-family:Anybody,"Arial Black",sans-serif;font-size:200px;line-height:1;letter-spacing:0'; document.body.append(probe); }
      probe.style.fontWeight = weight; probe.textContent = text.replace(/ /g, NB);
      const t = PTS.map((s) => { probe.style.fontStretch = s + '%'; return probe.getBoundingClientRect().width / 200; });
      if (memo.size > 600) memo.clear(); memo.set(key, t); return t;
    };
    /* largeur en em, interlettrage compris */
    const width = (text, weight, s, ls = -0.02) => { const t = table(text, weight), u = clamp((s - 50) / 25, 0, 4), i = Math.min(3, Math.floor(u)); return lerp(t[i], t[i + 1], u - i) + ls * text.length; };
    /* la largeur de police qui fait tenir `text` dans `em` */
    const fit = (text, weight, em, a = 50, b = 150) => { if (width(text, weight, a) >= em) return a; if (width(text, weight, b) <= em) return b; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (width(text, weight, m) < em) a = m; else b = m; } return a; };
    return { width, fit, reset() { memo.clear(); } };
  })();

  /* ---------------- Tarifs validés (brief 2, §17). Les fourchettes comptent pour leur minimum. ---------------- */
  const BASE = 400, MOIS = 39;
  const OPT = {
    page: { n: 'Page supplémentaire', p: 100, d: 'À partir de 100 €' },
    galerie: { n: 'Galerie photos ou réalisations', p: 80, d: 'À partir de 80 €', s: 'Galerie', f: 'une galerie photos', g: 'avec' },
    carte: { n: 'Carte interactive et localisation', p: 50, d: 'À partir de 50 €', s: 'Carte', f: 'une carte pour venir', g: 'avec' },
    reseaux: { n: 'Intégration des réseaux sociaux', p: 30, d: '30 à 60 €', s: 'Réseaux', f: 'mes réseaux sociaux affichés en direct', g: 'avec' },
    rdv: { n: 'Prise de rendez-vous en ligne', p: 150, d: 'À partir de 150 €', s: 'Rendez-vous', f: 'prendre rendez-vous', g: 'peut', ext: 1 },
    form: { n: 'Formulaire avancé et personnalisé', p: 60, d: '60 à 120 €', s: 'Formulaire', f: 'remplir un formulaire détaillé', g: 'peut' },
    pay: { n: 'Paiement en ligne', p: 150, d: 'À partir de 150 €', s: 'Paiement', f: 'payer en ligne', g: 'peut', ext: 1 },
    shop: { n: 'Boutique en ligne', p: 0, d: 'Sur devis', s: 'Boutique', f: 'commander dans une boutique', g: 'peut', ext: 1 },
    textes: { n: 'Rédaction de contenus', p: 50, d: '50 à 100 € par page', s: 'Textes', f: 'les textes', g: 'faut', each: 1 },
    logo: { n: 'Création d’un logo simple', p: 150, d: 'À partir de 150 €', s: 'Logo', f: 'un logo', g: 'faut' },
    langue: { n: 'Site multilingue', p: 200, d: 'À partir de 200 €', s: 'Langue', f: 'une autre langue', g: 'faut' },
    seo: { n: 'Référencement local approfondi', p: 150, d: 'À partir de 150 €', s: 'Google', f: 'un travail de fond sur Google', g: 'faut' },
  };
  const ORDER = ['galerie', 'carte', 'reseaux', 'rdv', 'form', 'pay', 'shop', 'textes', 'logo', 'langue', 'seo'];
  const GROUPS = [['Ce qu’on y voit', ['page', 'galerie', 'carte', 'reseaux']], ['Ce qu’on y fait', ['rdv', 'form', 'pay', 'shop']], ['Ce qu’on crée pour vous', ['textes', 'logo', 'langue', 'seo']]];
  // '@clé' = un mot à allumer, '#' = le nombre de pages
  const LINES = [
    ['Un site d’', '#', ', avec', '@galerie', ',', '@carte', ','],
    ['@reseaux:mes réseaux en direct', ', où l’on peut', '@rdv', ','],
    ['@form', ',', '@pay', 'ou'],
    ['@shop', '. Il me faut aussi', '@textes', ',', '@logo', ','],
    ['@langue', 'et', '@seo:plus de Google', '. Ensuite,', '@mois:vous l’entretenez', '.'],
  ];
  const PAGES = ['', 'une page', 'deux pages', 'trois pages', 'quatre pages', 'cinq pages', 'six pages'];
  const eur = (n) => n.toLocaleString('fr-FR').replace(/\s/g, NB) + NB + '€';
  const join = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' et ' + a[a.length - 1]);

  const estimHTML = () => `
    <div class="ph" role="group" aria-label="Composez votre site : chaque mot souligné est une option">${LINES.map((l) => `<p class="ph-l">${l.map((w) => {
      if (w === '#') return '<span class="ph-n"><button type="button" data-pg="-1" aria-label="Une page de moins">−</button><b class="ph-w" data-t="une page">une page</b><button type="button" data-pg="1" aria-label="Une page de plus, 100 €">+</button><small aria-hidden="true">100 € la page en plus</small></span>';
      if (w[0] !== '@') return `<span class="ph-s${/^[,.]/.test(w) ? ' ph-p' : ''}">${esc(w)}</span>`;
      const [k, t] = w.slice(1).split(':'), o = k === 'mois' ? { f: t, d: '39 € par mois' } : OPT[k];
      return `<button class="ph-o" type="button" data-k="${k}" aria-pressed="false" aria-label="${esc((t || o.f) + ', ' + o.d)}"><span class="ph-w" data-t="${esc(t || o.f)}">${esc(t || o.f)}</span><small aria-hidden="true">${esc(o.d.replace('À partir de ', 'dès '))}</small></button>`;
    }).join('')}</p>`).join('')}</div>
    <div class="tp">
      <div class="tp-top" aria-hidden="true"><p class="tp-r"><span class="tp-from">à partir de</span><b class="tp-tot"></b></p><span class="tp-m"></span></div>
      <div class="tp-bar" aria-hidden="true"><div class="tp-seg"></div><i class="tp-rule"></i><b class="tp-end"></b></div>
      <p class="sr-only" role="status" aria-live="polite" data-say></p>
    </div>
    <div class="op-end">
      <p class="op-note" data-note></p>
      <div class="op-act"><button class="op-off" type="button" data-off hidden>Tout éteindre</button><details class="op-all"><summary>Tous les prix</summary><div class="op-cols">${GROUPS.map(([t, ks]) => `<div><h3>${t}</h3><ul>${ks.map((k) => `<li><span>${OPT[k].n}</span><b>${OPT[k].d}</b></li>`).join('')}</ul></div>`).join('')}</div></details><a class="s-btn s-btn--inv" href="#contact" data-go="contact" data-send><span>Envoyer cette phrase</span><i aria-hidden="true">→</i></a></div>
    </div>`;

  function estim(root, { on, rm, send }) {
    const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];
    const ph = $('.ph'), lines = $$('.ph-l'), nEl = $('.ph-n .ph-w'), tot = $('.tp-tot'), month = $('.tp-m'), seg = $('.tp-seg'), bar = $('.tp-bar'), note = $('[data-note]'), say = $('[data-say]'), offB = $('[data-off]'), minus = $('[data-pg="-1"]'), plus = $('[data-pg="1"]');
    const S = { pages: 1, on: [], mois: false, hov: null };
    let shown = BASE, raf = 0, scale = 1, W = 0;

    const price = (k) => OPT[k].p * (OPT[k].each ? S.pages : 1);
    const total = () => BASE + (S.pages - 1) * OPT.page.p + S.on.reduce((a, k) => a + price(k), 0);
    /* chaque ligne est remplie exactement : les mots allumés s’étalent, les autres se serrent */
    function setLines() {
      const fs = parseFloat(getComputedStyle(ph).fontSize); if (!fs || !ph.clientWidth) return; W = ph.clientWidth;
      for (const l of lines) {
        let free = W / fs - 0.02; const words = [];
        for (const el of l.children) {
          const cs = getComputedStyle(el); free -= (parseFloat(cs.marginLeft) + parseFloat(cs.marginRight)) / fs;
          if (el.classList.contains('ph-s')) { free -= el.getBoundingClientRect().width / (ph.getBoundingClientRect().width / W || 1) / fs; continue; }
          const w = el.querySelector('.ph-w'), k = el.dataset.k;
          if (!k) { el.querySelectorAll('button').forEach((b) => { const c = getComputedStyle(b); free -= (b.offsetWidth + parseFloat(c.marginLeft) + parseFloat(c.marginRight)) / fs; }); words.push({ w, t: w.dataset.t, lit: true, hov: S.hov === 'pages' }); } else words.push({ w, t: w.dataset.t, lit: k === 'mois' ? S.mois : S.on.includes(k), hov: S.hov === k });
        }
        // poids : 900 allumé, 500 éteint. On cherche u (part d’étalement) pour que la ligne tombe juste.
        const mark = words.some((q) => q.lit || q.hov); let low = 58, lit0 = 62;
        const at = (x, u) => (x.lit ? lerp(lit0, 150, u) : x.hov ? lerp(low, 150, u) : lerp(low, 150, mark ? Math.max(0, (u - 0.55) / 0.45) : u));
        const sum = (u) => words.reduce((a, x) => a + JUSTE.width(x.t, x.lit ? 900 : 500, at(x, u)), 0);
        if (sum(0) > free) low = 50; if (sum(0) > free) lit0 = 50;
        let a = 0, b = 1; if (sum(1) <= free) a = 1; else if (sum(0) < free) for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (sum(m) < free) a = m; else b = m; }
        words.forEach((x) => { x.w.style.fontStretch = at(x, a).toFixed(1) + '%'; x.w.style.fontWeight = x.lit ? 900 : 500; });
      }
    }
    function setTape() {
      const t = total(), max = t <= 900 ? 1000 : Math.ceil((t + 150) / 200) * 200, w = bar.clientWidth; if (!w) return; scale = w / max;
      bar.style.setProperty('--u', (100 * scale).toFixed(2) + 'px'); month.classList.toggle('lft', t * scale > w * 0.62);
      const want = [['site', 'Le site', BASE]]; if (S.pages > 1) want.push(['page', S.pages === 2 ? '+ 1 page' : `+ ${S.pages - 1} pages`, (S.pages - 1) * OPT.page.p]); S.on.forEach((k) => { if (price(k)) want.push([k, OPT[k].s, price(k)]); });
      const have = new Map([...seg.children].filter((e) => !e.dataset.out).map((e) => [e.dataset.k, e]));
      want.forEach(([k, n, p]) => {
        let e = have.get(k); if (!e) { e = document.createElement('div'); e.dataset.k = k; e.innerHTML = '<span></span>'; e.style.width = '0px'; seg.append(e); void e.offsetWidth; } have.delete(k);
        const px = p * scale; e.style.width = px.toFixed(1) + 'px'; const sp = e.firstElementChild; sp.innerHTML = `<em>${esc(n)}</em><b>${p}</b>`; e.classList.toggle('slim', px < (n.length + String(p).length) * parseFloat(getComputedStyle(sp).fontSize) * 0.53 + 26); e.classList.toggle('tiny', px < 42);
      });
      have.forEach((e) => { e.dataset.out = '1'; e.style.width = '0px'; setTimeout(() => e.remove(), rm() ? 0 : 560); });
      count(t);
    }
    /* le total compte jusqu’à sa valeur ; il est accroché au bout du mètre */
    function count(t) {
      cancelAnimationFrame(raf); const a = shown, t0 = performance.now(), D = rm() ? 0 : 560, from = parseFloat(bar.style.getPropertyValue('--end')) || t * scale, to = t * scale;
      const put = (u) => { const e = 1 - (1 - u) ** 4; shown = Math.round(lerp(a, t, e) / 10) * 10; if (u >= 1) shown = t; tot.textContent = eur(shown); tot.style.fontStretch = (rm() ? 138 : 138 - 60 * Math.sin(Math.PI * Math.min(1, u * 1.15)) * (a === t ? 0 : 1)).toFixed(1) + '%'; root.style.setProperty('--end', lerp(from, to, e).toFixed(1) + 'px'); bar.style.setProperty('--end', lerp(from, to, e).toFixed(1) + 'px'); };
      if (!D) return put(1); const step = (n) => { const u = clamp((n - t0) / D, 0, 1); put(u); if (u < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step);
    }
    const sentence = () => {
      const by = (g) => ORDER.filter((k) => S.on.includes(k) && OPT[k].g === g).map((k) => OPT[k].f), a = by('avec'), b = by('peut'), c = by('faut');
      return `Je veux un site ${S.pages === 1 ? 'd’une page' : `de ${PAGES[S.pages]}`}${a.length ? `, avec ${join(a)}` : ''}${b.length ? `, où l’on peut ${join(b)}` : ''}.${c.length ? ` Il me faut aussi ${join(c)}.` : ''}${S.mois ? ' Ensuite, vous l’entretenez chaque mois.' : ''}`;
    };
    const label = () => `à partir de ${eur(total())}${S.on.includes('shop') ? ', plus la boutique sur devis' : ''}${S.mois ? `, puis ${MOIS}${NB}€ par mois` : ''}`;
    function sync(speak) {
      $$('.ph-o').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === 'mois' ? S.mois : S.on.includes(b.dataset.k))));
      nEl.dataset.t = nEl.textContent = PAGES[S.pages]; minus.disabled = S.pages <= 1; plus.disabled = S.pages >= 6;
      lines[0].firstElementChild.textContent = S.pages === 1 ? 'Un site d’' : 'Un site de'; lines[0].firstElementChild.classList.toggle('tight', S.pages === 1);
      const parts = [S.on.includes('shop') && 'boutique sur devis', S.mois && `puis ${MOIS} € par mois`].filter(Boolean); month.textContent = parts.length ? '+ ' + parts.join(', ') : '';
      const ext = S.on.filter((k) => OPT[k].ext), N = [];
      if (ext.length) N.push(`${join(ext.map((k) => ({ rdv: 'la prise de rendez-vous', pay: 'le paiement', shop: 'la boutique' }[k]))).replace(/^l/, 'L')} ${ext.length > 1 ? 'passent' : 'passe'} souvent par un service extérieur. Son abonnement ou ses commissions se règlent à part, directement chez lui.`);
      else N.push('C’est une estimation, pas une facture : le devis fixe le prix exact selon votre projet.');
      N.push('Le nom de domaine et l’hébergement ne sont pas dans ce total.'); note.textContent = N.join(' ');
      offB.hidden = !(S.on.length || S.pages > 1 || S.mois);
      setLines(); setTape(); if (speak) say.textContent = `Estimation : ${label()}.`;
    }
    on(root, 'click', (e) => {
      const o = e.target.closest('.ph-o'), p = e.target.closest('[data-pg]');
      if (o) { const k = o.dataset.k; if (k === 'mois') S.mois = !S.mois; else S.on = S.on.includes(k) ? S.on.filter((x) => x !== k) : [...S.on, k]; sync(true); } else if (p) { S.pages = clamp(S.pages + +p.dataset.pg, 1, 6); sync(true); } else if (e.target.closest('[data-off]')) { Object.assign(S, { pages: 1, on: [], mois: false }); sync(true); ph.querySelector('.ph-o').focus({ preventScroll: true }); } else if (e.target.closest('[data-send]')) send({ text: sentence(), total: label() });
    });
    const hov = (k) => { if (S.hov !== k) { S.hov = k; setLines(); } };
    on(ph, 'pointerover', (e) => { if (e.pointerType !== 'mouse') return; const o = e.target.closest('.ph-o'); hov(o ? o.dataset.k : e.target.closest('.ph-n') ? 'pages' : null); });
    on(ph, 'pointerleave', () => hov(null));
    on(ph, 'focusin', (e) => { const o = e.target.closest('.ph-o'); if (o && o.matches(':focus-visible')) hov(o.dataset.k); }); on(ph, 'focusout', () => hov(null));
    sync(false);
    const all = root.querySelector('.op-all'); on(all, 'toggle', () => { all.firstElementChild.textContent = all.open ? 'Fermer les prix' : 'Tous les prix'; });
    on(root, 'keydown', (e) => { if (e.key === 'Escape' && all.open) { all.open = false; all.firstElementChild.focus(); } });
    return { fit() { setLines(); if (bar.clientWidth) { const t = total(); bar.style.removeProperty('--end'); setTape(); void t; } }, get state() { return S; }, total, sentence, stop() { cancelAnimationFrame(raf); } };
  }

  /* ---------------- Le menu qui se déplie depuis le trait du mot ---------------- */
  const choixHTML = (name, opts, cur, label) => {
    const c = opts.find((o) => o.v === cur) || opts[0];
    return { trigger: `<button class="ch-b" type="button" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-controls="lb-${name}" aria-label="${esc(label)}" data-ch><span class="ch-v" data-t="${esc(c.t)}">${esc(c.t)}</span><i aria-hidden="true"></i></button><input type="hidden" name="${name}" value="${c.v}">`,
      panel: `<div class="ch-p" aria-hidden="true"><div class="ch-in"><ul role="listbox" id="lb-${name}" aria-label="${esc(label)}">${opts.map((o, i) => `<li role="option" id="lb-${name}-${i}" data-v="${o.v}" data-sg="${o.sg}" aria-selected="${o.v === c.v}" style="--i:${i}"><span data-t="${esc(o.t)}">${esc(o.t)}</span></li>`).join('')}</ul><div class="ch-cv" aria-hidden="true"><canvas></canvas></div></div></div>` };
  };
  function choix(box, { on, rm, onChange, onOpen, off }) {
    const b = box.querySelector('[data-ch]'), v = b.querySelector('.ch-v'), hid = box.querySelector('input[type=hidden]'), p = box.querySelector('.ch-p'), ul = p.querySelector('ul'), li = [...p.querySelectorAll('li')], cvw = p.querySelector('.ch-cv'), cv = cvw.firstElementChild;
    const R = SIGNES.relief(cv, { ink: '#fff', bg: '#111', hair: 0.5, lift: 2.1, outside: false, pad: 0.05, breathe: 0.16 }); off(R.listen(cvw));
    let open = false, act = -1, raf = 0, typed = '', tt = 0;
    const cur = () => li.findIndex((x) => x.dataset.v === hid.value);
    const fitRows = () => { const fs = parseFloat(getComputedStyle(ul).fontSize), em = ul.clientWidth / fs - 0.5; li.forEach((x, i) => { const s = x.firstElementChild; s.style.fontStretch = (i === act ? JUSTE.fit(s.dataset.t, 900, em, 50, 150) : JUSTE.fit(s.dataset.t, 500, em, 50, 76)).toFixed(1) + '%'; }); };
    const setAct = (i, scroll) => { if (i === act) return; act = i; li.forEach((x, k) => x.classList.toggle('act', k === i)); if (i >= 0) { b.setAttribute('aria-activedescendant', li[i].id); if (cvw.clientWidth) { if (!R.key || rm()) R.show(li[i].dataset.sg); else R.morph(li[i].dataset.sg, 0, R.H * ((i + 0.5) / li.length)); } } else b.removeAttribute('aria-activedescendant'); fitRows(); void scroll; };
    const loop = (now) => { raf = 0; if (!open) return; R.render(now); raf = requestAnimationFrame(loop); };
    function toggle(o, focus) {
      if (o === open) return; open = o; box.classList.toggle('open', o); b.setAttribute('aria-expanded', String(o)); p.setAttribute('aria-hidden', String(!o));
      if (o) { const w = cvw.offsetWidth, h = li.length * parseFloat(getComputedStyle(ul).fontSize) * 1.24; cvw.style.height = h + 'px'; R.size(w, h, Math.max(5, Math.round(Math.min(w, h) / 30))); act = -1; setAct(Math.max(0, cur())); if (!raf) raf = requestAnimationFrame(loop); if (onOpen) onOpen(box.firstElementChild.offsetHeight + h); } else { li.forEach((x) => x.classList.remove('act')); act = -1; b.removeAttribute('aria-activedescendant'); if (focus) b.focus({ preventScroll: true }); }
      box.dispatchEvent(new Event('resized', { bubbles: true })); setTimeout(() => box.dispatchEvent(new Event('resized', { bubbles: true })), 620);
    }
    function pick(i) {
      const x = li[i]; if (!x) return; set(x.dataset.v); x.classList.add('got'); setTimeout(() => { x.classList.remove('got'); toggle(false, true); }, rm() ? 0 : 190);
    }
    function set(val) { const i = li.findIndex((x) => x.dataset.v === val); if (i < 0) return; hid.value = val; li.forEach((x, k) => x.setAttribute('aria-selected', String(k === i))); v.textContent = v.dataset.t = li[i].firstElementChild.dataset.t; if (onChange) onChange(val); }
    on(b, 'click', () => toggle(!open));
    li.forEach((x, i) => { on(x, 'pointermove', () => setAct(i)); on(x, 'click', () => pick(i)); });
    on(b, 'keydown', (e) => {
      const n = li.length, k = e.key;
      if (!open) { if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(k)) { e.preventDefault(); toggle(true); } return; }
      if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); toggle(false, true); } else if (k === 'ArrowDown') { e.preventDefault(); setAct((act + 1) % n); } else if (k === 'ArrowUp') { e.preventDefault(); setAct((act - 1 + n) % n); } else if (k === 'Home') { e.preventDefault(); setAct(0); } else if (k === 'End') { e.preventDefault(); setAct(n - 1); } else if (k === 'Enter' || k === ' ') { e.preventDefault(); pick(act); } else if (k === 'Tab') { if (act >= 0) set(li[act].dataset.v); toggle(false); } else if (k.length === 1) { clearTimeout(tt); typed += k.toLowerCase(); tt = setTimeout(() => { typed = ''; }, 600); const i = li.findIndex((x) => x.firstElementChild.dataset.t.toLowerCase().startsWith(typed)); if (i >= 0) setAct(i); }
    });
    on(document, 'pointerdown', (e) => { if (open && !box.contains(e.target)) toggle(false); });
    return { set, get value() { return hid.value; }, get open() { return open; }, el: v, close: () => toggle(false), fit: () => { if (open) fitRows(); }, stop() { cancelAnimationFrame(raf); open = false; } };
  }

  /* ---------------- Les champs : la phrase fait de la place ---------------- */
  function champs(form, { on, rm, pick }) {
    const rows = [...form.querySelectorAll('.fl')].map((el) => {
      const k = el.querySelector('.fk'), f = el.querySelector('input:not([type=hidden])') || null, txt = k.dataset.t;
      k.innerHTML = [...txt].map((c) => `<i>${c === ' ' ? NB : esc(c)}</i>`).join('');
      // le trait d’un champ souligne exactement son texte (ou son aide), le curseur de la démonstration se pose au bout
      const mk = (cls) => { const n = document.createElement('i'); n.className = cls; n.setAttribute('aria-hidden', 'true'); el.append(n); return n; };
      const u = f ? mk('fl-u') : null, c = f ? mk('fl-c') : null;
      return { el, k, f, u, c, txt, l: [...k.children].map((n) => ({ n, s: 100 })), to: 100, hit: -1e9, sq: 0 };
    });
    let raf = 0, last = 0; const fsz = () => parseFloat(getComputedStyle(rows[0].el).fontSize);
    const textOf = (r) => (r.f ? r.f.value || r.f.placeholder : pick().el.dataset.t);
    function target() {
      const fs = fsz(); if (!fs) return;
      rows.forEach((r) => {
        const em = r.el.clientWidth / fs - 0.75, t = textOf(r), full = !r.f || !!r.f.value, lab = (s) => JUSTE.width(r.txt, 700, s) + 0.3;
        const REST = 104, MIN = 54; // le texte passe d’abord de 150 à 72 %, puis la phrase se tasse
        let s = REST; const need = JUSTE.width(t, 700, 72) + (r.f ? 0 : 0.8); if (full && lab(REST) + need > em) { let a = MIN, b = REST; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (lab(m) + need < em) a = m; else b = m; } s = a; }
        r.to = s; const room = em - lab(s) - (r.f ? 0.15 : 0.8), w = JUSTE.fit(t, 700, room, 50, r.f && !r.f.value ? 96 : 140), node = r.f || pick().el; node.style.fontStretch = w.toFixed(1) + '%';
        if (r.u) { const tx = t ? JUSTE.width(t, 700, w) * fs : 0, x0 = r.f.offsetLeft; r.u.style.left = r.c.style.left = x0 + 'px'; r.u.style.width = Math.min(r.f.clientWidth, Math.max(tx + 0.06 * fs, 1.2 * fs)).toFixed(1) + 'px'; r.c.style.transform = `translateX(${(tx + 0.03 * fs).toFixed(1)}px)`; }
      });
      kick();
    }
    const step = (now) => {
      raf = 0; const dt = last ? Math.min(40, now - last) : 16; last = now; let mv = false; const k = 1 - Math.exp(-dt / 80);
      rows.forEach((r) => {
        const age = (now - r.hit) / 1000, n = r.l.length;
        r.l.forEach((l, i) => {
          // chaque frappe pousse une petite onde vers la gauche, depuis le champ
          let to = r.to; if (age < 0.9) { const x = (n - 1 - i) / n, w = age * 2.1 - x; if (w > -0.2 && w < 0.5) to -= 34 * r.sq * Math.exp(-((w - 0.1) ** 2) / 0.016) * (1 - age); }
          const d = to - l.s; if (Math.abs(d) > 0.15) { l.s += d * (rm() ? 1 : k); l.n.style.fontStretch = l.s.toFixed(1) + '%'; mv = true; }
        });
        if (age < 0.9) mv = true;
      });
      if (mv) raf = requestAnimationFrame(step); else last = 0;
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(step); };
    const hit = (r, q = 1) => { if (rm()) return; r.hit = performance.now(); r.sq = q; kick(); };
    /* la phrase se construit : une ligne s’allume quand la précédente est remplie, ou dès qu’on la touche */
    const light = () => { let ok = true; rows.forEach((r) => { const f = r.el.contains(document.activeElement); r.el.classList.toggle('on', ok || f || !!(r.f && r.f.value)); if (r.f && r.f.required && !r.f.value.trim()) ok = false; }); };
    rows.forEach((r) => { if (r.f) { on(r.f, 'input', () => { target(); hit(r); light(); }); } on(r.el, 'focusin', () => { hit(r, 0.8); light(); }); on(r.el, 'focusout', () => setTimeout(light)); });
    light();
    const typing = (f, on_) => { rows.forEach((r) => r.el.classList.toggle('typing', on_ && r.f === f)); target(); }; // un seul curseur : celui du champ en cours
    return { fit: target, light, typing, bump: (el) => { const r = rows.find((x) => x.el.contains(el)); if (r) hit(r); target(); }, stop() { cancelAnimationFrame(raf); } };
  }

  /* ---------------- La démonstration de saisie (vote : deux tours d’une frappe irrégulière, lettre à lettre, puis l’aide reste) ----------------
     Elle n’écrit que dans l’aide (placeholder), jamais dans ce que la personne a tapé ; elle s’arrête au premier geste dans le formulaire. */
  function demo(form, list, { on, rm, step }) {
    const F = list.map(([n, rounds]) => { const f = form.querySelector(`input[name="${n}"]`); return f ? { f, rounds, ph: f.placeholder } : null; }).filter(Boolean);
    let tm = [], T = 0, live = false, done = rm() || !F.length, io = null;
    const rnd = (a, b) => a + Math.random() * (b - a);
    const at = (ms, fn) => { T += ms; tm.push(setTimeout(fn, T)); };
    const set = (x, s) => { if (x.f.value) return; x.f.placeholder = s; if (step) step(x.f, true); };
    const key = (c) => rnd(55, 150) + (/[ ,]/.test(c) ? rnd(110, 240) : 0) + (Math.random() < 0.13 ? rnd(150, 340) : 0); // une main, pas une machine
    const play = (x, ops) => { let s = ''; ops.forEach((o) => { if (typeof o === 'number') { at(rnd(160, 280), () => {}); for (let i = 0; i < o; i++) { s = s.slice(0, -1); const v = s; at(rnd(70, 125), () => set(x, v)); } } else for (const c of o) { s += c; const v = s; at(key(c), () => set(x, v)); } }); return s; };
    const wipe = (x, s, sp = 1) => { for (let i = s.length - 1; i >= 0; i--) { const v = s.slice(0, i); at(rnd(22, 46) * sp, () => set(x, v)); } };
    function end() { tm.forEach(clearTimeout); tm = []; F.forEach((x) => { x.f.placeholder = x.ph; if (step) step(x.f, false); }); live = false; done = true; }
    function start() {
      if (done || live || F.some((x) => x.f.value || x.f === document.activeElement)) return; live = true; T = 0;
      F.forEach((x) => { at(200, () => set(x, x.ph)); wipe(x, x.ph, 0.7); }); // l’aide s’efface…
      for (let k = 0; k < 2; k++) { const typed = F.map((x) => { const s = play(x, x.rounds[k]); at(850, () => {}); return s; }); at(1200, () => {}); F.forEach((x, i) => wipe(x, typed[i])); }
      F.forEach((x) => { for (let i = 1; i <= x.ph.length; i++) { const v = x.ph.slice(0, i); at(rnd(16, 36), () => set(x, v)); } }); // … et revient, pour de bon
      at(260, end);
    }
    const stop = () => { if (live) end(); done = true; if (io) io.disconnect(); };
    ['focusin', 'pointerdown', 'keydown', 'input'].forEach((ev) => on(form, ev, stop));
    if (!done) { io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); setTimeout(start, 650); } }, { threshold: 0.9 }); io.observe(F[0].f.closest('.fl, label') || F[0].f); }
    return { stop };
  }

  /* ---------------- Pied de page ---------------- */
  // {signe} pose un pictogramme ; [texte|cible] est un lien ; ~x:mot~ écrit un mot dans une autre police
  // Le texte « Le résumé » est validé (vote v6). Ce qui reste à choisir : une seule police, un mot à la main, ou une police par mot.
  // un seul mot à la main, sans cercle (vote sur la v7) ; tout le reste en Anybody
  const FIN = ['Vous avez cliqué {clic}, défilé {molette}', 'et même tout lu {loupe}. Alors soit', '[vous nous ~h:écrivez~|nsp] {enveloppe}, soit', '[on prend un café|nsp] {tasse}.'];
  const bits = (t) => t.split(/(~\w:[^~]+~)/).filter((x) => x.trim()).map((x) => (x[0] === '~' ? `<span class="ft-f ft-f--${x[1]}">${esc(x.slice(3, -1))}</span>` : `<span class="ft-w" data-t="${esc(x.trim())}">${esc(x.trim())}</span>`)).join('<span class="sr-only"> </span>');
  const finHTML = () => `<p class="ft-p">${FIN.map((l) => `<span class="ft-l">${l.split(/(\{\w+\}|\[[^\]]+\])/).filter((x) => x.trim()).map((x) => {
    if (x[0] === '{') return `<span class="ft-sg" data-sg="${x.slice(1, -1)}" aria-hidden="true"><canvas></canvas></span>`;
    if (x[0] !== '[') return bits(x);
    const [t, go] = x.slice(1, -1).split('|'); return `<a href="#contact" data-go="contact" data-pick="${go}">${bits(t)}</a>`;
  }).join(' ')}</span>`).join(' ')}</p>`;
  function fin(foot, { on, rm, off }) {
    const p = foot.querySelector('.ft-p'), ls = [...foot.querySelectorAll('.ft-l')], sg = [...foot.querySelectorAll('.ft-sg')].map((el) => { const r = SIGNES.relief(el.firstElementChild, { outside: false, lift: 0.6, weight: 0.64, pad: 0.02, blur: 0.2, breathe: 0.12 }); off(r.listen(el)); return { el, r, v: 0, a: 0 }; });
    const box = foot.querySelector('.ft-cv'), [a, b] = box.querySelectorAll('canvas'), C = RELIEF3D.cursor(b, 2); let D = null; // créé à la première mise en page
    let W = 0, H = 0, capt = -30, look = -30, jump = -1e9, seen = 0; const P = 13, pt = { x: 0.2, y: -0.4, on: false };
    function fit() {
      const fs = parseFloat(getComputedStyle(p).fontSize); if (!fs || !p.clientWidth) return;
      ls.forEach((l) => {
        const ws = [...l.querySelectorAll('.ft-w')]; let em = p.clientWidth / fs - 0.03;
        [...l.children].forEach((c, i) => { if (c.classList.contains('ft-sg')) em -= c.offsetWidth / fs; const m = getComputedStyle(c); em -= (parseFloat(m.marginLeft) + parseFloat(m.marginRight)) / fs; void i; });
        l.querySelectorAll('.ft-f').forEach((c) => { const m = getComputedStyle(c), own = c.parentElement === l ? 0 : parseFloat(m.marginLeft) + parseFloat(m.marginRight); em -= (c.offsetWidth + own) / fs; });
        let x = 50, y = 150; const sum = (s) => ws.reduce((n, w) => n + JUSTE.width(w.dataset.t, 900, s), 0);
        if (sum(50) > em) y = 50; else if (sum(150) < em) x = 150; else for (let i = 0; i < 18; i++) { const m = (x + y) / 2; if (sum(m) < em) x = m; else y = m; }
        const s = Math.min(x, y === 50 ? 50 : 150); l.dataset.s = s; ws.forEach((w) => { w.style.fontStretch = s.toFixed(1) + '%'; });
      });
      sg.forEach((s) => { const w = s.el.clientWidth, h = s.el.clientHeight; if (w && (s.r.W !== w || s.r.H !== h)) { s.r.size(w, h, Math.max(2.4, h / 15)); if (!s.r.key) s.r.show(s.el.dataset.sg); } });
      const w = box.clientWidth, h = box.clientHeight; if (w && (w !== W || h !== H)) { W = w; H = h; D = D || RELIEF3D.drawer(a, { dpr: 2 }); D.size(W, H); C.size(Math.min(420, Math.max(240, H))); }
    }
    // les polices d’appoint arrivent après coup : on refait la mesure
    if (foot.querySelector('.ft-f')) Promise.all([...foot.querySelectorAll('.ft-f')].map((e) => document.fonts.load(`${getComputedStyle(e).fontWeight} 40px ${getComputedStyle(e).fontFamily}`, e.textContent).catch(() => null))).then(() => { if (foot.isConnected) fit(); });
    on(foot, 'pointermove', (e) => { const r = box.getBoundingClientRect(); pt.x = (e.clientX - r.left) / r.width; pt.y = (e.clientY - r.top) / r.height; pt.on = true; });
    on(foot, 'pointerleave', () => { pt.on = false; });
    /* elle saute, et vous ramène en haut */
    const hop = () => { jump = performance.now(); };
    function render(now, prog) {
      if (!W) return; const still = rm(), t = still ? 0 : now * 0.001; seen = smooth(0.25, 0.75, prog);
      sg.forEach((s, i) => { const to = still ? 1 : smooth(0.12 + i * 0.09, 0.3 + i * 0.09, prog); s.v = s.v * 0.74 + (to - s.a) * 0.11; s.a += s.v; s.r.amt = Math.max(0, still ? 1 : s.a); s.r.render(now); });
      // la souris : posée à droite, elle tourne la tête vers votre pointeur
      const size = clamp(H / 330, 0.8, 1.5) * 3, q = (now - jump) / 620, leap = q >= 0 && q < 1 ? 4 * q * (1 - q) : 0, sx = 0.5, dx = (pt.on ? pt.x : 0.5 + 0.3 * Math.sin(t * 0.5)) - sx, dy = (pt.on ? pt.y : -0.3) - 0.56;
      capt = Math.atan2(dy * 1.1, dx * 2.2) * 180 / Math.PI; let d = ((capt - look + 540) % 360) - 180; look += d * (still ? 1 : 0.09);
      const cam = RELIEF3D.camera({ x: 0, y: -P * 3, h: 0, z: 1.15, pitch: (52 * Math.PI) / 180, yaw: (-13 * Math.PI) / 180 }, W, H);
      const g = lerp(0.3, 1.25, seen);
      D.render(cam, { P, pieces: [], ink: '#111111', accent: '#E8432A', bg: '#ffffff', hair: 0.7, lift: 1, weight: 0.5, height: 1.2, gap: [8, 3], hills: true,
        land: (x, y) => (Math.sin(x * 0.011 + y * 0.013 + t * 0.6) * 0.6 + Math.sin(x * 0.0047 - y * 0.021 - t * 0.42) * 0.9) * P * 1.5 * g * Math.min(1, Math.hypot(x, y * 1.5) / 230),
        heat: { x: 0, y: 0, a: 0.75 * (1 - leap), r: P * 2.3 }, waves: q >= 1 && q < 2.4 ? [{ x: 0, y: 0, R: (q - 1) * 300, a: 0.4 * (1 - (q - 1) / 1.4), tint: 0 }] : [] });
      const breath = still ? 0 : Math.sin(t * 2.1) * 0.05, nose = 0.18 + breath + (leap ? Math.cos(q * Math.PI) * 0.5 : 0);
      C.draw(cam, { x: 0, y: 0, z: leap * P * 11 + 2 * size + Math.max(0, nose) * 22 * size, ground: 0, size, turn: ((look + 116) * Math.PI) / 180, nose, roll: still ? 0 : Math.sin(t * 0.9) * 0.1, press: 0, look: (() => { const h = ((look + 116) * Math.PI) / 180, l = Math.max(0.35, Math.hypot(dx * 2, dy)), vx = (dx * 2) / l, vy = dy / l; return [vx * Math.cos(h) + vy * Math.sin(h), vy * Math.cos(h) - vx * Math.sin(h)]; })(), lid: still ? 0 : Math.max(0, 1 - Math.abs((t % 3.7) - 3.5) / 0.09) }, { ink: '#111111', accent: '#E8432A' });
    }
    return { fit, render, hop, stop() { if (D) D.destroy(); } };
  }

  return { JUSTE, OPT, BASE, MOIS, GROUPS, estimHTML, estim, choixHTML, choix, champs, demo, finHTML, fin };
})();
