// Minijuego original: carrera retro en vista cenital con estética Matrix.
// Se abre desde el easter egg. Teclado (← → / A D, Espacio, P, Esc) o táctil.
(function () {
  const W = 160, H = 240;              // resolución interna (pixel art)
  const BORDE = 28;                    // ancho de cada arcén con lluvia digital
  const CAR = [                        // 10×16; letras = colores de la paleta
    '...aaaa...',
    '..abbbba..',
    '.aabccbaa.',
    'kaabccbaak',
    'kaabbbbaak',
    '.aaddddaa.',
    '.adddddda.',
    '.aaarraaa.',
    '.aaarraaa.',
    '.aaarraaa.',
    'kaaarraaak',
    'kaabbbbaak',
    '.aabccbaa.',
    '.aabbbbaa.',
    '..aaaaaa..',
    '...e..e...'
  ];
  const PALETAS = {
    oni:   { a: '#5c635f', b: '#2b302d', c: '#3ddc84', d: '#1b1f1d', r: '#e0303a', k: '#0b0d0c', e: '#3ddc84' },
    morado:{ a: '#6b3fa0', b: '#3b2260', c: '#c9b6ff', d: '#24163b', r: '#e6e9e7', k: '#0b0d0c', e: '#ff5a5a' },
    crema: { a: '#d8cdb8', b: '#8f8676', c: '#3a3f3c', d: '#5a5448', r: '#6b3fa0', k: '#0b0d0c', e: '#ff5a5a' },
    rojo:  { a: '#b3262e', b: '#6e161b', c: '#ffd0d0', d: '#3d0c0f', r: '#e6e9e7', k: '#0b0d0c', e: '#ffcf4a' }
  };
  const RIVALES = ['morado', 'crema', 'rojo'];
  const sprites = {};

  function hacerSprite(pal) {
    const c = document.createElement('canvas'); c.width = 10; c.height = 16;
    const x = c.getContext('2d');
    CAR.forEach((fila, y) => [...fila].forEach((ch, i) => { if (ch !== '.') { x.fillStyle = pal[ch]; x.fillRect(i, y, 1, 1); } }));
    return c;
  }

  let abierto = null;

  function abrir() {
    if (abierto) return;
    for (const k in PALETAS) sprites[k] ||= hacerSprite(PALETAS[k]);
    let record = 0;
    try { record = +localStorage.getItem('oni-carrera-record') || 0; } catch (e) {}

    const capa = document.createElement('div');
    capa.className = 'juego';
    capa.setAttribute('role', 'dialog');
    capa.setAttribute('aria-modal', 'true');
    capa.setAttribute('aria-label', 'Carrera digital');
    capa.innerHTML = `
      <div class="j-hud"><span>Carrera digital</span><span class="j-dist">0 m</span><span class="j-rec">Récord ${record} m</span>
        <button type="button" class="ico" data-a="salir" aria-label="Salir" data-tip="Salir (Esc)">${ICONOS.cerrar}</button></div>
      <div class="j-pista"><canvas width="${W}" height="${H}" aria-label="Pista de carreras"></canvas>
        <p class="j-msg" aria-live="polite"></p></div>
      <div class="j-tactil" aria-hidden="true"><button type="button" data-d="-1">${ICONOS.anterior}</button><button type="button" data-d="1">${ICONOS.siguiente}</button></div>`;
    document.body.appendChild(capa);
    document.body.classList.add('jugando');
    const cv = capa.querySelector('canvas'), ctx = cv.getContext('2d');
    const msg = capa.querySelector('.j-msg'), dist = capa.querySelector('.j-dist'), rec = capa.querySelector('.j-rec');
    ctx.imageSmoothingEnabled = false;

    const chars = 'アイウエオカキクケコ01ONI<>/';
    const lluvia = [...Array(8)].map((_, i) => ({ x: i < 4 ? 3 + i * 6 : W - BORDE + 3 + (i - 4) * 6, y: Math.random() * H, v: 0.6 + Math.random() }));
    let estado = 'listo', jugador, rivales, vel, recorrido, raya, giro = 0, ultimoT = 0, raf = 0, generar = 0;

    function reiniciar() {
      jugador = { x: W / 2 - 5, y: H - 30 };
      rivales = []; vel = 1.6; recorrido = 0; raya = 0; generar = 40;
    }
    function mensaje(t) { msg.textContent = t; msg.hidden = !t; }

    function pintarCoche(spr, x, y) { ctx.drawImage(spr, Math.round(x), Math.round(y)); }

    function dibujar() {
      ctx.fillStyle = '#0b0d0c'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#151917'; ctx.fillRect(BORDE, 0, W - BORDE * 2, H);
      ctx.fillStyle = '#3ddc84'; ctx.fillRect(BORDE, 0, 1, H); ctx.fillRect(W - BORDE - 1, 0, 1, H);
      ctx.fillStyle = '#2a302c';
      for (const lx of [BORDE + 34, BORDE + 69]) for (let y = (raya % 16) - 16; y < H; y += 16) ctx.fillRect(lx, y, 1, 8);
      ctx.font = '6px monospace';
      for (const g of lluvia) {
        ctx.fillStyle = 'rgba(61,220,132,.8)'; ctx.fillText(chars[(g.y | 0) % chars.length], g.x, g.y);
        ctx.fillStyle = 'rgba(61,220,132,.3)'; ctx.fillText(chars[((g.y | 0) + 3) % chars.length], g.x, g.y - 7);
      }
      for (const r of rivales) pintarCoche(sprites[r.p], r.x, r.y);
      if (jugador) pintarCoche(sprites.oni, jugador.x, jugador.y);
    }

    function paso(t) {
      raf = requestAnimationFrame(paso);
      const dt = Math.min(2, (t - (ultimoT || t)) / 16.7); ultimoT = t;
      for (const g of lluvia) { g.y += g.v * dt * (estado === 'jugando' ? 1 + vel / 2 : 0.6); if (g.y > H + 8) g.y = -4; }
      if (estado === 'jugando') {
        vel = Math.min(5, vel + 0.0009 * dt);
        recorrido += vel * dt * 0.5; raya += vel * dt;
        jugador.x = Math.max(BORDE + 2, Math.min(W - BORDE - 12, jugador.x + giro * (1.4 + vel * 0.25) * dt));
        generar -= vel * dt;
        if (generar <= 0) {
          // Cada carril tiene su propia velocidad: los rivales de un carril nunca se alcanzan entre sí.
          const carriles = [BORDE + 12, BORDE + 47, BORDE + 82], velCarril = [1.0, 0.65, 0.3];
          // Solo aparece un rival si, tras ponerlo, queda al menos un carril libre arriba: nunca hay muros imposibles.
          const libres = [0, 1, 2].filter(c => !rivales.some(r => r.c === c && r.y < 40));
          if (libres.length >= 2) {
            const c = libres[(Math.random() * libres.length) | 0];
            rivales.push({ c, x: carriles[c] - 2 + Math.random() * 4, y: -18, v: velCarril[c], p: RIVALES[(Math.random() * RIVALES.length) | 0] });
          }
          generar = 34 + Math.random() * 40 - vel * 3;
        }
        for (const r of rivales) r.y += (vel - r.v) * dt;
        rivales = rivales.filter(r => r.y < H + 20);
        for (const r of rivales) {
          if (Math.abs(r.x - jugador.x) < 9 && Math.abs(r.y - jugador.y) < 14) { fin(); break; }
        }
        dist.textContent = `${recorrido | 0} m`;
      }
      dibujar();
    }

    function empezar() { reiniciar(); estado = 'jugando'; mensaje(''); }
    function fin() {
      estado = 'fin';
      const m = recorrido | 0;
      if (m > record) { record = m; try { localStorage.setItem('oni-carrera-record', m); } catch (e) {} rec.textContent = `Récord ${m} m`; }
      mensaje(`Choque a ${m} m. Espacio o toca la pista para reintentar.`);
    }
    function pausar(v) {
      if (v && estado === 'jugando') { estado = 'pausa'; mensaje('Pausa. Pulsa P o toca la pista para seguir.'); }
      else if (!v && estado === 'pausa') { estado = 'jugando'; mensaje(''); }
    }

    function teclas(e) {
      const k = e.key;
      if (k === 'Escape') { e.preventDefault(); cerrar(); return; }
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') { giro = -1; e.preventDefault(); }
      else if (k === 'ArrowRight' || k === 'd' || k === 'D') { giro = 1; e.preventDefault(); }
      else if (k === ' ' || k === 'Enter') { e.preventDefault(); if (estado === 'listo' || estado === 'fin') empezar(); else if (estado === 'pausa') pausar(false); }
      else if (k === 'p' || k === 'P') pausar(estado === 'jugando');
    }
    function soltar(e) {
      if ((['ArrowLeft', 'a', 'A'].includes(e.key) && giro < 0) || (['ArrowRight', 'd', 'D'].includes(e.key) && giro > 0)) giro = 0;
    }
    const oculto = () => document.hidden && pausar(true);

    capa.addEventListener('click', e => {
      if (e.target.closest('[data-a=salir]')) cerrar();
      else if (e.target.closest('.j-pista')) {
        if (estado === 'listo' || estado === 'fin') empezar(); else if (estado === 'pausa') pausar(false);
      }
    });
    for (const b of capa.querySelectorAll('.j-tactil button')) {
      const d = +b.dataset.d;
      b.addEventListener('pointerdown', e => { e.preventDefault(); giro = d; if (estado === 'listo' || estado === 'fin') empezar(); });
      for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { if (giro === d) giro = 0; });
    }

    function cerrar() {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', teclas);
      document.removeEventListener('keyup', soltar);
      document.removeEventListener('visibilitychange', oculto);
      capa.remove();
      document.body.classList.remove('jugando');
      abierto = null;
    }

    document.addEventListener('keydown', teclas);
    document.addEventListener('keyup', soltar);
    document.addEventListener('visibilitychange', oculto);
    reiniciar();
    mensaje('Esquiva el tráfico. ← → para moverte, Espacio para empezar.');
    raf = requestAnimationFrame(paso);
    capa.querySelector('[data-a=salir]').focus({ preventScroll: true });
    abierto = { cerrar };
  }

  window.Carrera = { abrir };
})();
