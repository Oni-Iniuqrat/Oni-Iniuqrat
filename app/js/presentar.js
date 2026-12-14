// Modo presentar: diapositivas 16:9 generadas desde los mismos .md que el modo explorar.
(function () {
  const { render, esc } = window.MD;

  // Divide un .md en diapositivas: una por cada "##". Omite las partes vacías.
  function trocear(cuerpo, tituloSeccion) {
    const limpio = cuerpo.replace(/<!--[\s\S]*?-->/g, '');
    const partes = limpio.split(/^(?=##\s)/m);
    const res = [];
    partes.forEach((p, i) => {
      let titulo = tituloSeccion, resto = p;
      const h = p.match(/^#{1,2}\s+(.*)$/m);
      if (i === 0) {
        const h1 = p.match(/^#\s+(.*)$/m);
        if (h1) { titulo = h1[1]; resto = p.replace(h1[0], ''); }
      } else if (h) { titulo = h[1]; resto = p.replace(h[0], ''); }
      if (resto.trim()) res.push({ kicker: tituloSeccion, titulo, html: render(resto) });
    });
    if (!res.length) res.push({ kicker: tituloSeccion, titulo: tituloSeccion, html: '<p class="vacio">En construcción.</p>' });
    return res;
  }

  async function construir(ctx) {
    const { config, texto, fuente } = ctx;
    let def = { titulo: 'Presentación', diapositivas: [{ tipo: 'portada' }].concat(ctx.secciones.map(s => ({ seccion: s.id }))) };
    if (config.presentacion_principal) {
      try { def = JSON.parse(await texto(config.presentacion_principal)); } catch (e) { console.error(e); }
    }
    const todas = config.secciones || [];
    const lista = [];
    for (const d of def.diapositivas || []) {
      if (d.tipo === 'portada') lista.push({ tipo: 'portada' });
      else if (d.tipo === 'cierre') lista.push({ tipo: 'cierre', texto: d.texto || '' });
      else if (d.seccion) {
        const s = todas.find(x => x.id === d.seccion);
        if (!s || !s.visible) continue;
        try {
          const f = await fuente(s);
          if (f.cuerpo !== undefined) lista.push(...trocear(f.cuerpo, s.titulo));
          else if (f.json && s.id === 'github' && window.Estadisticas) lista.push({ kicker: s.titulo, titulo: s.titulo, html: Estadisticas.html(f.json, true) });
          else lista.push({ kicker: s.titulo, titulo: s.titulo, html: '<p class="vacio">En construcción.</p>' });
        } catch (e) { console.error(e); }
      }
    }
    return { titulo: def.titulo || 'Presentación', lista };
  }

  function htmlDiapo(d, ctx) {
    if (d.tipo === 'portada') return `
      <div class="d-portada">
        <div class="avatar"><img src="assets/avatar/avatar-base.webp" alt="Avatar de ${esc(ctx.nombre)}"><div class="tinte"></div></div>
        <div><h1><span>&gt;</span> ${esc(ctx.nombre)}</h1>${ctx.lema ? `<p class="lema">${esc(ctx.lema)}</p>` : ''}</div>
      </div>`;
    if (d.tipo === 'cierre') return `
      <div class="d-cierre"><h1><span>&gt;</span> ${esc(ctx.nombre)}</h1><p>${esc(d.texto)}</p></div>`;
    return `<p class="kicker">${esc(d.kicker)}</p><h2>${esc(d.titulo)}</h2><div class="d-cuerpo">${d.html}</div>`;
  }

  let abierto = null;

  async function abrir(ctx) {
    if (abierto) return;
    const { titulo, lista } = await construir(ctx);
    if (!lista.length) return;
    const capa = document.createElement('div');
    capa.className = 'presentar';
    capa.setAttribute('role', 'dialog');
    capa.setAttribute('aria-modal', 'true');
    capa.setAttribute('aria-label', titulo);
    capa.innerHTML = `
      <div class="escenario"><section class="diapo" aria-live="polite"></section></div>
      <div class="controles">
        <button type="button" class="ico" data-a="ant" aria-label="Anterior" data-tip="Anterior (←)">${ICONOS.anterior}</button>
        <span class="contador" aria-live="polite"></span>
        <button type="button" class="ico" data-a="sig" aria-label="Siguiente" data-tip="Siguiente (→)">${ICONOS.siguiente}</button>
        <div class="progreso" aria-hidden="true"><i></i></div>
        <button type="button" class="ico" data-a="full" aria-label="Pantalla completa" data-tip="Pantalla completa">${ICONOS.expandir}</button>
        <button type="button" class="ico" data-a="salir" aria-label="Salir" data-tip="Salir (Esc)">${ICONOS.cerrar}</button>
      </div>`;
    document.body.appendChild(capa);
    document.body.classList.add('presentando');
    const diapo = capa.querySelector('.diapo'), contador = capa.querySelector('.contador'), barra = capa.querySelector('.progreso i');
    let i = 0;

    function mostrar(n, dir) {
      i = Math.max(0, Math.min(lista.length - 1, n));
      diapo.classList.remove('entra-d', 'entra-i');
      void diapo.offsetWidth;
      diapo.innerHTML = htmlDiapo(lista[i], ctx);
      if (dir) diapo.classList.add(dir > 0 ? 'entra-d' : 'entra-i');
      contador.textContent = `${i + 1} / ${lista.length}`;
      barra.style.width = ((i + 1) / lista.length * 100) + '%';
      capa.querySelector('[data-a=ant]').disabled = i === 0;
      capa.querySelector('[data-a=sig]').disabled = i === lista.length - 1;
    }
    function cerrar() {
      document.removeEventListener('keydown', teclas);
      document.removeEventListener('fullscreenchange', alCambiarPantalla);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      capa.remove();
      document.body.classList.remove('presentando');
      abierto = null;
      ctx.alCerrar && ctx.alCerrar();
    }
    function teclas(e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const k = e.key;
      if (['ArrowRight', 'PageDown', ' '].includes(k)) { e.preventDefault(); if (i < lista.length - 1) mostrar(i + 1, 1); }
      else if (['ArrowLeft', 'PageUp'].includes(k)) { e.preventDefault(); if (i > 0) mostrar(i - 1, -1); }
      else if (k === 'Home') { e.preventDefault(); mostrar(0, -1); }
      else if (k === 'End') { e.preventDefault(); mostrar(lista.length - 1, 1); }
      else if (k === 'Escape' && !document.fullscreenElement) cerrar();
    }
    capa.addEventListener('click', e => {
      const a = e.target.closest('button')?.dataset.a;
      if (a === 'ant') mostrar(i - 1, -1);
      else if (a === 'sig') mostrar(i + 1, 1);
      else if (a === 'salir') cerrar();
      else if (a === 'full') {
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        else if (capa.requestFullscreen) capa.requestFullscreen().catch(() => {});
      }
    });
    let x0 = null;
    capa.addEventListener('pointerdown', e => { x0 = e.clientX; });
    capa.addEventListener('pointerup', e => {
      if (x0 === null) return;
      const dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 60 && e.pointerType !== 'mouse') dx < 0 ? mostrar(i + 1, 1) : mostrar(i - 1, -1);
    });
    const btnFull = capa.querySelector('[data-a=full]');
    function alCambiarPantalla() {
      const full = !!document.fullscreenElement;
      const t = full ? 'Salir de pantalla completa' : 'Pantalla completa';
      btnFull.innerHTML = full ? ICONOS.contraer : ICONOS.expandir;
      btnFull.setAttribute('aria-label', t); btnFull.dataset.tip = t;
    }
    document.addEventListener('fullscreenchange', alCambiarPantalla);
    document.addEventListener('keydown', teclas);
    abierto = { cerrar };
    mostrar(0);
    capa.querySelector('[data-a=sig]').focus();
  }

  window.Presentar = { abrir, cerrar: () => abierto && abierto.cerrar() };
})();
