// Vista de estadísticas de GitHub a partir de content/github/stats.json (generado por tools/build-stats.mjs).
// Todo el texto del JSON se escapa antes de insertarlo; los enlaces solo pueden ir a https://github.com/.
(function () {
  const esc = v => window.MD.esc(String(v ?? ''));   // números y textos del JSON, siempre escapados
  const COLORES = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b'], OTROS = '#6b736e';
  const num = n => (n ?? null) === null ? '—' : Number(n).toLocaleString('es');
  const enlace = u => /^https:\/\/github\.com\//.test(u || '') ? u : null;
  const listo = j => j && j.estado === 'ok';

  function lenguajes(j) {
    const top = (j.lenguajes || []).slice(0, 5).map((l, i) => ({ ...l, color: COLORES[i] }));
    const resto = (j.lenguajes || []).slice(5).reduce((a, l) => a + (+l.pct || 0), 0);
    if (resto > 0.05) top.push({ nombre: 'Otros', pct: Math.round(resto * 10) / 10, color: OTROS });
    if (!top.length) return '<p class="vacio">Sin lenguajes todavía.</p>';
    return `<div class="g-barra" role="img" aria-label="${esc(top.map(l => `${l.nombre} ${l.pct}%`).join(', '))}">${
      top.map(l => `<span style="flex:${+l.pct || 0.1};background:${l.color}" data-tip="${esc(l.nombre)} · ${esc(l.pct)}%"></span>`).join('')}</div>
      <ul class="g-leyenda">${top.map(l => `<li><i style="background:${l.color}"></i>${esc(l.nombre)} <b>${esc(l.pct)}%</b></li>`).join('')}</ul>`;
  }

  function actividad(j) {
    const s = j.actividad?.semanas || [];
    if (!s.length) return '<p class="vacio">Sin actividad registrada.</p>';
    const max = Math.max(1, ...s.map(x => x.commits || 0));
    const fecha = f => esc(String(f).slice(5).replace('-', '/'));
    return `<div class="g-act" role="img" aria-label="Commits por semana en las últimas ${s.length} semanas; máximo ${max}">${
      s.map(x => `<span class="g-col" data-tip="Semana del ${fecha(x.inicio)}: ${x.commits ?? 'sin datos'} commits"><i style="height:${x.commits ? Math.max(4, x.commits / max * 100) : 0}%"></i></span>`).join('')}</div>
      <div class="g-eje"><span>${fecha(s[0].inicio)}</span><span>máx. ${max} commits/semana</span><span>${fecha(s[s.length - 1].inicio)}</span></div>`;
  }

  function cifras(j) {
    const r = j.resumen || {};
    const t = [['Repositorios', r.repositorios], ['Commits (90 días)', r.commits_90_dias], ['Estrellas', r.estrellas], ['Seguidores', r.seguidores]];
    return `<div class="g-cifras">${t.map(([k, v]) => `<div><b>${num(v)}</b><span>${k}</span></div>`).join('')}</div>`;
  }

  window.Estadisticas = {
    // compacto: versión para una diapositiva (sin lista de repositorios)
    html(j, compacto = false) {
      if (!listo(j)) return '<p class="vacio">En construcción. Las estadísticas se publicarán cuando se recopilen por primera vez.</p>';
      const repos = (j.repositorios || []).map(r => {
        const u = enlace(r.url);
        const nombre = u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(r.nombre)}</a>` : esc(r.nombre);
        return `<li>${nombre}${r.descripcion ? `<span>${esc(r.descripcion)}</span>` : ''}<small>${esc(r.lenguaje || '')}${r.lenguaje ? ' · ' : ''}★ ${num(r.estrellas)} · ${esc(r.actualizado || '')}</small></li>`;
      }).join('');
      const fecha = j.fecha_consulta ? new Date(j.fecha_consulta).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
      return `<div class="g-stats${compacto ? ' compacto' : ''}">${cifras(j)}
        <section><h3>Lenguajes</h3>${lenguajes(j)}</section>
        <section><h3>Actividad</h3>${actividad(j)}</section>
        ${!compacto && repos ? `<section><h3>Repositorios recientes</h3><ul class="g-repos">${repos}</ul></section>` : ''}
        ${compacto ? '' : `<p class="g-nota">Datos públicos de la API de GitHub${fecha ? `, actualizados el ${esc(fecha)}` : ''}.</p>`}</div>`;
    },
    resumen(j) {
      if (!listo(j)) return 'En construcción.';
      const r = j.resumen || {};
      const l = (j.lenguajes || [])[0];
      return `${num(r.repositorios)} repositorios · ${num(r.commits_90_dias)} commits en 90 días${l ? ` · sobre todo ${l.nombre}` : ''}`;
    }
  };
})();
