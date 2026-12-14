// Easter egg: Oni asoma brevemente por una esquina. Nunca bloquea la lectura ni la navegación.
(function () {
  const { esc } = window.MD;
  let cfg = null, activo = true, codigoOk = true, ultimo = 0, nodo = null, timer = 0, buffer = '', reloj = 0;

  function quitar() { clearTimeout(timer); if (nodo) nodo.remove(); nodo = null; }

  function mostrarSecreto() {
    const s = cfg.secreto || {};
    nodo.classList.add('abierto');
    nodo.querySelector('.bocadillo').innerHTML =
      `<strong>${esc(s.titulo || '¡Encontrado!')}</strong><span>${esc(s.texto || '')}</span>` +
      (window.Carrera ? `<button type="button" class="jugar">Jugar a Carrera digital</button>` : '') +
      `<button type="button" class="ico cerrar-s" aria-label="Cerrar" data-tip="Cerrar">${ICONOS.cerrar}</button>`;
    clearTimeout(timer);
    timer = setTimeout(quitar, 9000);
    nodo.querySelector('.cerrar-s').focus({ preventScroll: true });
  }

  // Aparición espontánea: la primera a los ~25 s y luego cada 60–120 s, en cualquier página.
  function programar(seg) {
    clearTimeout(reloj);
    if (!cfg) return;
    const [a, b] = cfg.intervalo_segundos || [60, 120];
    reloj = setTimeout(() => {
      if (!document.hidden && !document.body.classList.contains('jugando')) aparecer(false);
      programar();
    }, (seg ?? a + Math.random() * (b - a)) * 1000);
  }

  // forzado (código «oni»): funciona aunque las animaciones estén pausadas; solo lo impide apagar las sorpresas.
  function aparecer(forzado) {
    if (!cfg || document.body.classList.contains('presentando')) return;
    if (forzado ? !codigoOk : !activo) return;
    if (!forzado && Date.now() - ultimo < (cfg.espera_minima_segundos ?? 90) * 1000) return;
    ultimo = Date.now();
    quitar();
    const frases = cfg.frases?.length ? cfg.frases : ['¡Oni!'];
    const frase = frases[(Math.random() * frases.length) | 0];
    const posiciones = ['abajo der', 'abajo izq', 'arriba der', 'arriba izq', 'centro der', 'centro izq'];
    nodo = document.createElement('div');
    nodo.className = 'sorpresa ' + posiciones[(Math.random() * posiciones.length) | 0];
    nodo.setAttribute('role', 'status');
    nodo.innerHTML = `
      <div class="bocadillo">${esc(frase)}</div>
      <button type="button" class="asoma" aria-label="Oni asoma. Pulsa para jugar a Carrera digital" data-tip="¿Jugamos?">
        <img src="${esc(cfg.sprite || 'assets/animaciones/oni-pixel.png')}" alt="" width="56" height="56">
      </button>`;
    document.body.appendChild(nodo);
    nodo.addEventListener('click', e => {
      if (e.target.closest('.cerrar-s')) quitar();
      else if (e.target.closest('.jugar')) { quitar(); window.Carrera.abrir(); }
      else if (e.target.closest('.asoma')) { if (window.Carrera) { quitar(); window.Carrera.abrir(); } else mostrarSecreto(); }
    });
    timer = setTimeout(quitar, 2600);
  }

  function teclas(e) {
    if (e.key === 'Escape' && nodo) { quitar(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
    if (e.target.closest && e.target.closest('input, textarea, [contenteditable]')) return;
    if (document.body.classList.contains('jugando')) return;
    const codigo = (cfg?.codigo_secreto || '').toLowerCase();
    const juego = (cfg?.codigo_juego || '').toLowerCase();
    buffer = (buffer + e.key.toLowerCase()).slice(-12);
    if (juego && window.Carrera && buffer.endsWith(juego) && !document.body.classList.contains('presentando')) { buffer = ''; quitar(); window.Carrera.abrir(); }
    else if (codigo && buffer.endsWith(codigo)) { buffer = ''; aparecer(true); }
  }

  window.Sorpresa = {
    iniciar(config, encendido) {
      cfg = config.easter_eggs || null;
      if (!cfg || cfg.activo === false) { cfg = null; return false; }
      activo = encendido;
      ultimo = 0;
      document.addEventListener('keydown', teclas);
      programar(cfg.primera_aparicion_segundos ?? 25);
      return true;
    },
    // v: apariciones espontáneas (sorpresas y animaciones activas); codigo: el código «oni» (sorpresas activas)
    activar(v, codigo = v) { activo = v; codigoOk = codigo; if (!codigo) quitar(); else if (!v && nodo && !nodo.classList.contains('abierto')) quitar(); },
    alNavegar() {
      if (cfg && Math.random() < (cfg.probabilidad_al_navegar ?? 0.2)) setTimeout(() => aparecer(false), 1200);
    },
    aparecer
  };
})();
