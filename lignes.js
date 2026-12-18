/* UCLICKED — v8 : le tracé des lignes sur la carte graphique (WebGL, aucune dépendance).
   Mesure faite sur la v5 : le ruban noir n’était pas en cause. Derrière lui, le champ de lignes de l’accueil se redessinait
   en plein écran avec Canvas 2D. Dans Opera GX, en rendu 4K : 76 images par seconde, contre 155 sans ce champ.
   Ici, chaque ligne devient un ruban de triangles. Deux usages :
   - `out(canvas)`  : un canevas WebGL à lui seul (intro, accueil, pied de page) ;
   - `share(g, …)`  : UN seul contexte WebGL caché pour tous les petits reliefs, recopié dans leur canevas.
   Sans WebGL, ou avec un WebGL simulé par le processeur, les moteurs gardent leur tracé Canvas 2D. */
const LIGNES = (() => {
  const hex = (h) => { h = h.slice(1); if (h.length === 3) h = [...h].map((c) => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };

  function out(canvas, o = {}) {
    let gl = null; const opt = { alpha: !!o.alpha, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true };
    try { gl = canvas.getContext('webgl', opt); } catch (e) { gl = null; }
    if (!gl) return null;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p; attribute vec4 q; uniform vec3 r; varying vec4 v; void main(){ v=vec4(q.xy*r.z,q.zw); gl_Position=vec4(p.x/r.x*2.-1.,1.-p.y/r.y*2.,0.,1.); }'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision highp float; varying vec4 v; uniform vec3 ink,acc,bg; void main(){ if(v.z<-.5){ gl_FragColor=vec4(bg,1.); return; } float d=abs(v.x), c=clamp(min(d+.5,v.y)-max(d-.5,-v.y),0.,1.)*v.w; gl_FragColor=vec4(mix(ink,acc,clamp(v.z,0.,1.))*c,c); }'));
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    const u = {}; ['r', 'ink', 'acc', 'bg'].forEach((n) => { u[n] = gl.getUniformLocation(pr, n); });
    const buf = gl.createBuffer(), ap = gl.getAttribLocation(pr, 'p'), aq = gl.getAttribLocation(pr, 'q');
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(ap); gl.enableVertexAttribArray(aq);
    gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(aq, 4, gl.FLOAT, false, 24, 8);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.SCISSOR_TEST);
    let A = new Float32Array(6 * 60000), n = 0, join = false, dpr = 1, cap = 0, bg = [1, 1, 1], vw = 1, vh = 1;
    const raw = (x, y, e, w, t, a) => { if (n + 6 > A.length) { const B = new Float32Array(A.length * 2); B.set(A); A = B; } A[n] = x; A[n + 1] = y; A[n + 2] = e; A[n + 3] = w; A[n + 4] = t; A[n + 5] = a; n += 6; };
    const vert = (x, y, e, w, t, a) => { if (join) { if (n) { const i = n - 6; raw(A[i], A[i + 1], A[i + 2], A[i + 3], A[i + 4], A[i + 5]); raw(x, y, e, w, t, a); } join = false; } raw(x, y, e, w, t, a); };
    return {
      gl: true,
      size(d, w, h) { dpr = d; vw = w || canvas.width; vh = h || canvas.height; gl.viewport(0, 0, vw, vh); gl.scissor(0, 0, vw, vh); },
      begin(W, H, st) { n = 0; bg = hex(st.bg); gl.uniform3f(u.r, W, H, dpr); gl.uniform3fv(u.ink, hex(st.ink)); gl.uniform3fv(u.acc, hex(st.accent)); gl.uniform3fv(u.bg, bg); },
      curtain(R, a, b) { join = true; for (let i = a; i < b; i++) { vert(R.x[i], R.y[i], 0, 0, -1, 1); vert(R.gx[i], Math.max(R.gy[i], R.y[i]), 0, 0, -1, 1); } },
      /* épaisseur comptée perpendiculairement à la rangée ; c = cosinus de l’écart entre la pente locale et la rangée */
      line(R, n0, n1, nx, ny) {
        join = true;
        for (let i = n0; i < n1; i++) {
          const a = Math.max(n0, i - 1), b = Math.min(n1 - 1, i + 1), tx = R.x[b] - R.x[a], ty = R.y[b] - R.y[a], l = Math.hypot(tx, ty) || 1;
          const c = Math.max(0.16, Math.abs((tx * ny - ty * nx) / l)), w = R.w[i] * c, e = R.w[i] + 1 / c;
          vert(R.x[i] - nx * e, R.y[i] - ny * e, -(w + 1), w, R.t[i], R.a[i]); vert(R.x[i] + nx * e, R.y[i] + ny * e, w + 1, w, R.t[i], R.a[i]);
        }
      },
      end() {
        if (o.alpha) gl.clearColor(0, 0, 0, 0); else gl.clearColor(bg[0], bg[1], bg[2], 1);
        gl.clear(gl.COLOR_BUFFER_BIT); if (!n) return;
        if (n > cap) { cap = A.length; gl.bufferData(gl.ARRAY_BUFFER, cap * 4, gl.DYNAMIC_DRAW); }
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, A.subarray(0, n)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, n / 6);
      },
      lose() { const e = gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); },
      get lost() { return gl.isContextLost(); },
    };
  }

  /* Le contexte partagé. draw(api) trace en pixels CSS dans w × h ; le résultat est posé dans g. Renvoie false si WebGL manque. */
  let cv = null, api = null, tried = false;
  function share(g, w, h, dpr, st, draw) {
    if (!tried) { tried = true; cv = document.createElement('canvas'); api = out(cv, { alpha: true }); if (cv) cv.addEventListener('webglcontextlost', () => { api = null; }); }
    if (!api || api.lost) return false;
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (cv.width < pw || cv.height < ph) { cv.width = Math.max(cv.width, pw); cv.height = Math.max(cv.height, ph); }
    api.size(dpr, pw, ph); api.begin(w, h, st); draw(api); api.end();
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, pw, ph); g.drawImage(cv, 0, cv.height - ph, pw, ph, 0, 0, pw, ph);
    return true;
  }
  return { out, share };
})();
