/* UCLICKED — version téléphone : la souris.
   La silhouette de la v5, ses deux yeux, sa tranche orange. Dessinée à plat (Canvas 2D), sans caméra 3D : plus léger sur un téléphone.
   Elle bouge peu sur elle-même : elle se penche, saute, cligne des yeux et regarde. Les grands demi-tours faisaient « bizarre » (vote v7). */
const SOURIS = (() => {
  const SH = [[0, 0], [0, 23.4], [6.4, 17.6], [10.6, 27.4], [15.2, 25.4], [11, 15.8], [19.8, 15.3]];
  const AX = 0.44, AY = 0.9, EY = { x: 5.9, y: 11.6, gap: 2.55, r: 2.1, p: 1.15 };
  const UP = Math.atan2(AX, AY); // rotation qui met la pointe en haut (debout)
  const LEN = 29.3; // de la pointe au talon, debout, en unités
  const R = 50; // demi-côté du canevas, en unités

  function create(cv) {
    const g = cv.getContext('2d');
    let k = 1, S = 0, dpr = 1;
    function size(unit) { k = unit; dpr = Math.min(3, window.devicePixelRatio || 1); S = Math.ceil(R * 2 * k); cv.width = cv.height = Math.round(S * dpr); cv.style.width = cv.style.height = S + 'px'; }
    /* m : x, y = la pointe au sol (px, écran) ; s = échelle (1 = taille donnée à size) ; turn (rad) ; z = hauteur d’un saut (unités) ;
       press 0…1 ; look [x, y] (écran, −1…1) ; lid 0…1 (paupière) ; a = opacité */
    function draw(m) {
      const s = (m.s ?? 1) * k, z = Math.max(0, m.z || 0), pr = m.press || 0, T = 3.3 * (1 - 0.6 * pr);
      cv.style.transform = `translate3d(${(m.x - S / 2).toFixed(1)}px, ${(m.y - S / 2).toFixed(1)}px, 0)`;
      cv.style.opacity = m.a ?? 1;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, S, S);
      if ((m.a ?? 1) <= 0.01) return;
      const c = Math.cos(m.turn || 0), sn = Math.sin(m.turn || 0), lift = z * 0.9 * s, grow = 1 + z * 0.012 - pr * 0.05;
      const P = (x, y, ox, oy, sc) => [S / 2 + (x * c - y * sn) * sc + ox, S / 2 + (x * sn + y * c) * sc + oy];
      const poly = (pts) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); };
      g.lineJoin = 'round';
      // l’ombre reste au sol ; elle s’éloigne et pâlit quand la souris saute
      poly(SH.map(([x, y]) => P(x, y, s * (1.5 + z * 0.3), s * (1.3 + z * 0.22), s)));
      g.fillStyle = `rgba(17,17,17,${(0.2 * Math.max(0.25, 1 - z * 0.04)).toFixed(3)})`; g.fill();
      // le corps : dessous orange décalé vers le bas, flancs, puis le dessus noir
      const top = SH.map(([x, y]) => P(x, y, 0, -lift, s * grow)), dx = T * 0.34 * s, dy = T * 0.66 * s, low = top.map(([x, y]) => [x + dx, y + dy]);
      const sides = top.map((p, i) => { const j = (i + 1) % top.length; return [p, top[j], low[j], low[i]]; });
      g.lineWidth = 2.4 * s; g.strokeStyle = g.fillStyle = '#fff';
      poly(low); g.fill(); g.stroke(); sides.forEach((q) => { poly(q); g.fill(); g.stroke(); }); poly(top); g.stroke();
      g.fillStyle = '#E8432A'; poly(low); g.fill(); sides.forEach((q) => { poly(q); g.fill(); });
      g.fillStyle = '#C93A22'; sides.forEach((q) => { const ex = q[1][0] - q[0][0], ey = q[1][1] - q[0][1]; if (ex * dy - ey * dx < 0) { poly(q); g.fill(); } }); // flancs tournés vers la droite, un ton plus sombre
      poly(top); g.fillStyle = '#111'; g.fill(); g.lineWidth = 1.1 * s; g.strokeStyle = '#fff'; g.stroke();
      // les yeux : blanc, pupille qui regarde, paupière qui cligne
      const open = Math.max(0.1, 1 - (m.lid || 0)), lk = m.look || [0, 0], ll = Math.hypot(lk[0], lk[1]), lx = ll > 1 ? lk[0] / ll : lk[0], ly = ll > 1 ? lk[1] / ll : lk[1];
      for (const e of [-1, 1]) {
        const [ex, ey] = P(EY.x + e * EY.gap * AY, EY.y - e * EY.gap * AX, 0, -lift, s * grow);
        g.beginPath(); g.ellipse(ex, ey, EY.r * s, EY.r * s * open, m.turn || 0, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
        if (open > 0.35) { g.beginPath(); g.ellipse(ex + lx * 0.85 * s, ey + ly * 0.85 * s * open, EY.p * s, EY.p * s * open, 0, 0, Math.PI * 2); g.fillStyle = '#111'; g.fill(); }
      }
    }
    return { size, draw, get S() { return S; } };
  }
  return { create, UP, LEN, SHAPE: SH };
})();
