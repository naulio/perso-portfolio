/* UCLICKED — v8 : le site.
   Une scène par section, toutes faites avec la même trame de lignes (voir signes.js).
   Contenu : uniquement le brief. Aucun client, chiffre, avis ou texte juridique inventé ; les crochets signalent ce qui manque.
   Règle de couleur : l’orange marque l’endroit où l’on clique. */
const SITE = (() => {
  const { clamp, smooth } = TRAME;
  const lerp = (a, b, u) => a + (b - a) * u;
  const MARK = '<svg class="s-mark" viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="M3 5h18"/><path pathLength="1" d="M3 9.6h18"/><path pathLength="1" d="M3 14.4c4.5 0 5.2-3.4 9-3.4s4.5 3.4 9 3.4"/><path pathLength="1" d="M3 19h18"/></svg>';
  const ARROW = '<path d="M1 1v23.4l6.4-5.8 4.2 9.8 4.6-2-4.2-9.6 8.8-.5z"/><circle cx="4.7" cy="12.9" r="1.7"/><circle cx="9" cy="11.1" r="1.7"/>'; // la souris de la v5, avec ses yeux

  const SERV = [
    { k: 'vitrine', sg: 'vitrine', t: ['Sites', 'vitrines'], opt: 'un site vitrine', d: 'Vos horaires, vos prix, votre adresse, vos photos. Ce que les gens cherchent avant de pousser la porte.' },
    { k: 'refonte', sg: 'rouleau', t: ['Refonte'], opt: 'refaire mon site', d: 'Votre site date, il rame, ou il se lit mal sur téléphone. On garde ce qui marche et on refait le reste.' },
    { k: 'resa', sg: 'agenda', t: ['Réservation', '& paiement'], opt: 'prendre des réservations ou des paiements', d: 'Vos clients réservent et règlent en ligne, même le dimanche soir. Vous retrouvez tout le lundi matin.' },
    { k: 'mesure', sg: 'equerre', t: ['Sur mesure'], opt: 'une fonction sur mesure', d: 'Un calcul de devis, un espace client, un catalogue qui change chaque semaine : si l’outil n’existe pas, on le développe.' },
    { k: 'seo', sg: 'loupe', t: ['Google', '& suivi'], opt: 'être mieux trouvé sur Google', d: null },
  ];
  // la phrase de l’entretien : trois versions, à choisir dans « Choix & vote »
  const MAINT = {
    a: { sg: 'plante', t: 'Un site, ça s’entretient comme une plante.', d: 'On passe l’arroser tous les mois.', s: 'On prépare le référencement dès le départ. Après, un site, c’est comme une plante : on passe l’arroser.' },
    b: { sg: 'haltere', t: 'On garde votre site en forme.', d: 'Étirements, petits réglages, et il repart.', s: 'On prépare le référencement dès le départ. Après, on garde votre site en forme, mois après mois.' },
    c: { sg: 'cle', t: 'Votre site a son carnet d’entretien.', d: 'Comme votre voiture, sans le garagiste qui soupire.', s: 'On prépare le référencement dès le départ. Après, votre site a son carnet d’entretien, comme votre voiture.' },
  };
  // ce que couvre le prix de départ (brief 2, §15) et ce qu’il ne couvre pas
  const INC = [
    ['Conception et design', ['Une direction graphique choisie pour votre activité', 'Une interface dessinée pour vous, pas un modèle rempli', 'Une mise en page soignée, du titre au bas de page', 'Une identité cohérente, à partir de vos éléments', 'Des animations légères, là où elles aident']],
    ['Création du site', ['Un site vitrine d’une page, en plusieurs parties', 'Votre activité, vos services, vos coordonnées', 'Un menu pour passer d’une partie à l’autre', 'Une version ordinateur, tablette et téléphone']],
    ['Les fonctions utiles', ['Un formulaire de contact qui fonctionne', 'Des liens vers vos réseaux sociaux', 'Des boutons pour appeler, écrire ou venir', 'Vos infos pratiques : horaires, adresse, accès']],
    ['Référencement et qualité', ['Une structure que Google sait lire', 'Le titre et la description affichés dans les résultats', 'Des images allégées et un chargement surveillé', 'Les bonnes pratiques d’accessibilité et de sécurité']],
    ['La livraison', ['Des vérifications avant l’ouverture', 'Une version à consulter avant tout le monde', 'Deux séries de corrections avant votre validation', 'La remise de vos accès']],
  ];
  const STEPS = [
    { sg: 'tasse', t: 'On discute', d: 'Vous racontez votre métier, on pose des questions. Par téléphone ou autour d’un café.' },
    { sg: 'devis', t: 'Vous recevez un devis', d: 'Détaillé ligne par ligne. Rien ne démarre avant votre accord.' },
    { sg: 'crayon', t: 'On dessine, vous corrigez', d: 'Une maquette à regarder et à annoter, avant d’écrire la moindre ligne de code.' },
    { sg: 'porte', t: 'On ouvre', d: 'Mise en ligne, référencement, prise en main. Et on reste joignables après.' },
  ];
  const PLACES = [
    { k: 'carte_resto', n: 'Un restaurant ?', cls: 'a' },
    { k: 'planning', n: 'Un cabinet ?', cls: 'b' },
    { k: 'boutique', n: 'Une boutique ?', cls: 'c' },
  ];
  const RIB = ['Sites vitrines', 'Refonte', 'Réservation', 'Paiement', 'Sur mesure', 'Référencement', 'Maintenance'];

  // {signe} insère un pictogramme dans la phrase
  const STATEMENT = 'Un boulanger {vitrine} n’a pas les mêmes besoins qu’un kiné {agenda} ou qu’un plombier {cle}. Alors on écoute {tasse}, on dessine {crayon}, on code, et le site finit par ressembler à votre métier. Vous parlez directement aux gens qui le fabriquent.';
  const NB = ' ';
  const words = (s) => s.replace(/ \{/g, NB + '{').split(' ').map((w) => {
    const m = w.match(/^([^{]*)\{(\w+)\}(.*)$/);
    if (!m) return `<span class="w">${w}</span>`;
    return `<span class="nb"><span class="w">${m[1].replace(NB, '')}</span>${NB}<span class="sg" data-sg="${m[2]}" aria-hidden="true"><canvas></canvas></span>${m[3] ? `<span class="w">${m[3]}</span>` : ''}</span>`;
  }).join(' ');
  const H2 = (lines, cls = '') => `<h2 class="s-h2 ${cls}" data-wd aria-label="${lines.join(' ')}">${lines.map((l) => `<span class="ln" aria-hidden="true">${[...l].map((c) => `<i>${c === ' ' ? NB : c}</i>`).join('')}</span>`).join('')}</h2>`;
  let uid = 0;

  const html = (o) => {
    const id = 'rib' + (++uid), f = 'f' + uid, mt = MAINT[o.maint] || MAINT.a;
    const ch = PHRASE.choixHTML('besoin', [...SERV.map((s) => ({ v: s.k, t: s.opt, sg: s.sg })), { v: 'nsp', t: 'en parler d’abord', sg: 'tasse' }], 'nsp', 'Votre besoin');
    return `
    <header class="s-head">
      <a class="s-logo" href="#top" data-go="top" aria-label="uclicked, retour en haut">${MARK}<span class="s-wm"><span class="s-word">uclicked</span><i class="s-ruler" aria-hidden="true"><b></b></i></span></a>
      <nav class="s-nav" aria-label="Navigation principale">
        <a href="#studio" data-go="studio">Studio</a><a href="#services" data-go="services">Services</a><a href="#methode" data-go="methode">Méthode</a><a href="#tarif" data-go="tarif">Tarif</a><a href="#contact" data-go="contact">Contact</a>
      </nav>
      <a class="s-btn s-btn--sm s-hcta" href="#contact" data-go="contact"><span>Demander un devis</span><i aria-hidden="true">→</i></a>
    </header>

    <section class="s-hero" id="top">
      <h1 class="sr-only">${o.head.join(' ')}</h1>
      <div class="s-low">
        <p class="s-sub">UCLICKED est un studio web indépendant. On dessine et on développe des sites sur mesure pour les commerces, les artisans et les indépendants.</p>
        <div class="s-act"><a class="s-lnk" href="#tarif" data-go="tarif">Voir le prix de départ</a><a class="s-btn s-cta" href="#contact" data-go="contact"><span>Demander un devis</span><i aria-hidden="true">→</i></a></div>
      </div>
    </section>

    <div class="s-band" aria-hidden="true"><svg class="s-rib"><defs><path id="${id}" d="M0 0H10"/></defs><path class="rb"/><text><textPath href="#${id}"></textPath></text></svg></div>

    <section class="s-about" id="studio"><div class="pin">
      <h2 class="sr-only">Le studio</h2>
      <p class="s-state">${words(STATEMENT)}</p>
    </div></section>

    <section class="s-serv" id="services" data-dark><div class="pin"><div class="sv">
      <h2 class="sr-only">Services</h2>
      <div class="sv-cv" aria-hidden="true"><canvas></canvas></div>
      <div class="sv-txt">${SERV.map((s, i) => `<article class="sv-i" data-i="${i}"><h3>${s.t.map((l) => `<span>${l}</span>`).join(' ')}</h3><p>${s.d || mt.s}</p><a class="s-btn s-btn--inv s-btn--md" href="#contact" data-go="contact" data-pick="${s.k}"><span>C’est ce qu’il me faut</span><i aria-hidden="true">→</i></a></article>`).join('')}</div>
      <div class="sv-tabs">${SERV.map((s, i) => `<button type="button" data-i="${i}"><b></b>${s.t.join(' ')}</button>`).join('')}</div>
    </div></div></section>

    <section class="s-work" id="realisations">
      <div class="wk-hd">${H2(['Trois places', 'à prendre'])}<p class="s-p">Les réalisations du studio s’afficheront ici, avec l’accord des clients. Pour l’instant, ces trois emplacements sont libres.</p></div>
      ${PLACES.map((p) => `<a class="wk wk--${p.cls}" href="#contact" data-go="contact" data-lbl="Je la prends"><span class="wk-cv"><canvas data-pg="${p.k}" aria-hidden="true"></canvas></span><span class="wk-c"><b>${p.n}</b><em>Place libre</em></span></a>`).join('')}
    </section>

    <section class="s-meth" id="methode"><div class="pin">
      <div class="mt-hd">${H2(['Comment ça se passe'])}</div>
      <ol class="mt-tr">${STEPS.map((s) => `<li><span class="mt-cv"><canvas data-st="${s.sg}" aria-hidden="true"></canvas></span><div><b>${s.t}</b><p>${s.d}</p></div></li>`).join('')}</ol>
      <div class="mt-rule" aria-hidden="true"></div>
      <svg class="mt-cur" viewBox="0 0 22 30" aria-hidden="true">${ARROW}</svg>
    </div></section>

    <section class="s-price" id="tarif">
      <div class="pr-hd">${H2(['Prix de départ'])}<p class="s-p">Chaque site fait l’objet d’un devis. Ce montant sert à savoir tout de suite si on peut travailler ensemble.</p></div>
      <div class="pr-l">
        <div class="pr-cv"><p class="sr-only">À partir de 400 euros.</p><canvas aria-hidden="true"></canvas><span class="pr-from" aria-hidden="true">à partir de</span></div>
        <p class="pr-no">C’est le prix d’un site vitrine d’une page. Chaque ajout a son prix, juste en dessous.</p>
      </div>
      <div class="s-inc" id="compris">
        <h3 class="in-h" id="inh${uid}">Ce qui est compris à chaque fois</h3>
        <div class="in-g">
          <div class="in-l" role="tablist" aria-orientation="vertical" aria-labelledby="inh${uid}">${INC.map(([t], i) => `<button type="button" role="tab" id="it${uid}-${i}" aria-controls="in${uid}-${i}" aria-selected="${!i}" tabindex="${i ? -1 : 0}"><span>${t}</span></button>`).join('')}<i class="in-fr" aria-hidden="true"><b></b><b></b><b></b><b></b><em></em></i></div>
          <div class="in-ps">${INC.map(([, l], i) => `<div class="in-p${i ? '' : ' on'}" role="tabpanel" id="in${uid}-${i}" aria-labelledby="it${uid}-${i}"><ul>${l.map((x) => `<li>${x}</li>`).join('')}</ul></div>`).join('')}</div>
        </div>
      </div>
      <div class="in-no">
        <div><h3>À préparer de votre côté</h3><p>Vos textes, vos photos et vos éléments de marque. S’il en manque, on peut s’en charger en option.</p></div>
        <div><h3>Corriger ou ajouter</h3><p>Ajuster ce qui était prévu, c’est compris, en deux séries. Une nouvelle page ou une nouvelle fonction, c’est un autre devis.</p></div>
        <div><h3>Payé à part</h3><p>Le nom de domaine, l’hébergement et les licences extérieures, directement chez ceux qui les vendent.</p></div>
      </div>
    </section>

    <section class="s-est" id="estimation" data-dark>
      <div class="pr-hd">${H2(['Et pour le vôtre ?'])}<p class="s-p">Allumez les mots qui vous concernent. Le prix de départ s’allonge au fur et à mesure.</p></div>
      <div class="es">${PHRASE.estimHTML()}</div>
    </section>

    <section class="s-host" id="entretien">
      <div class="ho-a"><h2>L’hébergeur, c’est vous qui le choisissez</h2><p>Le compte est à votre nom et il le reste. On vous aide à choisir, à ouvrir le compte et à tout brancher.</p><p>Le nom de domaine et l’hébergement se paient chez le fournisseur. Son prix dépend de votre site : on le regarde ensemble avant de commencer.</p></div>
      <div class="ho-b"><div class="ho-cv" aria-hidden="true"><canvas data-sg="${mt.sg}"></canvas></div><div><h2>${mt.t}</h2><p class="ho-d">${mt.d}</p><p class="ho-p"><b>39 €</b><span>par mois</span></p><p>Jusqu’à trois petites modifications par mois, non reportées. Un changement plus gros passe par un devis.</p></div></div>
    </section>

    <section class="s-contact" id="contact" data-dark>
      ${H2(['Écrivez-nous'])}
      <form class="s-form" novalidate aria-label="Demande de devis">
        <div class="fm">
          <label class="fl"><span class="fk" data-t="Bonjour, je m’appelle" aria-hidden="true"></span><input name="nom" aria-label="Votre nom" autocomplete="name" placeholder="votre nom" required aria-describedby="${f}"></label>
          <label class="fl"><span class="fk" data-t="Je suis" aria-hidden="true"></span><input name="metier" aria-label="Votre activité (facultatif)" autocomplete="organization-title" placeholder="fleuriste, ostéo, électricien…"></label>
          <div class="fl-w"><div class="fl"><span class="fk" data-t="Je voudrais" aria-hidden="true"></span>${ch.trigger}</div>${ch.panel}</div>
          <label class="fl"><span class="fk" data-t="Répondez-moi à" aria-hidden="true"></span><input name="email" type="email" aria-label="Votre adresse e-mail" autocomplete="email" placeholder="mon adresse e-mail" required aria-describedby="${f}"></label>
        </div>
        <div class="fm-est" hidden><div><b>Votre estimation part avec le message</b><p data-est></p></div><button type="button" data-unest>Retirer</button><input type="hidden" name="estimation"></div>
        <label class="fm-msg"><span>Autre chose à nous dire ? (facultatif)</span><textarea name="msg" rows="2"></textarea></label>
        <div class="fm-end">
          <label class="s-ck"><input type="checkbox" name="ok" required aria-describedby="${f}"><span>J’accepte que ces informations servent à me recontacter. [Politique de confidentialité à rédiger]</span></label>
          <button class="s-btn s-btn--inv" type="submit"><span>Envoyer</span><i aria-hidden="true">→</i></button>
        </div>
        <p class="s-status" id="${f}" role="status" aria-live="polite"></p>
        <p class="fm-alt">Ou directement par e-mail : [adresse à définir]</p>
      </form>
    </section>

    <footer class="s-foot" id="fin">
      <h2 class="sr-only">Pour finir</h2>
      ${PHRASE.finHTML()}
      <div class="ft-cv" data-up data-lbl="On remonte ?"><canvas aria-hidden="true"></canvas><canvas aria-hidden="true"></canvas></div>
      <div class="s-fr">
        <nav aria-label="Pied de page"><a href="#studio" data-go="studio">Studio</a><a href="#services" data-go="services">Services</a><a href="#methode" data-go="methode">Méthode</a><a href="#tarif" data-go="tarif">Tarif</a><a href="#contact" data-go="contact">Contact</a></nav>
        <p>Mentions légales, confidentialité, cookies <em>[à rédiger]</em></p>
        <button class="ft-up" type="button" data-up>Retour en haut <i aria-hidden="true">↑</i></button>
        <p>© 2026 UCLICKED</p>
      </div>
    </footer>`;
  };

  /* Le ruban : une onde qui se creuse avec la vitesse. La même fonction sert à l’intro (le curseur surfe dessus). */
  const wave = (x, ph, amp, W) => Math.sin((x / W) * Math.PI * 2.2 + ph) * amp + Math.sin((x / W) * Math.PI * 5.1 - ph * 0.7) * amp * 0.22;

  const setters = (world) => {
    const band = world.querySelector('.s-band'), svg = band.querySelector('svg'), rb = svg.querySelector('.rb'), base = svg.querySelector('defs path'), tp = svg.querySelector('textPath'), tx = svg.querySelector('text');
    const stEls = [...world.querySelectorAll('.s-state .w, .s-state .sg')], sgs = [...world.querySelectorAll('.s-state .sg')];
    const unit = RIB.join('  ~  ') + '  ~  ';
    let bw = 0, bh = 0, unitW = 1, th = 60, inl = null;
    return {
      ribbonGeom() {
        bw = band.clientWidth; bh = band.clientHeight; if (!bw) return;
        svg.setAttribute('viewBox', `0 0 ${bw} ${bh}`); th = bh * 0.2;
        const fs = th * 1.04; tx.style.fontSize = fs + 'px'; tx.setAttribute('dy', fs * 0.35);
        base.setAttribute('d', `M${-bw} ${bh / 2}H${bw * 5}`);
        tp.setAttribute('startOffset', 0); tp.textContent = unit.repeat(2); const two = tx.getComputedTextLength(); tp.textContent = unit; unitW = Math.max(40, two - tx.getComputedTextLength());
        tp.textContent = unit.repeat(Math.ceil((bw * 3) / unitW) + 2);
      },
      ribbon(ph, amp, off) {
        if (!bw) return;
        const n = 60, x0 = -bw, x1 = bw * 2; let up = '', dn = '', mid = '';
        for (let i = 0; i <= n; i++) {
          const x = lerp(x0, x1, i / n), y = bh / 2 + wave(x, ph, amp, bw), c = i ? 'L' : 'M', X = x.toFixed(1);
          up += `${c}${X} ${(y - th).toFixed(1)}`; dn = `L${X} ${(y + th).toFixed(1)}` + dn; mid += `${c}${X} ${y.toFixed(1)}`;
        }
        rb.setAttribute('d', up + dn + 'Z'); base.setAttribute('d', mid); tp.setAttribute('startOffset', -(((off % unitW) + unitW) % unitW));
      },
      /* haut du ruban en x, dans le repère de la page : là où le curseur se pose */
      bandTop: (x, ph, amp) => band.offsetTop + band.clientHeight * 0.5 + wave(x, ph, amp, band.clientWidth) - band.clientHeight * 0.2,
      /* p : 0 → 1. Une vague orange traverse la phrase et laisse le texte noir derrière elle. */
      statement(p) {
        const n = stEls.length, f = p * (n + 5) - 2;
        stEls.forEach((w, i) => { w.classList.toggle('on', i < f - 1); w.classList.toggle('hot', i >= f - 1 && i < f + 2); });
      },
      inline() {
        if (inl) return inl;
        inl = sgs.map((el) => ({ el, a: 0.22, v: 0, r: SIGNES.relief(el.firstElementChild, { outside: false, lift: 0.5, weight: 0.64, pad: 0.02, blur: 0.2, breathe: 0.12, heat: 0 }) }));
        return inl;
      },
      inlineSize() { (inl || []).forEach((s) => { const h = s.el.clientHeight, w = s.el.clientWidth; if (h && w) { s.r.size(w, h, Math.max(2.4, h / 14)); if (!s.r.key) s.r.show(s.el.dataset.sg); } }); },
    };
  };

  /* Comportements une fois l’intro finie. ctx : { root, scroller, world, S, rm, onHero, ribbon:{ph,off} } → nettoyage */
  function activate(ctx) {
    const { root, scroller, world, S } = ctx, RM = ctx.rm();
    const $ = (s) => world.querySelector(s), $$ = (s) => [...world.querySelectorAll(s)];
    const off = []; const on = (el, ev, fn, opt) => { el.addEventListener(ev, fn, opt); off.push(() => el.removeEventListener(ev, fn, opt)); };
    const head = $('.s-head'), ruler = $('.s-ruler'), form = $('.s-form'), status = $('.s-status');
    world.classList.toggle('rm', RM);
    let W = 0, H = 0, raf = 0, last = 0, dead = false;
    let cur = scroller.scrollTop, target = cur, tween = null, vel = 0, sv = 0, lastY = cur;
    let rp = ctx.ribbon.ph, rOff = ctx.ribbon.off;
    const secs = { band: $('.s-band'), about: $('.s-about'), serv: $('.s-serv'), work: $('.s-work'), meth: $('.s-meth'), price: $('.s-price'), est: $('.s-est'), host: $('.s-host'), contact: $('.s-contact'), foot: $('.s-foot') }, M = {};

    /* ---- reliefs ---- */
    const inl = S.inline();
    const txt = (s) => ({ g }, w, h) => {
      const set = (px) => { g.font = `900 ${px}px Anybody`; if ('fontStretch' in g) g.fontStretch = 'extra-expanded'; return g.measureText(s); };
      let m = set(100); const fs = Math.min((w * 0.97) / m.width, (h * 0.8) / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent)) * 100; m = set(fs);
      g.fillText(s, (w - m.width) / 2, (h + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2 + h * 0.045);
    };
    // le prix : trame fine et zéros ouverts pour se lire d’un coup d’œil, symbole rapproché
    const tall = ({ g }, w, h) => {
      const set = (px) => { g.font = `900 ${px}px Anybody`; if ('fontStretch' in g) g.fontStretch = 'normal'; const a = g.measureText('400'), b = g.measureText('€'); return { a: a.width, w: a.width + b.width + px * 0.14, h: a.actualBoundingBoxAscent }; };
      let m = set(100); const fs = Math.min((h * 78) / m.h, (w * 98) / m.w); m = set(fs); const y = (h + m.h) / 2 + h * 0.04; g.fillText('400', 0, y); g.fillText('€', m.a + fs * 0.14, y);
    };
    const Rserv = SIGNES.relief($('.sv-cv canvas'), { ink: '#fff', bg: '#111', hair: 0.55, lift: 2.3, pad: 0.08, breathe: 0.16 });
    const Rprice = SIGNES.relief($('.pr-cv canvas'), { draw: { p: tall }, hair: 0.5, lift: 1.8, weight: 0.55, blur: 0.2 });
    const Rplant = SIGNES.relief($('.ho-cv canvas'), { hair: 0.5, lift: 2.1, outside: true, pad: 0.07, breathe: 0.14 });
    off.push(Rserv.listen($('.sv-cv')), Rprice.listen($('.pr-cv')), Rplant.listen($('.ho-cv')));
    const wk = $$('.wk').map((a) => {
      const cv = a.querySelector('canvas'), w = { a, cv, k: cv.dataset.pg, amt: 0.72, to: 0.72 };
      w.r = SIGNES.relief(cv, { draw: SIGNES.PAGES, hair: 0.5, lift: 2.2, weight: 0.6, blur: 0.25 }); off.push(w.r.listen(a));
      ['pointerenter', 'focus'].forEach((ev) => on(a, ev, () => { w.to = 1; })); ['pointerleave', 'blur'].forEach((ev) => on(a, ev, () => { w.to = 0.72; }));
      return w;
    });
    const st = $$('.mt-tr li').map((li) => { const cv = li.querySelector('canvas'), r = SIGNES.relief(cv, { hair: 0.5, lift: 2, pad: 0.04, outside: false, breathe: 0.14 }); off.push(r.listen(li.querySelector('.mt-cv'))); return { li, r, cv, k: cv.dataset.st, hit: false }; });

    const fit = (r, cv, div, key) => { const w = cv.parentElement.clientWidth, h = cv.parentElement.clientHeight; if (w && h && (r.W !== w || r.H !== h)) r.size(w, h, Math.max(4, Math.round(Math.min(w, h) / div))); if (w && !r.key) r.show(key); };
    let mW = 0, mH = 0, jobT = 0;
    function measure() {
      W = scroller.clientWidth; H = scroller.clientHeight; if (!W) return;
      for (const k in secs) M[k] = { y: secs[k].offsetTop, h: secs[k].offsetHeight };
      heads.forEach((h) => { h.c = null; });
      if (mW === W && mH === H) return; mW = W; mH = H; // le reste ne dépend que de la taille de la fenêtre
      S.ribbonGeom();
      // préparer un relief coûte 10 à 40 ms : un à la fois, dans l’ordre de la page, pour que la fin de l’intro reste fluide
      const jobs = [() => S.inlineSize(), () => fit(Rserv, $('.sv-cv canvas'), 44, SERV[0].sg), ...wk.map((w) => () => fit(w.r, w.cv, 50, w.k)), ...st.map((s) => () => fit(s.r, s.cv, 36, s.k)),
        () => fit(Rprice, $('.pr-cv canvas'), 62, 'p'), () => pickInc(incI, true), () => ES.fit(), () => fit(Rplant, $('.ho-cv canvas'), 40, $('.ho-cv canvas').dataset.sg), () => { CH.fit(); FL.fit(); }, () => FT.fit()];
      clearTimeout(jobT);
      const next = () => { if (dead) return; const f = jobs.shift(); if (f) { f(); jobT = setTimeout(next, 45); } }; jobT = setTimeout(next, 60);
    }

    /* ---- les phrases qui s’ajustent (phrase.js) ---- */
    const tools = { on, rm: ctx.rm, off: (f) => off.push(f) };
    const strip = $('.fm-est');
    const ES = PHRASE.estim($('.es'), { ...tools, send: ({ text, total }) => { strip.hidden = false; strip.querySelector('[data-est]').textContent = `« ${text} » Estimation ${total}.`; form.elements.estimation.value = `${text} Estimation ${total}.`; } });
    on(strip, 'click', (e) => { if (e.target.closest('[data-unest]')) { strip.hidden = true; form.elements.estimation.value = ''; form.elements.msg.focus({ preventScroll: true }); } });
    let FL = null;
    const CH = PHRASE.choix($('.fl-w'), { ...tools,
      // le menu s’ouvre trop bas : la page remonte juste ce qu’il faut
      onOpen: (h) => { const b = $('.fl-w').getBoundingClientRect().top - scroller.getBoundingClientRect().top, over = b + h + 30 - H; if (over > 0) tweenTo(scroller.scrollTop + Math.min(over, b - 20), 620); },
      onChange: () => { if (FL) { FL.bump($('.fl-w .fl')); FL.light(); } } });
    FL = PHRASE.champs(form, { ...tools, pick: () => CH });
    const FT = PHRASE.fin($('.s-foot'), { ...tools});

    /* ---- ce qui est compris : le cadre de l’intro se pose sur le groupe choisi ---- */
    const incB = $$('.in-l button'), incP = $$('.in-p'), incF = $('.in-fr'); let incI = 0;
    function pickInc(i, quiet) {
      incI = i; const b = incB[i].firstElementChild, w = b.offsetWidth + 22, h = b.offsetHeight + 12;
      incB.forEach((x, k) => { x.setAttribute('aria-selected', String(k === i)); x.tabIndex = k === i ? 0 : -1; }); incP.forEach((x, k) => { x.classList.toggle('on', k === i); x.inert = k !== i; });
      incF.style.transition = quiet ? 'none' : ''; Object.assign(incF.style, { left: b.offsetLeft - 11 + 'px', top: b.offsetTop - 6 + 'px', width: w + 'px', height: h + 'px' }); incF.lastElementChild.textContent = `${w} × ${h}`;
    }
    incB.forEach((b, i) => { on(b, 'click', () => pickInc(i)); on(b, 'pointerenter', (e) => { if (e.pointerType === 'mouse') pickInc(i); }); });
    on($('.in-l'), 'keydown', (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key], n = incB.length, to = d ? (incI + d + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1; if (to < 0) return; e.preventDefault(); pickInc(to); incB[to].focus(); });

    /* ---- titres : les lettres s’élargissent en arrivant, et s’écrasent sous le curseur comme une touche ---- */
    const WIDE = 138, NARROW = 50;
    const heads = $$('[data-wd]').map((el) => ({ el, i: [...el.querySelectorAll('i')].map((n) => ({ n, s: RM ? WIDE : NARROW })), seen: RM, vis: false, t0: 0, p: null, c: null }));
    const setW = (l) => { l.n.style.fontStretch = l.s.toFixed(1) + '%'; };
    heads.forEach((h) => { h.i.forEach(setW); if (RM) h.el.classList.add('in'); on(h.el, 'pointermove', (e) => { h.p = [e.clientX, e.clientY]; }); on(h.el, 'pointerleave', () => { h.p = null; }); });
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      const h = heads.find((x) => x.el === e.target); h.vis = e.isIntersecting;
      if (e.intersectionRatio > 0.5 && !h.seen) { h.seen = true; h.t0 = performance.now(); h.el.classList.add('in'); }
    }), { root: scroller, threshold: [0, 0.55] });
    heads.forEach((h) => io.observe(h.el)); off.push(() => io.disconnect());
    function stepHeads(now, dt) {
      if (RM) return;
      const k = 1 - Math.exp(-dt / 110);
      for (const h of heads) {
        if (!h.seen || !h.vis) continue;
        if (h.p && now - h.t0 > 1600) { if (!h.c || h.cy !== scroller.scrollTop) { h.cy = scroller.scrollTop; h.c = h.i.map((l) => { const b = l.n.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }); } }
        h.i.forEach((l, i) => {
          let to = now - h.t0 > i * 34 ? WIDE : NARROW;
          if (h.p && h.c) { const dx = h.p[0] - h.c[i][0], dy = h.p[1] - h.c[i][1]; to -= (WIDE - NARROW) * 0.95 * Math.exp(-(dx * dx + dy * dy) / (2 * (W * 0.055) ** 2)); }
          if (Math.abs(to - l.s) > 0.15) { l.s += (to - l.s) * k; setW(l); }
        });
      }
    }

    /* ---- scènes ---- */
    const sv0 = $('.sv'), svI = $$('.sv-i'), svB = $$('.sv-tabs button');
    let svCur = -1;
    function setServ(i, p) {
      if (i !== svCur) {
        svCur = i; svI.forEach((a, k) => { a.classList.toggle('on', k === i); a.inert = k !== i; }); svB.forEach((b, k) => { b.classList.toggle('on', k === i); if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
        Rserv.morph(SERV[i].sg, Rserv.W * 0.5, Rserv.H * 0.55);
      }
      svB.forEach((b, k) => { b.firstElementChild.style.transform = `scaleX(${k < i ? 1 : k > i ? 0 : p.toFixed(3)})`; });
    }
    const tr = $('.mt-tr'), rule = $('.mt-rule'), mcur = $('.mt-cur');
    let mtV = 0, mtX = null, hover = () => {}, tick = 0, drawn = 0;
    const vis = (m, y, k = 0.1) => m && y + H * (1 + k) > m.y && y - H * k < m.y + m.h;
    const onY = (el, y) => { const t = M.work.y + el.offsetTop; return y + H * 1.15 > t && y - H * 0.15 < t + el.offsetHeight; }; // seulement les reliefs visibles à l’écran
    const servP = (y) => clamp((y - M.serv.y) / (M.serv.h - 2 * H), 0, 1); // le dernier écran sert à la sortie
    function scenes(y, now, dt) {
      const ink = now - drawn > 12; if (ink) drawn = now; // au-delà de 80 images/s, redessiner les lignes ne se voit pas et coûte cher
      const at = y + 38, inS = (m) => at > m.y && at < m.y + m.h;
      head.classList.toggle('solid', y > 8);
      head.classList.toggle('inv', (inS(M.serv) && (RM || y < M.serv.y + M.serv.h - 1.85 * H)) || inS(M.est) || inS(M.contact));
      if (Math.abs(vel) > 1.2) head.classList.toggle('up', vel > 0 && y > H * 0.5);
      ruler.style.setProperty('--prog', (y / Math.max(1, scroller.scrollHeight - H)).toFixed(4));
      if (ink) ctx.onHero(y, now);
      if (vis(M.band, y)) {
        const s = Math.abs(sv); rp += dt * (RM ? 0 : 0.0006 + Math.min(0.004, s * 0.00011)); rOff += RM ? 0 : dt * (0.05 + s * 0.018) * (sv < -0.5 ? -1 : 1);
        if (ink) S.ribbon(rp, RM ? H * 0.012 : H * (0.022 + Math.min(0.05, s * 0.0015)), rOff);
      }
      if (vis(M.about, y)) {
        S.statement(RM ? 1 : clamp((y + H * 0.34 - M.about.y) / (M.about.h - H * 0.95), 0, 1));
        inl.forEach((s) => { const to = /\b(on|hot)\b/.test(s.el.className) ? 1 : 0.22; s.v = s.v * 0.74 + (to - s.a) * 0.11; s.a += s.v; s.r.amt = Math.max(0, s.a); if (ink) s.r.render(now); });
      }
      if (vis(M.serv, y)) {
        if (!RM) {
          const q = servP(y) * SERV.length, i = Math.min(SERV.length - 1, Math.floor(q)); setServ(i, clamp(q - i, 0, 1));
          // sortie : le panneau recule, s’incline et se floute pendant que la section suivante le recouvre
          const e = clamp((y - (M.serv.y + M.serv.h - 2 * H)) / H, 0, 1), u = 1 - (1 - e) * (1 - e);
          sv0.style.transform = e > 0 ? `translateY(${(u * 3).toFixed(2)}%) rotate(${(-4.5 * u).toFixed(2)}deg) scale(${(1 - 0.18 * u).toFixed(3)})` : '';
          sv0.style.filter = e > 0.01 ? `blur(${(u * 7).toFixed(1)}px)` : '';
        }
        if (ink) Rserv.render(now);
      }
      if (vis(M.work, y)) wk.forEach((w, i) => {
        w.amt += (w.to - w.amt) * 0.12; w.r.amt = RM ? 1 : w.amt; if (ink && onY(w.a, y)) w.r.render(now);
        if (!RM) w.a.style.transform = `translate3d(0, ${((M.work.y + w.a.offsetTop + w.a.offsetHeight / 2 - y - H / 2) * [0.02, 0.1, 0.055][i]).toFixed(1)}px, 0)`;
      });
      if (vis(M.meth, y)) {
        if (!RM) {
          const p = clamp((y - M.meth.y) / (M.meth.h - H), 0, 1), n = STEPS.length, cell = tr.scrollWidth / n;
          // chaque étape retient un peu le défilement quand elle est au centre
          const q = p * (n - 1), k = Math.floor(q), f = q - k, e = f * f * f * (f * (f * 6 - 15) + 10), pos = Math.min(n - 1, k + lerp(f, e, 0.75));
          const x = W / 2 - (pos + 0.5) * cell; mtV = mtX == null ? 0 : lerp(mtV, x - mtX, 0.3); mtX = x;
          tr.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`; rule.style.setProperty('--x', x.toFixed(1) + 'px');
          mcur.style.transform = `rotate(${clamp(mtV * 0.5, -16, 16).toFixed(1)}deg)`;
          st.forEach((s, i) => {
            const d = Math.abs(i - pos);
            if (d < 0.2 && !s.hit) { s.hit = true; s.r.hit(s.r.W / 2, s.r.H * 0.9); mcur.classList.remove('clk'); void mcur.getBoundingClientRect(); mcur.classList.add('clk'); }
            if (d > 0.6) s.hit = false;
            s.r.amt = 1 - smooth(0.2, 0.85, d) * 0.86; s.li.classList.toggle('on', d < 0.5); if (ink && d < 1.3) s.r.render(now);
          });
        } else st.forEach((s) => s.r.render(now));
      }
      if (vis(M.price, y) && ink) { const f = (RM ? 1 : clamp((y + H * 0.86 - M.price.y) / (H * 0.7), 0, 1)) * 1.35; Rprice.amt = (x) => smooth(0, 0.22, f - x); Rprice.render(now); }
      // la plante se redresse depuis le pot
      if (vis(M.host, y) && ink) { const f = (RM ? 1 : clamp((y + H * 0.8 - M.host.y) / (H * 0.75), 0, 1)) * 1.4; Rplant.amt = (x, yy) => smooth(0, 0.3, f - (1 - yy)); Rplant.render(now); }
      if (vis(M.foot, y) && ink) FT.render(now, RM ? 1 : clamp((y + H - M.foot.y) / Math.min(M.foot.h, H), 0, 1));
    }

    /* ---- défilement adouci (molette seulement ; clavier, barre et lecteurs d’écran gardent le défilement natif) ---- */
    const max = () => Math.max(0, scroller.scrollHeight - H);
    if (!RM) on(scroller, 'wheel', (e) => {
      if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const ta = e.target.closest('textarea'); if (ta && ta.scrollHeight > ta.clientHeight + 2) return;
      e.preventDefault(); tween = null;
      target = clamp(target + e.deltaY * (e.deltaMode === 1 ? 34 : e.deltaMode === 2 ? H : 1), 0, max());
    }, { passive: false });
    on(scroller, 'scroll', () => { const y = scroller.scrollTop; if (Math.abs(y - cur) > 2) { cur = target = y; tween = null; } }, { passive: true });
    const tweenTo = (y, d) => { y = clamp(y, 0, max()); if (RM) { scroller.scrollTop = cur = target = y; return; } tween = { a: cur, b: y, t: performance.now(), d: d || clamp(700 + Math.abs(y - cur) * 0.16, 800, 1900) }; target = y; };
    /* Retour en haut : de loin, rembobiner toute la page donne le tournis. On fond, on se pose à l’accueil, et le titre se relève dans les lignes. */
    let up = null;
    const rewind = () => {
      if (up) return; tween = null; target = cur; up = scroller.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 170, easing: 'ease-in', fill: 'forwards' });
      up.onfinish = () => { if (dead) return; scroller.scrollTop = cur = target = lastY = 0; vel = sv = 0; ctx.onRise(performance.now()); scroller.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' }); up.cancel(); up = null; };
    };
    const goTo = (id) => (id === 'top' && !RM && cur > H * 2.5 ? rewind() : tweenTo(id === 'top' ? 0 : world.querySelector('#' + id).offsetTop));

    function loop(now) {
      raf = 0; if (dead) return;
      const dt = last ? Math.min(50, now - last) : 16; last = now;
      if (tween) { const u = clamp((now - tween.t) / tween.d, 0, 1), e = u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2; cur = lerp(tween.a, tween.b, e); scroller.scrollTop = cur; if (u >= 1) tween = null; }
      else if (Math.abs(target - cur) > 0.4) { cur += (target - cur) * (1 - Math.exp(-dt / 95)); scroller.scrollTop = cur; }
      const y = scroller.scrollTop; vel = y - lastY; sv += (vel - sv) * 0.12; lastY = y;
      if (W) { scenes(y, now, dt); stepHeads(now, dt); if (vel && !(++tick % 6)) hover(); }
      raf = requestAnimationFrame(loop);
    }

    /* ---- clics ---- */
    on(world, 'click', (e) => {
      const a = e.target.closest('[data-go]');
      if (a) { e.preventDefault(); if (a.dataset.pick) CH.set(a.dataset.pick); goTo(a.dataset.go); return; }
      if (e.target.closest('[data-up]')) { FT.hop(); setTimeout(() => { if (dead) return; goTo('top'); scroller.focus({ preventScroll: true }); }, RM ? 0 : 380); return; }
      const b = e.target.closest('.sv-tabs button');
      if (b) { const i = +b.dataset.i; if (RM) { setServ(i, 1); Rserv.show(SERV[i].sg); } else tweenTo(M.serv.y + ((i + 0.12) / SERV.length) * (M.serv.h - 2 * H), 900); }
    });

    /* ---- formulaire : validation réelle, envoi non branché ---- */
    on(form, 'submit', (e) => {
      e.preventDefault();
      const f = form.elements, errs = [], first = [];
      const check = (el, ok, label) => { (el.closest('.fl') || el.closest('label')).classList.toggle('bad', !ok); el.setAttribute('aria-invalid', String(!ok)); if (!ok) { errs.push(label); first.push(el); } };
      check(f.nom, !!f.nom.value.trim(), 'votre nom');
      check(f.email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value.trim()), 'une adresse e-mail valide');
      check(f.ok, f.ok.checked, 'votre accord');
      status.classList.toggle('err', errs.length > 0);
      status.textContent = errs.length ? `Il manque ${errs.join(', ').replace(/, ([^,]*)$/, ' et $1')}.` : 'Tout est bon. Ceci est une maquette : l’envoi n’est pas encore branché et rien n’est parti.';
      if (first[0]) first[0].focus({ preventScroll: true });
    });

    /* ---- anneau autour du curseur, étiquette sur les places libres ---- */
    const c0 = root.querySelector('.s-cur'), ring = c0.querySelector('b'), lab = c0.querySelector('em');
    const cp = { x: -100, y: -100, rx: -100, ry: -100 }; let cRaf = 0;
    const cLoop = () => { cRaf = 0; cp.rx += (cp.x - cp.rx) * 0.24; cp.ry += (cp.y - cp.ry) * 0.24; const t = `translate3d(${cp.rx.toFixed(1)}px,${cp.ry.toFixed(1)}px,0)`; ring.style.transform = t; lab.style.transform = t; if (Math.abs(cp.x - cp.rx) + Math.abs(cp.y - cp.ry) > 0.2) cRaf = requestAnimationFrame(cLoop); };
    const under = (t) => { const l = t && t.closest('[data-lbl]'); if (l) lab.textContent = l.dataset.lbl; c0.classList.toggle('lbl', !!l); c0.classList.toggle('hov', !!t && !l && !!t.closest('a, button, summary, [role=option], .s-ck')); c0.classList.toggle('txt', !!t && !!t.closest('input:not([type=checkbox]), textarea')); };
    // la page défile sous une souris immobile : on regarde ce qui passe dessous
    hover = () => { if (c0.classList.contains('on')) { const r = root.getBoundingClientRect(); under(document.elementFromPoint(cp.x + r.left, cp.y + r.top)); } };
    on(root, 'pointermove', (e) => {
      if (RM || e.pointerType !== 'mouse') return;
      const r = root.getBoundingClientRect(); cp.x = e.clientX - r.left; cp.y = e.clientY - r.top;
      if (!c0.classList.contains('on')) { cp.rx = cp.x; cp.ry = cp.y; c0.classList.add('on'); }
      under(e.target);
      if (!cRaf) cRaf = requestAnimationFrame(cLoop);
    });
    on(root, 'pointerleave', () => c0.classList.remove('on', 'hov', 'txt', 'lbl'));
    on(root, 'pointerdown', () => { c0.classList.remove('press'); void c0.offsetWidth; c0.classList.add('press'); });
    $$('.s-btn').forEach((b) => {
      on(b, 'pointermove', (e) => { if (RM) return; const r = b.getBoundingClientRect(); b.style.transform = `translate(${((e.clientX - r.left - r.width / 2) * 0.16).toFixed(1)}px, ${((e.clientY - r.top - r.height / 2) * 0.28).toFixed(1)}px)`; });
      on(b, 'pointerleave', () => { b.style.transform = ''; });
    });

    measure(); if (RM) setServ(0, 1);
    const ro = new ResizeObserver(measure); ro.observe(world); ro.observe(scroller);
    raf = requestAnimationFrame(loop);
    return {
      goTo, tweenTo, M, get H() { return H; },
      stop() {
        dead = true; if (up) up.cancel(); clearTimeout(jobT); cancelAnimationFrame(raf); cancelAnimationFrame(cRaf); ro.disconnect(); [ES, CH, FL, FT].forEach((x) => x.stop()); off.forEach((f) => f());
        head.classList.remove('up', 'solid', 'inv'); c0.className = 's-cur'; sv0.style.cssText = ''; tr.style.transform = '';
        $$('.s-btn, .wk').forEach((b) => { b.style.transform = ''; }); svI.forEach((a) => { a.inert = false; });
        heads.forEach((h) => { h.el.classList.remove('in'); h.i.forEach((l) => { l.n.style.fontStretch = ''; }); });
      },
    };
  }

  return { html, activate, setters, wave, MARK, ARROW, SERV, STEPS, MAINT, INC, PLACES, STATEMENT }; // INC, PLACES, STATEMENT : aussi lus par la version téléphone (m/)
})();
