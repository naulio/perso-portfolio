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
      <div class="s-brand"><a class="s-logo" href="#top" data-go="top" aria-label="uclicked, retour en haut">${MARK}<span class="s-wm"><span class="s-word">uclicked</span><i class="s-ruler" aria-hidden="true"><b></b></i></span></a></div>
      <nav class="s-nav" aria-label="Navigation principale">
        <a href="#studio" data-go="studio">Studio</a><a href="#services" data-go="services">Services</a><a href="#methode" data-go="methode">Méthode</a><a href="#tarif" data-go="tarif">Tarif</a><a href="#contact" data-go="contact">Contact</a>
      </nav>
      <a class="s-btn s-btn--sm s-hcta" href="#contact" data-go="contact"><span>Demander un devis</span><i aria-hidden="true">→</i></a>
    </header>

    <section class="s-hero" id="top">
      <h1 class="sr-only">${o.head.join(' ')}</h1>
      <div class="s-low">
        <p class="s-sub"><b>Studio web indépendant, par Lucas Dupont.</b> On conçoit et on développe des sites sur mesure pour les commerces, les artisans et les indépendants.</p>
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
      ${PLACES.map((p) => `<a class="wk wk--${p.cls}" href="#contact" data-go="contact" data-lbl="Prendre"><span class="wk-cv"><canvas data-pg="${p.k}" aria-hidden="true"></canvas></span><span class="wk-c"><b>${p.n}</b><em>Place libre, <i class="wk-go">je la prends <span aria-hidden="true">→</span></i></em></span></a>`).join('')}
    </section>

    <section class="s-meth" id="methode"><div class="pin">
      <div class="mt-hd">${H2(['Comment ça se passe'])}</div>
      <ol class="mt-tr">${STEPS.map((s, i) => `<li><span class="mt-cv"><canvas data-st="${s.sg}" aria-hidden="true"></canvas></span><div><b>${s.t}</b><p>${s.d}</p></div><span class="mt-k" aria-hidden="true">${i + 1}</span></li>`).join('')}</ol>
      <div class="mt-rule" aria-hidden="true"></div>
      <span class="mt-cur" aria-hidden="true"><canvas></canvas></span>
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
      <div class="pr-hd">${H2(['Et pour le vôtre ?'])}<p class="s-p es-k">Allumez les mots qui vous conviennent.</p></div>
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
        <p class="ft-btns"><button class="ft-up" type="button" data-up>Retour en haut <i aria-hidden="true">↑</i></button></p>
        <p>© 2026 UCLICKED · Lucas Dupont</p>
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
      ribbon(ph, amp, off, g) { // g : la bosse quand on étire le ruban { x, dy, s }
        if (!bw) return;
        const n = g ? 150 : 60, x0 = -bw, x1 = bw * 2; let up = '', dn = '', mid = '';
        for (let i = 0; i <= n; i++) {
          const x = lerp(x0, x1, i / n), y = bh / 2 + wave(x, ph, amp, bw) + (g ? g.dy * Math.exp(-(((x - g.x) / g.s) ** 2)) : 0), c = i ? 'L' : 'M', X = x.toFixed(1);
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
    const head = $('.s-head'), form = $('.s-form'), status = $('.s-status');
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
    /* la plante : un clic détache une feuille, qui tombe en se balançant jusqu’au bas de la section blanche,
       s’y pose, puis repousse sur la plante. Une feuille en vol à la fois, trois au sol au plus. */
    const hoS = $('.s-host'), hoC = $('.ho-cv'), fallen = []; let leafOn = false;
    function dropLeaf(x) {
      if (RM || leafOn || Rplant.key !== 'plante') { Rplant.hit(); return; }
      leafOn = true;
      const side = x > Rplant.W / 2 ? 'd' : 'g', [lx, ly, dx, dy] = SIGNES.LEAF[side], b = Rplant.box(), u = b.s / 100;
      const x0 = Math.min(lx, lx + dx) - 2, x1 = Math.max(lx, lx + dx) + 2, y0 = ly + dy * 1.15 - 2, y1 = ly - dy * 0.1 + 2;
      const w = (x1 - x0) * u, h = (y1 - y0) * u, sr = hoS.getBoundingClientRect(), cr = hoC.getBoundingClientRect();
      const left = cr.left - sr.left + b.x + x0 * u, top = cr.top - sr.top + b.y + y0 * u;
      const t = b.weight * b.P + b.hair, off0 = (((b.r0 - (b.y + y0 * u)) % b.P) + b.P) % b.P; // les rayures tombent pile sur les lignes du dessin
      const id = 'lf' + Math.round(performance.now()), q = (n) => n.toFixed(2);
      const d = `M${lx} ${ly}Q${q(lx + dx * 0.15)} ${q(ly + dy * 1.15)} ${lx + dx} ${ly + dy}Q${q(lx + dx * 0.95)} ${q(ly - dy * 0.1)} ${lx} ${ly}Z`;
      const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      el.setAttribute('class', 'ho-leaf'); el.setAttribute('aria-hidden', 'true'); el.setAttribute('width', q(w)); el.setAttribute('height', q(h));
      el.innerHTML = `<defs><clipPath id="${id}"><path transform="scale(${q(u)}) translate(${q(-x0)} ${q(-y0)})" d="${d}"/></clipPath><pattern id="${id}p" width="8" height="${q(b.P)}" patternUnits="userSpaceOnUse" y="${q(off0 - t / 2)}"><rect width="8" height="${q(t)}"/></pattern></defs><rect width="100%" height="100%" fill="url(#${id}p)" clip-path="url(#${id})"/>`;
      el.style.left = q(left) + 'px'; el.style.top = q(top) + 'px'; hoS.append(el);
      Rplant.show('plante-' + side);
      // la chute : lente au départ, puis à vitesse constante, en se balançant ; elle finit à plat sur le bas de la section
      const fall = hoS.clientHeight - top - h * 0.8 - 4, rest = -Math.atan2(dy, dx) * 180 / Math.PI, flat = (((rest + 90) % 180) + 180) % 180 - 90 + (Math.random() - 0.5) * 14;
      const D = clamp(2500 + fall * 1.1, 2500, 3600), f = 1.6 + Math.random() * 0.5, ph = Math.random() * 6.28, A = Math.min(70, sr.width * 0.05), side0 = side === 'd' ? 1 : -1;
      const ks = []; for (let i = 0; i <= 48; i++) {
        const k = i / 48, yk = (k - (1 - Math.exp(-4 * k)) / 4) / (1 - (1 - Math.exp(-4)) / 4), s = Math.sin(6.283 * f * k + ph) * (1 - 0.25 * k);
        const end = smooth(0.82, 1, k), r = lerp(s * 34, flat, end) + (1 - end) * side0 * 10 * k;
        ks.push({ transform: `translate(${q(side0 * 30 * k + A * (s - Math.sin(ph)))}px, ${q(fall * yk)}px) rotate(${q(r)}deg)` });
      }
      const an = el.animate(ks, { duration: D, easing: 'linear', fill: 'forwards' });
      an.onfinish = () => {
        if (dead) return; fallen.push(el); if (fallen.length > 3) { const o = fallen.shift(); o.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, fill: 'forwards' }).onfinish = () => o.remove(); }
        setTimeout(() => { if (dead) return; Rplant.morph('plante', 'grow'); setTimeout(() => { leafOn = false; }, 950); }, 900); // on passe l’arroser : elle repousse
      };
    }
    off.push(() => { $$('.ho-leaf').forEach((e) => e.remove()); });
    off.push(Rserv.listen($('.sv-cv')), Rprice.listen($('.pr-cv')), Rplant.listen(hoC, (x) => dropLeaf(x)));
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
      dockY = cta.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - head.offsetHeight - 8; // le bouton de l’accueil touche l’en-tête
      edgeMeasure();
      heads.forEach((h) => { h.c = null; });
      if (mW === W && mH === H) return; mW = W; mH = H; // le reste ne dépend que de la taille de la fenêtre
      S.ribbonGeom();
      // préparer un relief coûte 10 à 40 ms : un à la fois, dans l’ordre de la page, pour que la fin de l’intro reste fluide
      const jobs = [() => S.inlineSize(), () => fit(Rserv, $('.sv-cv canvas'), 44, SERV[0].sg), ...wk.map((w) => () => fit(w.r, w.cv, 50, w.k)), ...st.map((s) => () => fit(s.r, s.cv, 36, s.k)),
        () => fit(Rprice, $('.pr-cv canvas'), 62, 'p'), () => pickInc(incI, true), () => ES.fit(), () => fit(Rplant, $('.ho-cv canvas'), 40, $('.ho-cv canvas').dataset.sg), () => Rplant.warm(['plante-d', 'plante-g']), () => { CH.fit(); FL.fit(); }, () => FT.fit()];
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
    // deux exemples tapés à la main dans le nom puis le métier (une faute corrigée au premier tour), puis l’aide reste
    const DM = PHRASE.demo(form, [['nom', [['Camille'], ['Sacha']]], ['metier', [['fleuir', 2, 'riste'], ['ostéopathe']]]], { ...tools, step: FL.typing });
    off.push(() => DM.stop());
    const FT = PHRASE.fin($('.s-foot'), { ...tools});

    /* ---- ce qui est compris : le cadre de l’intro se pose sur le groupe choisi ---- */
    const incB = $$('.in-l button'), incP = $$('.in-p'), incF = $('.in-fr'), incL = $('.in-l'), incX = []; let incI = 0;
    function pickInc(i, quiet) {
      const was = incI; incI = i;
      if (quiet) incX.forEach((x, k) => { if (x) x.kill(); incX[k] = null; }); // la page change de taille : les ballons s’effacent
      incB.forEach((x, k) => { x.setAttribute('aria-selected', String(k === i)); x.tabIndex = k === i ? 0 : -1; }); incP.forEach((x, k) => { x.classList.toggle('on', k === i); x.inert = k !== i; });
      const b = incB[i].firstElementChild, w = b.offsetWidth + 22, h = b.offsetHeight + 12; // mesuré une fois la catégorie passée en gras
      incF.style.transition = quiet ? 'none' : ''; Object.assign(incF.style, { left: b.offsetLeft - 11 + 'px', top: b.offsetTop - 6 + 'px', width: w + 'px', height: h + 'px' }); incF.lastElementChild.textContent = `${w} × ${h}`;
      if (was !== i && incX[was]) incX[was].deflate(getComputedStyle(world).getPropertyValue('--ink-2').trim()); // le cadre s’en va : la catégorie d’avant se dégonfle
    }
    // un petit secret : appuyer sur la catégorie choisie la fait gonfler dans son cadre, qui ne bouge pas (ballons.js)
    function puff(i) {
      if (RM || typeof BALLONS === 'undefined') return;
      if (incX[i] && incX[i].alive) { incX[i].inflate(); return; }
      const s = incB[i].firstElementChild, bw = parseFloat(getComputedStyle(incF).borderTopWidth) || 0;
      incX[i] = BALLONS.press(s, incL, { x: s.offsetLeft - 11 + bw, y: s.offsetTop - 6 + bw, w: s.offsetWidth + 22 - 2 * bw, h: s.offsetHeight + 12 - 2 * bw });
    }
    let incD = -1; // à la souris, ça gonfle dès qu’on appuie ; au doigt et au clavier, au clic sur la catégorie déjà choisie
    incB.forEach((b, i) => {
      on(b, 'pointerdown', (e) => { incD = -1; if (e.pointerType === 'mouse' && e.button === 0 && i === incI) { incD = i; puff(i); } });
      on(b, 'click', () => { if (incD === i) { incD = -1; return; } if (i !== incI) pickInc(i); else puff(i); });
      on(b, 'pointerenter', (e) => { if (e.pointerType === 'mouse') pickInc(i); });
    });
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
        Rserv.morph(SERV[i].sg);
      }
      svB.forEach((b, k) => { b.firstElementChild.style.transform = `scaleX(${k < i ? 1 : k > i ? 0 : p.toFixed(3)})`; });
    }
    const tr = $('.mt-tr'), rule = $('.mt-rule'), mcur = $('.mt-cur');
    /* la souris de la Méthode : la même que dans l’intro, avec ses yeux. Penchée par la vitesse, elle regarde où elle va,
       lève les yeux vers le dessin quand elle s’arrête, cligne de temps en temps, et appuie en arrivant sur une étape. */
    const mo = typeof SOURIS !== 'undefined' ? SOURIS.create(mcur.firstElementChild) : null, mm = { x: 0, y: 0, turn: 0, look: [0, -0.75], lid: 0, press: 0, bt: -1e9, next: 0, hit: -1e9 };
    if (mo) mo.size(2.5);
    function souris(now, v) {
      const go = Math.abs(v) > 0.4, lx = go ? clamp(-v * 0.12, -1, 1) : 0.3 * Math.sin(now / 1900), ly = go ? -0.15 : -0.8;
      mm.look[0] += (lx - mm.look[0]) * 0.1; mm.look[1] += (ly - mm.look[1]) * 0.1;
      if (now > mm.next) { mm.bt = now; mm.next = now + 2200 + Math.random() * 3200; }
      const bu = (now - mm.bt) / 170, pu = (now - mm.hit) / 420;
      mm.lid = bu >= 0 && bu < 1 ? Math.sin(bu * Math.PI) : 0; mm.press = pu >= 0 && pu < 1 ? Math.sin(pu * Math.PI) : 0;
      mm.turn = (clamp(v * 0.5, -16, 16) * Math.PI) / 180; mo.draw(mm);
    }
    let mtV = 0, mtX = null, hover = () => {}, tick = 0, drawn = 0;
    const vis = (m, y, k = 0.1) => m && y + H * (1 + k) > m.y && y - H * k < m.y + m.h;
    const onY = (el, y) => { const t = M.work.y + el.offsetTop; return y + H * 1.15 > t && y - H * 0.15 < t + el.offsetHeight; }; // seulement les reliefs visibles à l’écran
    const servP = (y) => clamp((y - M.serv.y) / (M.serv.h - 2 * H), 0, 1); // le dernier écran sert à la sortie
    function scenes(y, now, dt) {
      const ink = now - drawn > 12; if (ink) drawn = now; // au-delà de 80 images/s, redessiner les lignes ne se voit pas et coûte cher
      const at = y + 38, inS = (m) => at > m.y && at < m.y + m.h;
      head.classList.toggle('solid', y > 8);
      head.classList.toggle('inv', (inS(M.serv) && (RM || y < M.serv.y + M.serv.h - 1.85 * H)) || inS(M.est) || inS(M.contact));
      const dk = docked ? y > dockY - 36 : y > dockY; if (dk !== docked) setDock(dk, true); if (gRun) gooFollow();
      if (Math.abs(vel) > 1.2) head.classList.toggle('up', vel > 0 && y > Math.max(H * 0.5, dockY + H * 0.6)); // l’en-tête reste le temps qu’on voie le bouton s’y poser
      if (y < H * 0.5) head.classList.remove('up'); // en haut de page, l’en-tête est toujours là, même après un saut (« Retour en haut »)
      if (ink) ctx.onHero(y, now);
      if (vis(M.band, y)) {
        const s = Math.abs(sv); rp += dt * (RM ? 0 : 0.0006 + Math.min(0.004, s * 0.00011)); rOff += RM ? 0 : dt * (0.05 + s * 0.018) * (sv < -0.5 ? -1 : 1);
        if (gr.on || Math.abs(gr.dy) > 0.05 || Math.abs(gr.v) > 0.5) { const k = gr.on ? 900 : 170, c = gr.on ? 55 : 9, t = dt / 1000; gr.v += (k * (gr.to - gr.dy) - c * gr.v) * t; gr.dy += gr.v * t; } else gr.dy = gr.v = 0;
        if (ink) S.ribbon(rp, RM ? H * 0.012 : H * (0.022 + Math.min(0.05, s * 0.0015)), rOff, gr.dy ? gr : null);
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
          if (mo) souris(now, mtV);
          st.forEach((s, i) => {
            const d = Math.abs(i - pos);
            if (d < 0.2 && !s.hit) { s.hit = true; s.r.hit(s.r.W / 2, s.r.H * 0.9); mm.hit = now; }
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

    /* ---- le ruban s’étire : on l’attrape, une bosse suit la main, il revient en ressort quand on le lâche.
       Seule sa forme noire réagit (le reste de la bande laisse passer les clics) ; la molette n’est jamais retenue. ---- */
    const rbEl = $('.s-rib .rb'), bandEl = $('.s-band'), gr = { x: 0, dy: 0, v: 0, s: 100, to: 0, y0: 0, on: false };
    const soft = (d) => { const L = H * 0.14; return Math.sign(d) * L * (1 - Math.exp(-Math.abs(d) / L)); };
    on(rbEl, 'pointerdown', (e) => { if (RM || e.button) return; const r = bandEl.getBoundingClientRect(); Object.assign(gr, { on: true, y0: e.clientY, d0: gr.dy, x: e.clientX - r.left, s: r.width * 0.1, to: gr.dy }); rbEl.setPointerCapture(e.pointerId); root.classList.add('rb-grab'); e.preventDefault(); });
    on(rbEl, 'pointermove', (e) => { if (!gr.on) return; gr.x = e.clientX - bandEl.getBoundingClientRect().left; gr.to = soft(gr.d0 + e.clientY - gr.y0); });
    const rbUp = () => { if (!gr.on) return; gr.on = false; gr.to = 0; root.classList.remove('rb-grab'); };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => on(rbEl, ev, rbUp));

    /* ---- un seul « Demander un devis ». Celui de l’accueil monte avec la page ; en touchant l’en-tête, il s’y loge comme une
       goutte aspirée : une copie décorative fait le trajet sous un filtre « goo ». En remontant, il redescend à sa place.
       Un seul des deux boutons est actif à la fois, pour le clavier comme pour les lecteurs d’écran. ---- */
    const hcta = $('.s-hcta'), cta = $('.s-cta');
    const fx = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); fx.setAttribute('class', 'dk-fx'); fx.setAttribute('aria-hidden', 'true');
    fx.innerHTML = '<filter id="dk-f" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="9"/><feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 26 -11"/></filter>';
    const goo = document.createElement('div'); goo.className = 'dk-goo'; goo.hidden = true; goo.setAttribute('aria-hidden', 'true'); goo.innerHTML = '<i></i><i></i><i></i>';
    root.append(fx, goo);
    const [gA, gP, gB] = goo.querySelectorAll('i');
    let docked = null, dockY = 1e9, gAn = [], gRun = null; // gRun : le trajet en cours
    const pop = (el) => el.animate([{ transform: 'scale(1.08, .86)' }, { transform: 'scale(.97, 1.04)', offset: 0.5 }, { transform: 'none' }], { duration: 340, easing: 'ease-out' });
    const rbox = (el) => { const rr = root.getBoundingClientRect(), b = el.getBoundingClientRect(); return { x: b.left - rr.left, y: b.top - rr.top, w: b.width, h: b.height }; };
    /* La goutte se recale à chaque image sur les deux places réelles : en remontant vite, la page bouge pendant le trajet,
       et la place de l’accueil avec elle. Sans ça, la goutte se posait là où était le bouton, puis il sautait à sa vraie place. */
    const KX = [[0, 0], [0.18, -0.02], [0.55, 0.55], [0.84, 1], [1, 1]], KY = [[0, 0], [0.18, -0.08], [0.55, 0.62], [0.84, 1], [1, 1]]; // l’avancée de la goutte (les clés de gP)
    const kAt = (K, u) => { for (let i = 1; i < K.length; i++) if (u <= K[i][0]) return lerp(K[i - 1][1], K[i][1], (u - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); return 1; };
    function gooFollow() {
      const vw = root.clientWidth, vh = root.clientHeight, cl = (b) => ({ ...b, x: clamp(b.x, 0, vw - b.w), y: clamp(b.y, 0, vh - b.h) }); // une place sortie de l’écran compte pour son bord : la goutte ne s’envole pas
      const r = gRun, s = cl(rbox(r.src)), t = cl(rbox(r.dst)), L = Math.min(s.x, t.x) - 40, T = Math.min(s.y, t.y) - 40, u = clamp(gAn[0].effect.getComputedTiming().progress || 0, 0, 1);
      Object.assign(goo.style, { left: L + 'px', top: T + 'px', width: Math.max(s.x + s.w, t.x + t.w) + 40 - L + 'px', height: Math.max(s.y + s.h, t.y + t.h) + 40 - T + 'px' });
      const place = (el, b) => Object.assign(el.style, { left: b.x - L + 'px', top: b.y - T + 'px', width: b.w + 'px', height: b.h + 'px' });
      place(gA, s); place(gP, s); place(gB, t);
      gP.style.translate = `${((t.x - s.x - r.dx) * kAt(KX, u)).toFixed(1)}px ${((t.y - s.y - r.dy) * kAt(KY, u)).toFixed(1)}px`;
    }
    function gooEnd() { const d = gRun ? gRun.d : docked; gAn.forEach((a) => a.cancel()); gAn = []; gRun = null; goo.hidden = true; gP.style.translate = ''; return d; }
    function setDock(d, anim) {
      if (d === docked) return; const first = docked === null; docked = d;
      hcta.inert = !d; cta.inert = d; hcta.toggleAttribute('aria-hidden', !d); cta.toggleAttribute('aria-hidden', d);
      // demi-tour en plein trajet : la goutte rebrousse chemin depuis là où elle est, au lieu de repartir du début
      if (gRun && anim && !RM) { gRun.d = d; gAn.forEach((a) => a.reverse()); return; }
      gooEnd();
      if (!anim || RM || first) { head.classList.toggle('dock', d); cta.style.visibility = d ? 'hidden' : ''; return; }
      const s = rbox(d ? cta : hcta), t = rbox(d ? hcta : cta);
      goo.style.color = getComputedStyle(d ? cta : hcta).backgroundColor;
      gRun = { src: d ? cta : hcta, dst: d ? hcta : cta, dx: t.x - s.x, dy: t.y - s.y, d };
      if (d) cta.style.visibility = 'hidden'; else head.classList.remove('dock');
      const dx = t.x - s.x, dy = t.y - s.y, sx = t.w / s.w, sy = t.h / s.h, D = 480, ez = 'cubic-bezier(.45,0,.25,1)';
      const tf = (u, a, b, kx = 1, ky = 1) => `translate(${(dx * a).toFixed(1)}px, ${(dy * b).toFixed(1)}px) scale(${(lerp(1, sx, u) * kx).toFixed(3)}, ${(lerp(1, sy, u) * ky).toFixed(3)})`;
      // la goutte se tasse, s’étire vers sa place, s’y écrase un peu ; l’ancienne place se vide, la nouvelle se remplit
      const fl = { duration: D, easing: ez, fill: 'both' }; // « both » : rejouée à l’envers, la goutte garde sa première image jusqu’au bout
      gAn = [gP.animate([{ transform: tf(0, 0, 0) }, { transform: tf(0.1, -0.02, -0.08, 0.96, 1.12), offset: 0.18 }, { transform: tf(0.6, 0.55, 0.62, 0.86, 1.32), offset: 0.55 }, { transform: tf(1, 1, 1, 1.1, 0.84), offset: 0.84 }, { transform: tf(1, 1, 1) }], fl),
        gA.animate([{ transform: 'scale(1)' }, { transform: 'scale(.62, .5)', offset: 0.35 }, { transform: 'scale(0)', offset: 0.62 }, { transform: 'scale(0)' }], fl),
        gB.animate([{ transform: 'scale(0)' }, { transform: 'scale(0)', offset: 0.42 }, { transform: 'scale(.5, .4)', offset: 0.6 }, { transform: 'scale(1.06, .92)', offset: 0.86 }, { transform: 'scale(1)' }], fl)];
      gooFollow(); goo.hidden = false;
      gAn[0].onfinish = () => {
        if (gooEnd()) { head.classList.add('dock'); pop(hcta); } else { cta.style.visibility = ''; pop(cta); [...cta.children].forEach((c) => c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 })); }
      };
    }

    /* ---- la réglette de bord : toute la page à l’échelle, un grand trait par section ; le repère orange, c’est vous ----
       Elle se lit sur le blanc comme sur le noir (mode « différence ») ; chaque trait mène à sa section. */
    const EDGE = [['top', 'Accueil'], ['studio', 'Studio'], ['services', 'Services'], ['realisations', 'Réalisations'], ['methode', 'Méthode'], ['tarif', 'Tarif'], ['estimation', 'Estimation'], ['entretien', 'Entretien'], ['contact', 'Contact'], ['fin', 'Fin']];
    // deux calques posés l’un sur l’autre : l’échelle (mélangée au fond) et, au-dessus, les boutons, le repère et le nom
    const egSc = document.createElement('div'); egSc.className = 'eg-box eg-sc'; egSc.setAttribute('aria-hidden', 'true');
    const RE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.6 9.2A7 7 0 1 1 5 13.6"/><path d="M4.4 4.6v4.9h4.9"/></svg>';
    egSc.innerHTML = `<i class="eg-line"></i>${EDGE.map(() => '<i class="eg-k"></i>').join('')}${EDGE.map(([, t]) => `<span class="eg-n">${t}</span>`).join('')}<span class="eg-rv">${RE}intro</span>`;
    const edge = document.createElement('nav'); edge.className = 'eg-box s-edge'; edge.setAttribute('aria-label', 'Où vous êtes dans la page');
    // au pied de la réglette, seulement autour de l’accueil : revoir l’intro (le dessin est dans le calque mélangé, le bouton ici)
    edge.innerHTML = `${EDGE.map(([id, t]) => `<button class="eg-t" type="button" data-to="${id}" aria-label="Aller à : ${t}"></button>`).join('')}<b class="eg-m" aria-hidden="true"></b><button class="eg-re" type="button" data-replay aria-label="Revoir l’intro" data-lbl="Revoir l’intro"></button>`;
    root.append(egSc, edge);
    const egK = [...egSc.querySelectorAll('.eg-k')], egT = [...edge.querySelectorAll('.eg-t')], egM = edge.querySelector('.eg-m'), egN = [...egSc.querySelectorAll('.eg-n')];
    let egH = 0, egY = [], egCur = -1, egLast = -1, egT0 = 0, egQuiet = 0, egTalk = false, egHov = -1, egTop = null;
    // le nom d’une section s’écrit à la verticale sous son trait : celle où l’on est pendant le défilement, ou celle qu’on survole
    const egName = () => { const k = egHov >= 0 ? egHov : egTalk ? egCur : -1; egN.forEach((n, j) => n.classList.toggle('on', j === k)); };
    function edgeMeasure() {
      egH = edge.clientHeight; const mx = Math.max(1, max());
      egY = EDGE.map(([id]) => (id === 'top' ? 0 : world.querySelector('#' + id).offsetTop));
      EDGE.forEach((_, i) => { const t = (clamp(egY[i] / mx, 0, 1) * 100).toFixed(3) + '%'; egK[i].style.top = t; egT[i].style.top = t; egN[i].style.top = t; });
      egLast = -1;
    }
    function edgeAt(y, now) {
      if (!egH) return;
      const top = y < H * 0.55; if (top !== egTop) { egTop = top; egSc.classList.toggle('top', top); edge.classList.toggle('top', top); }
      if (Math.abs(y - egLast) > 0.5) {
        egLast = y; egQuiet = now; const py = (clamp(y / Math.max(1, max()), 0, 1) * egH).toFixed(1) + 'px';
        egM.style.transform = `translateY(${py})`;
        let i = 0; egY.forEach((t, k) => { if (t <= y + H * 0.5) i = k; }); if (y >= max() - 4) i = EDGE.length - 1; // tout en bas : le pied de page
        if (i !== egCur) {
          egCur = i; egName();
          egK.forEach((k, j) => k.classList.toggle('on', j === i));
          egT.forEach((b, j) => { if (j === i) b.setAttribute('aria-current', 'location'); else b.removeAttribute('aria-current'); });
        }
        if (now - egT0 > 1200 && !egTalk) { egTalk = true; egName(); } // le nom de la section s’affiche quand la page bouge…
      }
      if (egTalk && now - egQuiet > 1500) { egTalk = false; egName(); } // … et s’efface quand la page s’arrête
    }
    function replay() { if (RM || !ctx.onReplay) { goTo('top'); scroller.focus({ preventScroll: true }); } else ctx.onReplay(); } // mouvement réduit : simplement l’accueil
    on(edge, 'click', (e) => { if (e.target.closest('[data-replay]')) return replay(); const b = e.target.closest('.eg-t'); if (b) goTo(b.dataset.to); });
    const egOver = (e) => { const b = e.target.closest && e.target.closest('.eg-t'); egHov = b ? egT.indexOf(b) : -1; egName(); };
    on(edge, 'pointerover', egOver); on(edge, 'focusin', egOver); on(edge, 'pointerout', () => { egHov = -1; egName(); }); on(edge, 'focusout', () => { egHov = -1; egName(); });

    function loop(now) {
      raf = 0; if (dead) return;
      const dt = last ? Math.min(50, now - last) : 16; last = now;
      if (tween) { const u = clamp((now - tween.t) / tween.d, 0, 1), e = u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2; cur = lerp(tween.a, tween.b, e); scroller.scrollTop = cur; if (u >= 1) tween = null; }
      else if (Math.abs(target - cur) > 0.4) { cur += (target - cur) * (1 - Math.exp(-dt / 95)); scroller.scrollTop = cur; }
      const y = scroller.scrollTop; vel = y - lastY; sv += (vel - sv) * 0.12; lastY = y;
      if (W) { scenes(y, now, dt); stepHeads(now, dt); edgeAt(y, now); if (vel && !(++tick % 6)) hover(); }
      raf = requestAnimationFrame(loop);
    }

    /* ---- clics ---- */
    on(world, 'click', (e) => {
      const a = e.target.closest('[data-go]');
      if (a) { e.preventDefault(); if (a.dataset.pick) CH.set(a.dataset.pick); goTo(a.dataset.go); return; }
      if (e.target.closest('[data-replay]')) { replay(); return; }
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
    const under = (t) => { const l = t && t.closest('[data-lbl]'); if (l) lab.textContent = l.dataset.lbl; c0.classList.toggle('lbl', !!l); c0.classList.toggle('hov', !!t && !l && !!t.closest('a, button, summary, [role=option], .s-ck, .rb')); c0.classList.toggle('txt', !!t && !!t.closest('input:not([type=checkbox]), textarea')); };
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
    egT0 = performance.now();
    if (!RM) {
      const ez = 'cubic-bezier(.3,0,.2,1)';
      egSc.querySelector('.eg-line').animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 900, delay: 300, easing: ez, fill: 'backwards' });
      egK.forEach((k, i) => k.animate([{ opacity: 0, transform: 'translateX(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 360, delay: 380 + (egY[i] / Math.max(1, max())) * 820, easing: ez, fill: 'backwards' }));
      egM.animate([{ opacity: 0, transform: 'translateY(-14px)' }, { opacity: 1, transform: egM.style.transform || 'none' }], { duration: 420, delay: 1150, easing: ez, fill: 'backwards' });
    }
    const ro = new ResizeObserver(measure); ro.observe(world); ro.observe(scroller);
    raf = requestAnimationFrame(loop);
    return {
      goTo, tweenTo, M, get H() { return H; },
      stop() {
        dead = true; edge.remove(); egSc.remove(); gAn.forEach((a) => a.cancel()); goo.remove(); fx.remove(); head.classList.remove('dock'); hcta.inert = cta.inert = false; hcta.removeAttribute('aria-hidden'); cta.removeAttribute('aria-hidden'); cta.style.visibility = ''; if (up) up.cancel(); clearTimeout(jobT); cancelAnimationFrame(raf); cancelAnimationFrame(cRaf); ro.disconnect(); [ES, CH, FL, FT].forEach((x) => x.stop()); off.forEach((f) => f());
        head.classList.remove('up', 'solid', 'inv'); c0.className = 's-cur'; sv0.style.cssText = ''; tr.style.transform = '';
        $$('.s-btn, .wk').forEach((b) => { b.style.transform = ''; }); svI.forEach((a) => { a.inert = false; });
        heads.forEach((h) => { h.el.classList.remove('in'); h.i.forEach((l) => { l.n.style.fontStretch = ''; }); });
        incX.forEach((x) => x && x.kill());
      },
    };
  }

  return { html, activate, setters, wave, MARK, ARROW, SERV, STEPS, MAINT, INC, PLACES, STATEMENT }; // INC, PLACES, STATEMENT : aussi lus par la version téléphone (m/)
})();
