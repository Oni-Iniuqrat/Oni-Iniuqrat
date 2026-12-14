// Carrera digital: minijuego original en vista cenital con estética Matrix.
// - Carrera.abrir(): partida a pantalla completa (teclado o táctil).
// - Carrera.demo(canvas): bucle animado de la pista que conduce solo, choca y vuelve a empezar.
(function () {
  const W = 160, H = 240, BORDE = 28;
  const CARRILES = [BORDE + 12, BORDE + 47, BORDE + 82], VEL_CARRIL = [1.0, 0.65, 0.3];
  const CAR = [
    '...aaaa...', '..abbbba..', '.aabccbaa.', 'kaabccbaak', 'kaabbbbaak', '.aaddddaa.',
    '.adddddda.', '.aaarraaa.', '.aaarraaa.', '.aaarraaa.', 'kaaarraaak', 'kaabbbbaak',
    '.aabccbaa.', '.aabbbbaa.', '..aaaaaa..', '...e..e...'
  ];
  const PALETAS = {
    oni:    { a: '#5c635f', b: '#2b302d', c: '#3ddc84', d: '#1b1f1d', r: '#e0303a', k: '#0b0d0c', e: '#3ddc84' },
    morado: { a: '#6b3fa0', b: '#3b2260', c: '#c9b6ff', d: '#24163b', r: '#e6e9e7', k: '#0b0d0c', e: '#ff5a5a' },
    crema:  { a: '#d8cdb8', b: '#8f8676', c: '#3a3f3c', d: '#5a5448', r: '#6b3fa0', k: '#0b0d0c', e: '#ff5a5a' },
    rojo:   { a: '#b3262e', b: '#6e161b', c: '#ffd0d0', d: '#3d0c0f', r: '#e6e9e7', k: '#0b0d0c', e: '#ffcf4a' }
  };
  const RIVALES = ['morado', 'crema', 'rojo'];
  const CHARS = 'アイウエオカキクケコ01ONI<>/';
  const sprites = {};
  function preparar() {
    for (const k in PALETAS) {
      if (sprites[k]) continue;
      const c = document.createElement('canvas'); c.width = 10; c.height = 16;
      const x = c.getContext('2d'), pal = PALETAS[k];
      CAR.forEach((fila, y) => [...fila].forEach((ch, i) => { if (ch !== '.') { x.fillStyle = pal[ch]; x.fillRect(i, y, 1, 1); } }));
      sprites[k] = c;
    }
    // Arcoíris: 12 variantes del coche con el tono girando, para animarlo.
    if (!sprites.arco) sprites.arco = [...Array(12)].map((_, i) => {
      const c = document.createElement('canvas'); c.width = 10; c.height = 16;
      const x = c.getContext('2d');
      CAR.forEach((fila, y) => {
        const h = (i * 30 + y * 24) % 360;                    // franjas de colores que se desplazan
        const pal = { a: `hsl(${h} 95% 60%)`, b: `hsl(${h} 85% 42%)`, c: '#ffffff', d: `hsl(${h} 80% 28%)`, r: '#ffffff', k: '#0b0d0c', e: '#ffffff' };
        [...fila].forEach((ch, j) => { if (ch !== '.') { x.fillStyle = pal[ch]; x.fillRect(j, y, 1, 1); } });
      });
      return c;
    });
  }
  const LINEAS = [BORDE + 34, BORDE + 69];                 // líneas punteadas (carriles 2 y 4 a la vista)
  // Puntos donde puede caer una alcantarilla: los 3 carriles y las 2 líneas punteadas (centro, en x).
  const PUNTOS = [CARRILES[0] + 5, LINEAS[0], CARRILES[1] + 5, LINEAS[1], CARRILES[2] + 5];
  const SEG_ALCANTARILLA = 7, SEG_ARCOIRIS = 90, ESCUDO = 600;   // 600 cuadros ≈ 10 s
  const toca = (ax, ay, bx, by) => Math.abs(ax - bx) < 9 && Math.abs(ay - by) < 14;

  // Motor común: estado de la pista y dibujo en un contexto de W×H.
  // Con niveles (partida completa), la velocidad sube a saltos cada SEG_NIVEL segundos.
  const SEG_NIVEL = 15, VEL_BASE = 1.6, VEL_SALTO = 0.5, VEL_MAX = 5.6;
  function motor(alto = H, niveles = false) {
    const m = {
      nivel: 1, segundos: 0, aviso: 0, cuadro: 0,
      jugador: null, rivales: [], vel: 1.6, recorrido: 0, raya: 0, generar: 40, giro: 0, choque: 0,
      lluvia: [...Array(8)].map((_, i) => ({ x: i < 4 ? 3 + i * 6 : W - BORDE + 3 + (i - 4) * 6, y: Math.random() * alto, v: 0.6 + Math.random() })),
      reiniciar() { m.jugador = { x: W / 2 - 5, y: alto - 30 }; m.rivales = []; m.vel = 1.6; m.recorrido = 0; m.raya = 0; m.generar = 40; m.giro = 0; m.choque = 0; m.nivel = 1; m.segundos = 0; m.aviso = 0;
        m.alcantarillas = []; m.chispas = []; m.presencia = PUNTOS.map(() => 0); m.escudo = 0; m.proxAlc = SEG_ALCANTARILLA; m.proxArco = SEG_ARCOIRIS; m.motivo = ''; },
      avanzar(dt, enMarcha) {
        for (const g of m.lluvia) { g.y += g.v * dt * (enMarcha ? 1 + m.vel / 2 : 0.6); if (g.y > alto + 8) g.y = -4; }
        m.cuadro += dt;
        for (const c of m.chispas) c.t -= dt;
        m.chispas = m.chispas.filter(c => c.t > 0);
        if (!enMarcha) return false;
        if (niveles) {
          m.segundos += dt / 60;
          const n = 1 + Math.floor(m.segundos / SEG_NIVEL);
          if (n > m.nivel) { m.nivel = n; m.aviso = 90; }
          const meta = Math.min(VEL_MAX, VEL_BASE + (m.nivel - 1) * VEL_SALTO);
          m.vel = Math.min(meta, m.vel + 0.02 * dt);         // acelera en ~1 s hasta la velocidad del nivel
        } else m.vel = Math.min(5, m.vel + 0.0009 * dt);
        if (m.aviso > 0) m.aviso = Math.max(0, m.aviso - dt);
        m.recorrido += m.vel * dt * 0.5; m.raya += m.vel * dt;
        const minX = niveles ? BORDE + 1 : BORDE + 2, maxX = niveles ? W - BORDE - 11 : W - BORDE - 12;
        m.jugador.x = Math.max(minX, Math.min(maxX, m.jugador.x + m.giro * (1.4 + m.vel * 0.25) * dt));
        m.generar -= m.vel * dt;
        if (m.generar <= 0) {
          // Solo aparece un rival si queda al menos otro carril libre arriba: nunca hay muros imposibles.
          // Una alcantarilla en un carril también lo ocupa: nunca hay muros imposibles.
          const libres = [0, 1, 2].filter(c => !m.rivales.some(r => r.c === c && r.y < 40) && !m.alcantarillas.some(a => a.c === c && a.y < 40));
          if (libres.length >= 2) {
            const c = libres[(Math.random() * libres.length) | 0];
            m.rivales.push({ c, x: CARRILES[c] - 2 + Math.random() * 4, y: -18, v: VEL_CARRIL[c], p: RIVALES[(Math.random() * RIVALES.length) | 0] });
          }
          m.generar = 34 + Math.random() * 40 - m.vel * 3;
        }
        if (niveles) {
          // Memoria de los últimos ~7 s: dónde se queda más el coche (carril o línea punteada).
          const cx = m.jugador.x + 5, olvido = Math.max(0, 1 - dt / 420);
          let cerca = 0;
          PUNTOS.forEach((p, i) => { m.presencia[i] *= olvido; if (Math.abs(p - cx) < Math.abs(PUNTOS[cerca] - cx)) cerca = i; });
          m.presencia[cerca] += dt;
          if (m.segundos >= m.proxAlc) {                       // la alcantarilla cae donde más se queda el coche
            const i = m.presencia.indexOf(Math.max(...m.presencia));
            m.alcantarillas.push({ x: PUNTOS[i] - 5, y: -10, c: i % 2 === 0 ? i / 2 : -1 });
            m.proxAlc += SEG_ALCANTARILLA;
          }
          if (m.segundos >= m.proxArco) {                      // coche arcoíris en un carril libre
            const libres = [0, 1, 2].filter(c => !m.rivales.some(r => r.c === c && r.y < 40) && !m.alcantarillas.some(a => a.c === c && a.y < 40));
            if (libres.length) {
              const c = libres[(Math.random() * libres.length) | 0];
              m.rivales.push({ c, x: CARRILES[c], y: -18, v: VEL_CARRIL[c], arco: true });
              m.proxArco += SEG_ARCOIRIS;
            }
          }
          if (m.escudo > 0) m.escudo = Math.max(0, m.escudo - dt);
          for (const a of m.alcantarillas) a.y += m.vel * dt;
          m.alcantarillas = m.alcantarillas.filter(a => a.y < alto + 12);
        }
        for (const r of m.rivales) r.y += (m.vel - r.v) * dt;
        m.rivales = m.rivales.filter(r => r.y < alto + 20);
        const j = m.jugador;
        if (niveles) {
          // Bordes y alcantarillas chocan siempre, aunque el coche sea arcoíris.
          if (j.x <= BORDE + 1 || j.x >= W - BORDE - 11) { m.motivo = 'borde'; return true; }
          if (m.alcantarillas.some(a => Math.abs(a.x + 5 - (j.x + 5)) < 9 && Math.abs(a.y + 4 - (j.y + 8)) < 11)) { m.motivo = 'alcantarilla'; return true; }
        }
        for (const r of m.rivales.filter(r => toca(r.x, r.y, j.x, j.y))) {
          if (r.arco) { m.escudo = ESCUDO; m.aviso = 0; }
          else if (m.escudo > 0) m.chispas.push({ x: r.x + 5, y: r.y + 8, t: 24 });   // lo aparta de un golpe
          else { m.motivo = 'auto'; return true; }
          r.fuera = true;
        }
        m.rivales = m.rivales.filter(r => !r.fuera);
        return false;
      },
      dibujar(ctx) {
        ctx.fillStyle = '#0b0d0c'; ctx.fillRect(0, 0, W, alto);
        ctx.fillStyle = '#151917'; ctx.fillRect(BORDE, 0, W - BORDE * 2, alto);
        ctx.fillStyle = '#3ddc84'; ctx.fillRect(BORDE, 0, 1, alto); ctx.fillRect(W - BORDE - 1, 0, 1, alto);
        ctx.fillStyle = '#2a302c';
        for (const lx of [BORDE + 34, BORDE + 69]) for (let y = (m.raya % 16) - 16; y < alto; y += 16) ctx.fillRect(lx, y, 1, 8);
        ctx.font = '6px monospace';
        for (const g of m.lluvia) {
          ctx.fillStyle = 'rgba(61,220,132,.8)'; ctx.fillText(CHARS[(g.y | 0) % CHARS.length], g.x, g.y);
          ctx.fillStyle = 'rgba(61,220,132,.3)'; ctx.fillText(CHARS[((g.y | 0) + 3) % CHARS.length], g.x, g.y - 7);
        }
        for (const a of m.alcantarillas) {
          const x = Math.round(a.x), y = Math.round(a.y);
          ctx.fillStyle = '#7d8580'; ctx.fillRect(x + 2, y, 6, 8); ctx.fillRect(x, y + 2, 10, 4); ctx.fillRect(x + 1, y + 1, 8, 6);
          ctx.fillStyle = '#000000'; ctx.fillRect(x + 2, y + 2, 6, 4); ctx.fillRect(x + 3, y + 1, 4, 6);
          ctx.fillStyle = '#3a403c'; ctx.fillRect(x + 2, y + 3, 6, 1); ctx.fillRect(x + 4, y + 1, 1, 6);
        }
        const arco = () => sprites.arco[((m.cuadro / 4) | 0) % sprites.arco.length];
        for (const r of m.rivales) ctx.drawImage(r.arco ? arco() : sprites[r.p], Math.round(r.x), Math.round(r.y));
        for (const c of m.chispas) {
          ctx.fillStyle = c.t % 6 < 3 ? '#ffcf4a' : '#ffffff';
          const d = (24 - c.t) / 2;
          for (let i = 0; i < 6; i++) { const ang = i * Math.PI / 3; ctx.fillRect(Math.round(c.x + Math.cos(ang) * d), Math.round(c.y + Math.sin(ang) * d), 2, 2); }
        }
        if (m.jugador) {
          const parpadea = m.escudo > 0 && m.escudo < 120 && ((m.cuadro / 5) | 0) % 2;
          ctx.drawImage(m.escudo > 0 && !parpadea ? arco() : sprites.oni, Math.round(m.jugador.x), Math.round(m.jugador.y));
        }
        if (m.escudo > 0 && !m.choque) {
          ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center';
          ctx.fillStyle = `hsl(${(m.cuadro * 6) % 360} 90% 65%)`;
          ctx.fillText(`ARCOÍRIS ${Math.ceil(m.escudo / 60)}`, W / 2, 14); ctx.textAlign = 'start';
        }
        if (m.aviso > 0 && !m.choque) {
          ctx.globalAlpha = Math.min(1, m.aviso / 20);
          ctx.fillStyle = 'rgba(11,13,12,.85)'; ctx.fillRect(BORDE + 6, 52, W - BORDE * 2 - 12, 30);
          ctx.fillStyle = '#3ddc84'; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center';
          ctx.fillText(`NIVEL ${m.nivel}`, W / 2, 65); ctx.font = '7px monospace'; ctx.fillText('¡más velocidad!', W / 2, 76);
          ctx.textAlign = 'start'; ctx.globalAlpha = 1;
        }
        if (m.choque > 0) {
          ctx.fillStyle = `rgba(224,48,58,${Math.min(0.55, m.choque / 40)})`; ctx.fillRect(0, 0, W, alto);
          ctx.fillStyle = '#ffcf4a';
          const cx = m.jugador.x + 5, cy = m.jugador.y + 2;
          for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, d = 6 + (40 - m.choque) / 3; ctx.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d), 2, 2); }
        }
      }
    };
    m.reiniciar();
    return m;
  }

  // ---------- Partida ----------
  let abierto = null;
  function abrir() {
    if (abierto) return;
    preparar();
    let record = 0;
    try { record = +localStorage.getItem('oni-carrera-record') || 0; } catch (e) {}
    const capa = document.createElement('div');
    capa.className = 'juego';
    capa.setAttribute('role', 'dialog');
    capa.setAttribute('aria-modal', 'true');
    capa.setAttribute('aria-label', 'Carrera digital');
    capa.innerHTML = `
      <div class="j-hud"><span>Carrera digital</span><span class="j-nivel">Nivel 1</span><span class="j-dist">0 m</span><span class="j-rec">Récord ${record} m</span>
        <button type="button" class="ico" data-a="salir" aria-label="Salir" data-tip="Salir (Esc)">${ICONOS.cerrar}</button></div>
      <div class="j-pista"><canvas width="${W}" height="${H}" aria-label="Pista de carreras"></canvas>
        <p class="j-msg" aria-live="polite"></p></div>
      <div class="j-tactil" aria-hidden="true"><button type="button" data-d="-1">${ICONOS.anterior}</button><button type="button" data-d="1">${ICONOS.siguiente}</button></div>`;
    document.body.appendChild(capa);
    document.body.classList.add('jugando');
    const ctx = capa.querySelector('canvas').getContext('2d');
    const msg = capa.querySelector('.j-msg'), dist = capa.querySelector('.j-dist'), rec = capa.querySelector('.j-rec'), niv = capa.querySelector('.j-nivel');
    const m = motor(H, true);
    let estado = 'listo', ultimoT = 0, raf = 0;
    const mensaje = t => { msg.textContent = t; msg.hidden = !t; };

    function paso(t) {
      raf = requestAnimationFrame(paso);
      const dt = Math.min(2, (t - (ultimoT || t)) / 16.7); ultimoT = t;
      if (m.choque > 0) m.choque = Math.max(0, m.choque - dt);
      if (m.avanzar(dt, estado === 'jugando')) fin();
      if (estado === 'jugando') { dist.textContent = `${m.recorrido | 0} m`; niv.textContent = `Nivel ${m.nivel}`; }
      m.dibujar(ctx);
    }
    function empezar() { m.reiniciar(); estado = 'jugando'; mensaje(''); }
    function fin() {
      estado = 'fin'; m.choque = 40;
      const d = m.recorrido | 0;
      if (d > record) { record = d; try { localStorage.setItem('oni-carrera-record', d); } catch (e) {} rec.textContent = `Récord ${d} m`; }
      const causa = { borde: 'Te saliste de la pista', alcantarilla: 'Caíste en una alcantarilla' }[m.motivo] || 'Choque';
      mensaje(`${causa} a ${d} m (nivel ${m.nivel}). Espacio o toca la pista para reintentar.`);
    }
    function pausar(v) {
      if (v && estado === 'jugando') { estado = 'pausa'; mensaje('Pausa. Pulsa P o toca la pista para seguir.'); }
      else if (!v && estado === 'pausa') { estado = 'jugando'; mensaje(''); }
    }
    function teclas(e) {
      const k = e.key;
      if (k === 'Escape') { e.preventDefault(); cerrar(); return; }
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') { m.giro = -1; e.preventDefault(); }
      else if (k === 'ArrowRight' || k === 'd' || k === 'D') { m.giro = 1; e.preventDefault(); }
      else if (k === ' ' || k === 'Enter') { e.preventDefault(); if (estado === 'listo' || estado === 'fin') empezar(); else if (estado === 'pausa') pausar(false); }
      else if (k === 'p' || k === 'P') pausar(estado === 'jugando');
    }
    function soltar(e) {
      if ((['ArrowLeft', 'a', 'A'].includes(e.key) && m.giro < 0) || (['ArrowRight', 'd', 'D'].includes(e.key) && m.giro > 0)) m.giro = 0;
    }
    const oculto = () => document.hidden && pausar(true);
    capa.addEventListener('click', e => {
      if (e.target.closest('[data-a=salir]')) cerrar();
      else if (e.target.closest('.j-pista')) { if (estado === 'listo' || estado === 'fin') empezar(); else if (estado === 'pausa') pausar(false); }
    });
    for (const b of capa.querySelectorAll('.j-tactil button')) {
      const d = +b.dataset.d;
      b.addEventListener('pointerdown', e => { e.preventDefault(); m.giro = d; if (estado === 'listo' || estado === 'fin') empezar(); });
      for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { if (m.giro === d) m.giro = 0; });
    }
    function cerrar() {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', teclas);
      document.removeEventListener('keyup', soltar);
      document.removeEventListener('visibilitychange', oculto);
      capa.remove();
      document.body.classList.remove('jugando');
      abierto = null;
      window.Carrera._alCerrar && window.Carrera._alCerrar();
    }
    document.addEventListener('keydown', teclas);
    document.addEventListener('keyup', soltar);
    document.addEventListener('visibilitychange', oculto);
    mensaje('Esquiva el tráfico, los bordes y las alcantarillas. El coche arcoíris te protege. ← → para moverte, Espacio para empezar.');
    raf = requestAnimationFrame(paso);
    capa.querySelector('[data-a=salir]').focus({ preventScroll: true });
    abierto = { cerrar };
  }

  // ---------- Bucle animado (demo) ----------
  // Dibuja la pista girada en horizontal sobre un lienzo apaisado. Conduce solo,
  // esquiva unos segundos, choca, muestra el choque y vuelve a empezar.
  function demo(lienzo) {
    preparar();
    const LARGO = 560;                                        // pista más larga para una franja apaisada
    const fuera = document.createElement('canvas'); fuera.width = W; fuera.height = LARGO;
    const fctx = fuera.getContext('2d');
    const ctx = lienzo.getContext('2d');
    lienzo.width = LARGO; lienzo.height = W - BORDE * 2 + 8;  // solo la calzada, sin arcenes completos
    ctx.imageSmoothingEnabled = false;
    const m = motor(LARGO);
    let raf = 0, ultimoT = 0, activo = false, tiempo = 0, objetivo = 1, estado = 'conduce', espera = 0;
    const duracion = () => 600 + Math.random() * 300;       // ~10–15 s antes de chocar
    let limite = duracion();

    // Control manual: teclas ↑ ↓ o arrastrar. Tras 3 s sin tocar, vuelve el piloto automático.
    let manual = 0, destino = null;
    function piloto() {
      if (manual > 0) {
        manual -= 1; tiempo = 0;
        if (destino !== null) { const dx = destino - m.jugador.x; m.giro = Math.abs(dx) < 1.5 ? 0 : Math.sign(dx); }
        return;
      }
      // Elige el carril con el rival más lejano por delante; al llegar el límite deja de esquivar.
      if (tiempo > limite) { const r = m.rivales.find(r => r.y < m.jugador.y && r.y > m.jugador.y - 120); if (r) objetivo = r.c; }
      else {
        let mejor = objetivo, dist = -1;
        for (let c = 0; c < 3; c++) {
          const d = Math.min(...m.rivales.filter(r => r.c === c && r.y < m.jugador.y + 14).map(r => m.jugador.y - r.y), 999);
          if (d > dist + 20) { dist = d; mejor = c; }
        }
        objetivo = mejor;
      }
      const dx = CARRILES[objetivo] - m.jugador.x;
      m.giro = Math.abs(dx) < 1.5 ? 0 : Math.sign(dx);
    }
    function pintar() {
      m.dibujar(fctx);
      ctx.save();
      ctx.translate(lienzo.width, 0); ctx.rotate(Math.PI / 2);   // la pista avanza de izquierda a derecha
      ctx.drawImage(fuera, -(BORDE - 4), 0);
      ctx.restore();
    }
    function paso(t) {
      raf = requestAnimationFrame(paso);
      const dt = Math.min(2, (t - (ultimoT || t)) / 16.7); ultimoT = t;
      if (estado === 'conduce') {
        tiempo += dt; piloto();
        if (m.avanzar(dt, true)) { estado = 'choque'; m.choque = 40; espera = 70; }
      } else {
        m.avanzar(dt, false);
        m.choque = Math.max(0, m.choque - dt);
        if ((espera -= dt) <= 0) { m.reiniciar(); tiempo = 0; limite = duracion(); estado = 'conduce'; manual = 0; destino = null; }
      }
      pintar();
    }
    m.avanzar(1, true); pintar();
    const OFFSET = BORDE - 4;
    return {
      // dir: -1 arriba, 1 abajo, 0 soltar (en pantalla la pista va de izquierda a derecha)
      girar(dir) { manual = 180; destino = null; m.giro = dir; if (!dir) manual = 180; },
      // yCanvas: posición vertical en píxeles del lienzo; el coche la sigue
      apuntar(yCanvas) { manual = 180; destino = Math.max(BORDE + 2, Math.min(W - BORDE - 12, yCanvas + OFFSET - 5)); },
      activar(v) {
        if (v === activo) return; activo = v;
        if (v) { ultimoT = 0; raf = requestAnimationFrame(paso); } else { cancelAnimationFrame(raf); raf = 0; }
      }
    };
  }

  window.Carrera = { abrir, demo, motor };   // motor: expuesto para pruebas
})();
