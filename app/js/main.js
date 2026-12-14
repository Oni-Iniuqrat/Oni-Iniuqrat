(async function () {
  const $ = s => document.querySelector(s);
  const main = $('#contenido'), menu = $('#menu'), raiz = document.documentElement;
  const { render, frontMatter, esc } = window.MD;

  async function texto(ruta) {
    const r = await fetch(ruta, { cache: 'no-cache' });
    if (!r.ok) throw new Error(ruta + ': ' + r.status);
    return r.text();
  }

  let config;
  try { config = JSON.parse(await texto('config/site.json')); }
  catch (e) { main.innerHTML = '<p class="aviso">No se pudo cargar la configuración.</p>'; console.error(e); return; }

  // Tema desde la configuración
  const t = config.tema || {};
  const vars = { fondo: '--fondo', panel: '--panel', texto: '--texto', texto_secundario: '--texto2', acento: '--acento', capa_avatar: '--capa' };
  for (const k in vars) if (/^#[0-9a-f]{3,8}$/i.test(t[k] || '')) raiz.style.setProperty(vars[k], t[k]);

  // Preferencia de animaciones
  const btnAnim = $('#btn-anim');
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let anim = config.preferencias?.animaciones !== false && !reducido;
  try { const g = localStorage.getItem('oni-anim'); if (g !== null) anim = g === '1'; } catch (e) {}
  function aplicarAnim() {
    raiz.classList.toggle('sin-anim', !anim);
    const etiqueta = anim ? 'Pausar animaciones' : 'Activar animaciones';
    btnAnim.setAttribute('aria-pressed', anim);
    btnAnim.setAttribute('aria-label', etiqueta);
    btnAnim.dataset.tip = etiqueta;
    btnAnim.innerHTML = anim ? ICONOS.pausa : ICONOS.play;
    lluvia.activar(anim);
    if (demo) demo.activar(anim);
  }
  btnAnim.addEventListener('click', () => { anim = !anim; try { localStorage.setItem('oni-anim', anim ? '1' : '0'); } catch (e) {} aplicarAnim(); });

  const secciones = (config.secciones || []).filter(s => s.visible && s.id !== 'portada');
  const cache = {};
  async function fuente(s) {
    if (cache[s.id]) return cache[s.id];
    let res;
    if (s.fuente.endsWith('.md')) res = frontMatter(await texto(s.fuente));
    else if (s.fuente.endsWith('.json')) res = { json: JSON.parse(await texto(s.fuente)) };
    else res = { carpeta: true };
    return (cache[s.id] = res);
  }
  function resumen(cuerpo) {
    const p = cuerpo.replace(/<!--[\s\S]*?-->/g, '').split(/\r?\n/).map(l => l.trim())
      .find(l => l && !/^(#|\||-{3})/.test(l) && !/^[-*]\s+\[x\]/i.test(l));
    return p ? p.replace(/^[-*]\s+(\[.\]\s+)?/, '').replace(/[*`]/g, '').slice(0, 120) : 'En construcción.';
  }

  menu.innerHTML = secciones.map(s => `<a href="#${esc(s.id)}">${esc(s.titulo)}</a>`).join('');

  // «Otros» de la barra Explorar: se cierra al pulsar fuera, al elegir una opción o con Esc.
  document.addEventListener('click', e => {
    const m = main.querySelector('.explorar-otros[open]');
    if (m && (!m.contains(e.target) || e.target.closest('.explorar-menu a'))) m.open = false;
  });
  document.addEventListener('keydown', e => {
    const m = main.querySelector('.explorar-otros[open]');
    if (m && e.key === 'Escape') { m.open = false; m.querySelector('summary').focus(); }
  });

  // Anagrama del lema (config.anagrama): letras grandes con sus palabras debajo, en grupos separados por «·».
  function anagrama() {
    const a = config.anagrama;
    if (!a || !Array.isArray(a.grupos) || !a.grupos.length) return '';
    const todas = a.grupos.flat().flatMap(x => x.palabras || []);
    const grupos = a.grupos.map(g => `<div class="ana-grupo">${g.map(x => `
      <div class="ana-l"><b aria-hidden="true">${esc(String(x.letra || '').slice(0, 2))}</b>${(x.palabras || []).map(p => `<span>${esc(p)}</span>`).join('')}</div>`).join('')}</div>`);
    return `<section class="anagrama" aria-label="${esc(a.titulo || '')}: ${esc(todas.join(', '))}">
      ${grupos.join('<span class="ana-sep" aria-hidden="true">·</span>')}</section>`;
  }

  async function inicio() {
    let perfil = { datos: {}, cuerpo: '' };
    const sp = (config.secciones || []).find(s => s.id === 'portada');
    if (sp) try { perfil = await fuente(sp); } catch (e) { console.error(e); }
    const id = config.identidad || {};
    const nombre = perfil.datos.pseudonimo || id.pseudonimo || 'Oni';
    // Barra de Explorar: las dos primeras secciones visibles como botones; el resto, en «Otros».
    const boton = s => `<a class="explorar-btn" href="#${esc(s.id)}">${esc(s.corto || s.titulo)}</a>`;
    const otros = secciones.slice(2).map(s => `<a href="#${esc(s.id)}">${esc(s.titulo)}</a>`);
    otros.push('<a href="#presentar">Ver presentación</a>');
    if (/^[A-Za-z0-9-]+$/.test(id.github || '')) otros.push(`<a href="https://github.com/${esc(id.github)}" target="_blank" rel="noopener">Perfil en GitHub ↗</a>`);
    const barra = `<nav class="explorar" aria-label="Explorar">${secciones.slice(0, 2).map(boton).join('')}
      <details class="explorar-otros"><summary class="explorar-btn">Otros</summary><div class="explorar-menu">${otros.join('')}</div></details></nav>`;
    main.innerHTML = `
      <section class="heroe">
        <div class="avatar">
          <img src="assets/avatar/avatar-base.webp" alt="Avatar de ${esc(nombre)}: figura encapuchada con máscara y una rosa roja bajo la luna llena" width="1200" height="675">
          <div class="tinte"></div>
          <canvas class="lluvia" aria-hidden="true"></canvas>
        </div>
        <div>
          <h1><span>&gt;</span> ${esc(nombre)}</h1>
        </div>
      </section>
      ${anagrama()}
      ${window.Carrera ? `<div class="bucle" tabindex="0" role="group" aria-label="Pista animada: usa ↑ ↓, el ratón o el dedo para conducir">
        <canvas aria-hidden="true"></canvas>
        <p class="bucle-ayuda" aria-hidden="true">↑ ↓, ratón o dedo para conducir</p>
      </div>` : ''}
      <h2 class="titulo-bloque">Explorar</h2>
      ${barra}`;
    lluvia.montar(main.querySelector('.lluvia'));
    const bucle = main.querySelector('.bucle');
    if (bucle) {
      demo = window.Carrera.demo(bucle.querySelector('canvas'));
      demo.activar(anim && !document.body.classList.contains('jugando'));
      const cv = bucle.querySelector('canvas');
      bucle.addEventListener('keydown', e => {
        if (e.key === 'ArrowUp') { e.preventDefault(); demo.girar(-1); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); demo.girar(1); }
      });
      bucle.addEventListener('keyup', e => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') demo.girar(0); });
      const apuntar = e => { const r = cv.getBoundingClientRect(); demo.apuntar((e.clientY - r.top) * cv.height / r.height); };
      let arrastrando = false;
      cv.addEventListener('pointerdown', e => { arrastrando = true; cv.setPointerCapture(e.pointerId); apuntar(e); });
      cv.addEventListener('pointermove', e => { if (arrastrando || e.pointerType === 'mouse') apuntar(e); });
      for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, () => { arrastrando = false; });
    } else demo = null;
  }
  let demo = null;
  window.Carrera && (window.Carrera._alCerrar = () => demo && demo.activar(anim));

  async function seccion(s) {
    lluvia.montar(null);
    if (demo) { demo.activar(false); demo = null; }
    main.innerHTML = '<p class="cargando">Cargando…</p>';
    let html;
    try {
      const f = await fuente(s);
      if (f.cuerpo !== undefined) {
        html = render(f.cuerpo);
        if (!/<h1>/.test(html)) html = `<h1>${esc(s.titulo)}</h1>` + html;
      } else if (f.json && s.id === 'github' && window.Estadisticas) html = `<h1>${esc(s.titulo)}</h1>` + Estadisticas.html(f.json);
      else html = `<h1>${esc(s.titulo)}</h1><p class="vacio">En construcción. Aún no hay contenido publicado en esta sección.</p>`;
    } catch (e) {
      console.error(e);
      html = `<h1>${esc(s.titulo)}</h1><p class="vacio">No se pudo cargar esta sección.</p>`;
    }
    main.innerHTML = `<article class="seccion"><a class="volver" href="#inicio">← Inicio</a>${html}</article>`;
  }

  async function ruta() {
    const id = decodeURIComponent(location.hash.slice(1)) || 'inicio';
    if (id === 'contenido') return;
    if (id === 'presentar') { history.replaceState(null, '', location.pathname); await inicio(); presentar(); return; }
    const s = secciones.find(x => x.id === id);
    for (const a of menu.children) {
      if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    }
    if (s) await seccion(s); else await inicio();
    if (s) { main.focus({ preventScroll: true }); scrollTo(0, 0); }
  }

  // Lluvia digital: solo sobre el avatar, nunca detrás del texto.
  const lluvia = (() => {
    let cv, ctx, cols, raf, activo = false, ultimo = 0;
    const chars = 'アイウエオカキクケコサシスセソ01ONI<>/';
    function medir() {
      if (!cv) return;
      cv.width = cv.clientWidth; cv.height = cv.clientHeight;
      cols = Array(Math.ceil(cv.width / 14)).fill(0).map(() => Math.random() * -50);
    }
    function paso(t) {
      raf = requestAnimationFrame(paso);
      if (t - ultimo < 60) return; ultimo = t;
      ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = getComputedStyle(raiz).getPropertyValue('--acento') || '#3ddc84';
      ctx.font = '13px monospace';
      cols.forEach((y, i) => {
        ctx.fillText(chars[(Math.random() * chars.length) | 0], i * 14, y * 14);
        cols[i] = y * 14 > cv.height && Math.random() > 0.97 ? 0 : y + 1;
      });
    }
    function parar() { cancelAnimationFrame(raf); raf = 0; if (ctx) ctx.clearRect(0, 0, cv.width, cv.height); }
    function iniciar() { if (cv && activo && !raf) { medir(); raf = requestAnimationFrame(paso); } }
    addEventListener('resize', medir);
    return {
      montar(c) { parar(); cv = c; ctx = c && c.getContext('2d'); iniciar(); },
      activar(v) { activo = v; v ? iniciar() : parar(); }
    };
  })();

  // Modo presentar: mismos datos que explorar.
  const btnPres = $('#btn-presentar');
  btnPres.innerHTML = ICONOS.presentar;
  async function presentar() {
    let perfil = { datos: {} };
    const sp = (config.secciones || []).find(s => s.id === 'portada');
    if (sp) try { perfil = await fuente(sp); } catch (e) {}
    lluvia.activar(false);
    await window.Presentar.abrir({
      config, texto, fuente, secciones,
      nombre: perfil.datos.pseudonimo || config.identidad?.pseudonimo || 'Oni',
      lema: perfil.datos.lema || '',
      alCerrar: () => { lluvia.activar(anim); btnPres.focus(); }
    });
  }
  btnPres.addEventListener('click', presentar);

  // Easter egg: desactivable y con preferencia recordada.
  const btnSor = $('#btn-sorpresa');
  let sorpresa = true;
  try { const g = localStorage.getItem('oni-sorpresa'); if (g !== null) sorpresa = g === '1'; } catch (e) {}
  function aplicarSorpresa() {
    const t = sorpresa ? 'Desactivar sorpresas' : 'Activar sorpresas';
    btnSor.setAttribute('aria-pressed', sorpresa);
    btnSor.setAttribute('aria-label', t); btnSor.dataset.tip = t;
    btnSor.innerHTML = sorpresa ? ICONOS.sorpresa : ICONOS.sorpresa_no;
    window.Sorpresa.activar(sorpresa && anim, sorpresa);
  }
  if (window.Sorpresa.iniciar(config, sorpresa && anim)) {
    btnSor.hidden = false;
    btnSor.addEventListener('click', () => { sorpresa = !sorpresa; try { localStorage.setItem('oni-sorpresa', sorpresa ? '1' : '0'); } catch (e) {} aplicarSorpresa(); });
    btnAnim.addEventListener('click', aplicarSorpresa);
    aplicarSorpresa();
  }

  addEventListener('hashchange', () => { ruta(); window.Sorpresa.alNavegar(); });
  aplicarAnim();
  await ruta();
})();
