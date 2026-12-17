#!/usr/bin/env node
// Recopila estadísticas PÚBLICAS de GitHub con la API oficial (sin servicios de terceros)
// y escribe content/github/stats.json más dos gráficos SVG propios para el README.
// Uso: GITHUB_TOKEN=... node tools/build-stats.mjs   (en la Action se usa el token automático)
// Solo lee datos públicos: perfil, repositorios públicos propios (sin forks), lenguajes y commits.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(readFileSync(join(raiz, 'config/site.json'), 'utf8'));
const usuario = config.identidad?.github;
if (!usuario || !/^[A-Za-z0-9-]+$/.test(usuario)) { console.error('identidad.github no válido en config/site.json'); process.exit(1); }

const API = process.env.GITHUB_API_URL || 'https://api.github.com';
const token = process.env.GITHUB_TOKEN || '';
async function api(ruta) {
  const r = await fetch(API + ruta, {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'oni-stats', ...(token ? { Authorization: `Bearer ${token}` } : {}) }
  });
  if (!r.ok) throw new Error(`${ruta}: ${r.status}`);
  return r.json();
}

const SEMANAS = 13;                       // ~90 días de actividad
const dia = d => d.toISOString().slice(0, 10);
const lunes = d => { const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7)); return x; };

const perfil = await api(`/users/${usuario}`);
const repos = [];
for (let p = 1; p <= 10; p++) {
  const pag = await api(`/users/${usuario}/repos?type=owner&per_page=100&page=${p}`);
  repos.push(...pag);
  if (pag.length < 100) break;
}
const propios = repos.filter(r => !r.fork && !r.private && !r.archived);

// Lenguajes: bytes de código sumados en todos los repositorios propios.
const bytes = {};
for (const r of propios) {
  try { for (const [l, b] of Object.entries(await api(`/repos/${usuario}/${r.name}/languages`))) bytes[l] = (bytes[l] || 0) + b; } catch (e) {}
}
const totalBytes = Object.values(bytes).reduce((a, b) => a + b, 0);
const lenguajes = Object.entries(bytes).sort((a, b) => b[1] - a[1])
  .map(([nombre, b]) => ({ nombre, bytes: b, pct: totalBytes ? Math.round(b / totalBytes * 1000) / 10 : 0 }));

// Commits por semana (búsqueda de commits públicos del usuario en ramas principales).
const hoy = new Date();
const inicio = lunes(hoy); inicio.setUTCDate(inicio.getUTCDate() - 7 * (SEMANAS - 1));
const semanas = [];

for (let i = 0; i < SEMANAS; i++) {
  const a = new Date(inicio);
  a.setUTCDate(a.getUTCDate() + 7 * i);

  const b = new Date(a);
  b.setUTCDate(b.getUTCDate() + 6);

  let commits = null;

  try {
    const consulta = `author:${usuario} committer-date:${dia(a)}..${dia(b)}`;

    const resultado = await api(
      `/search/commits?q=${encodeURIComponent(consulta)}&per_page=1`
    );

    commits = resultado.total_count;

    console.log(`[OK] Semana ${dia(a)}: ${commits} commits`);

  } catch (e) {
    console.error(`[ERROR] Semana ${dia(a)}: ${e.message}`);
    throw e;
  }

  semanas.push({
    inicio: dia(a),
    commits
  });

  // Evita exceder el límite de consultas de búsqueda de GitHub.
  if (i < SEMANAS - 1) {
    await new Promise(resolve => setTimeout(resolve, 6500));
  }
}
const conDatos = semanas.filter(s => s.commits !== null);

const stats = {
  fuente: 'api.github.com',
  fecha_consulta: hoy.toISOString(),
  estado: 'ok',
  usuario,
  perfil: `https://github.com/${usuario}`,
  resumen: {
    repositorios: propios.length,
    estrellas: propios.reduce((a, r) => a + r.stargazers_count, 0),
    forks: propios.reduce((a, r) => a + r.forks_count, 0),
    seguidores: perfil.followers,
    commits_90_dias: conDatos.length ? conDatos.reduce((a, s) => a + s.commits, 0) : null,
    en_github_desde: (perfil.created_at || '').slice(0, 4)
  },
  lenguajes,
  actividad: { semanas },
  repositorios: propios.sort((a, b) => (b.pushed_at || '').localeCompare(a.pushed_at || '')).slice(0, 6).map(r => ({
    nombre: r.name, descripcion: r.description || '', url: r.html_url, estrellas: r.stargazers_count,
    lenguaje: r.language || '', actualizado: (r.pushed_at || '').slice(0, 10)
  }))
};
writeFileSync(join(raiz, 'content/github/stats.json'), JSON.stringify(stats, null, 2) + '\n');

