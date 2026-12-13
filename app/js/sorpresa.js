// Easter egg: Oni asoma brevemente por una esquina. Nunca bloquea la lectura ni la navegación.
(function () {
  const { esc } = window.MD;
  let cfg = null, activo = true, ultimo = 0, nodo = null, timer = 0, buffer = '';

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

  function aparecer(forzado) {
    if (!cfg || !activo || document.body.classList.contains('presentando')) return;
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
      ultimo = Date.now();
      document.addEventListener('keydown', teclas);
      return true;
    },
    activar(v) { activo = v; if (!v) quitar(); },
    alNavegar() {
      if (cfg && Math.random() < (cfg.probabilidad_al_navegar ?? 0.2)) setTimeout(() => aparecer(false), 1200);
    },
    aparecer
  };
})();
