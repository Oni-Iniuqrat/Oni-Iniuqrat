// Lector de Markdown mínimo y seguro: escapa todo el texto antes de dar formato.
(function () {
  const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const url = u => /^(https?:|#|\.{0,2}\/|[\w-]+\/|[\w-]+\.md)/.test(u) && !/^javascript:/i.test(u) ? u : '#';

  function inline(t) {
    t = esc(t);
    t = t.replace(/`([^`]+)`/g, '<code>$1</code>');
    t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    t = t.replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');
    t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, txt, u) => `<a href="${url(u)}">${txt}</a>`);
    return t;
  }

  function frontMatter(src) {
    const datos = {};
    const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
    if (!m) return { datos, cuerpo: src };
    for (const l of m[1].split(/\r?\n/)) {
      const i = l.indexOf(':');
      if (i > 0) datos[l.slice(0, i).trim()] = l.slice(i + 1).trim();
    }
    return { datos, cuerpo: src.slice(m[0].length) };
  }

  function render(src) {
    src = src.replace(/<!--[\s\S]*?-->/g, '');
    const lineas = src.split(/\r?\n/);
    let html = '', i = 0;
    while (i < lineas.length) {
      const l = lineas[i];
      if (!l.trim()) { i++; continue; }
      let m;
      if ((m = l.match(/^(#{1,4})\s+(.*)/))) { const n = m[1].length; html += `<h${n}>${inline(m[2])}</h${n}>`; i++; continue; }
      if (/^(-{3,}|\*{3,})$/.test(l.trim())) { html += '<hr>'; i++; continue; }
      if (/^\s*[-*]\s+/.test(l)) {
        const items = [];
        while (i < lineas.length && /^\s*[-*]\s+/.test(lineas[i])) items.push(lineas[i++].replace(/^\s*[-*]\s+/, ''));
        const tareas = items.every(x => /^\[( |x)\]\s/i.test(x));
        html += `<ul${tareas ? ' class="tareas"' : ''}>` + items.map(x => {
          if (!tareas) return `<li>${inline(x)}</li>`;
          const hecha = /^\[x\]/i.test(x);
          return `<li${hecha ? ' class="hecha"' : ''}>${inline(x.replace(/^\[( |x)\]\s/i, ''))}</li>`;
        }).join('') + '</ul>';
        continue;
      }
      if (/^\s*\d+\.\s+/.test(l)) {
        const items = [];
        while (i < lineas.length && /^\s*\d+\.\s+/.test(lineas[i])) items.push(lineas[i++].replace(/^\s*\d+\.\s+/, ''));
        html += '<ol>' + items.map(x => `<li>${inline(x)}</li>`).join('') + '</ol>';
        continue;
      }
      if (/^\|.*\|\s*$/.test(l)) {
        const filas = [];
        while (i < lineas.length && /^\|.*\|\s*$/.test(lineas[i])) filas.push(lineas[i++]);
        const celdas = f => f.trim().slice(1, -1).split('|').map(c => c.trim());
        const cab = celdas(filas[0]);
        const cuerpo = filas.slice(2).map(celdas);
        html += '<div class="tabla"><table><thead><tr>' + cab.map(c => `<th>${inline(c)}</th>`).join('') + '</tr></thead><tbody>' +
          cuerpo.map(f => '<tr>' + f.map(c => `<td>${inline(c)}</td>`).join('') + '</tr>').join('') + '</tbody></table></div>';
        continue;
      }
      if (/^>\s?/.test(l)) {
        const q = [];
        while (i < lineas.length && /^>\s?/.test(lineas[i])) q.push(lineas[i++].replace(/^>\s?/, ''));
        html += `<blockquote>${inline(q.join(' '))}</blockquote>`;
        continue;
      }
      const p = [];
      while (i < lineas.length && lineas[i].trim() && !/^(#{1,4}\s|\s*[-*]\s|\s*\d+\.\s|\||>)/.test(lineas[i])) p.push(lineas[i++]);
      if (!p.length) { i++; continue; }
      html += `<p>${inline(p.join(' '))}</p>`;
    }
    return html;
  }

  window.MD = { render, frontMatter, esc };
})();