// ---------- SVG propios para el README (se ven en tema claro y oscuro de GitHub) ----------
const COLORES = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b'], OTROS = '#8b949e', TINTA = '#8b949e';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fuente = `font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace"`;
mkdirSync(join(raiz, 'assets/github'), { recursive: true });

function svgLenguajes() {
  const top = lenguajes.slice(0, 5);
  const resto = lenguajes.slice(5).reduce((a, l) => a + l.pct, 0);
  const partes = top.map((l, i) => ({ ...l, color: COLORES[i] }));
  if (resto > 0.05) partes.push({ nombre: 'Otros', pct: Math.round(resto * 10) / 10, color: OTROS });
  const W = 600, H = 40 + Math.ceil(partes.length / 3) * 24;
  let x = 0, barra = '';
  const suma = partes.reduce((a, p) => a + p.pct, 0) || 1;
  partes.forEach((p, i) => {
    const w = p.pct / suma * W - (i < partes.length - 1 ? 2 : 0);
    barra += `<rect x="${x.toFixed(1)}" y="0" width="${Math.max(1, w).toFixed(1)}" height="12" fill="${p.color}"><title>${esc(p.nombre)} ${p.pct}%</title></rect>`;
    x += w + 2;
  });
  const leyenda = partes.map((p, i) => {
    const lx = (i % 3) * 200, ly = 36 + Math.floor(i / 3) * 24;
    return `<rect x="${lx}" y="${ly - 9}" width="10" height="10" rx="2" fill="${p.color}"/><text x="${lx + 16}" y="${ly}" font-size="13" fill="${TINTA}" ${fuente}>${esc(p.nombre)} ${p.pct}%</text>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Lenguajes en repositorios públicos"><clipPath id="r"><rect width="${W}" height="12" rx="6"/></clipPath><g clip-path="url(#r)">${barra}</g>${leyenda}</svg>\n`;
}

function svgActividad() {
  const W = 600, H = 150, base = 120, alto = 100, n = semanas.length, paso = W / n, ancho = Math.min(28, paso - 6);
  const max = Math.max(1, ...semanas.map(s => s.commits || 0));
  const barras = semanas.map((s, i) => {
    const v = s.commits || 0, h = v ? Math.max(4, v / max * alto) : 0, bx = i * paso + (paso - ancho) / 2;
    const forma = h ? `<path d="M${bx},${base} v${-(h - 4)} q0,-4 4,-4 h${ancho - 8} q4,0 4,4 v${h - 4} z" fill="#3ddc84"><title>Semana del ${s.inicio}: ${s.commits ?? 'sin datos'} commits</title></path>` : '';
    return forma;
  }).join('');
  const etiqueta = (i, ancla) => `<text x="${i * paso + paso / 2}" y="${base + 20}" font-size="12" fill="${TINTA}" text-anchor="${ancla}" ${fuente}>${semanas[i].inicio.slice(5).replace('-', '/')}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Commits por semana, últimas ${n} semanas">` +
    `<text x="0" y="12" font-size="12" fill="${TINTA}" ${fuente}>máx. ${max} commits/semana</text>` +
    `<line x1="0" y1="${base}" x2="${W}" y2="${base}" stroke="${TINTA}" stroke-opacity=".4"/>${barras}${etiqueta(0, 'middle')}${etiqueta(n - 1, 'middle')}</svg>\n`;
}

writeFileSync(join(raiz, 'assets/github/lenguajes.svg'), svgLenguajes());
writeFileSync(join(raiz, 'assets/github/actividad.svg'), svgActividad());
console.log(`Estadísticas: ${propios.length} repos, ${lenguajes.length} lenguajes, ${stats.resumen.commits_90_dias ?? '?'} commits en 90 días.`);
