#!/usr/bin/env node
// Genera README.md (portada del perfil de GitHub) desde config/ y content/.
// Uso: node tools/build-readme.mjs          → escribe README.md
//      node tools/build-readme.mjs --check  → falla si README.md no está al día
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const leer = r => readFileSync(join(raiz, r), 'utf8');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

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

// Devuelve las partes "## Título" de un .md con contenido real (sin comentarios).
function partes(cuerpo) {
  const limpio = cuerpo.replace(/<!--[\s\S]*?-->/g, '');
  const res = { intro: '', secciones: [] };
  const trozos = limpio.split(/^(?=##\s)/m);
  res.intro = trozos.shift().replace(/^#\s+.*$/m, '').trim();
  for (const t of trozos) {
    const m = t.match(/^##\s+(.*)$/m);
    const texto = t.replace(m[0], '').trim();
    if (texto) res.secciones.push({ titulo: m[1].trim(), texto });
  }
  return res;
}

const config = JSON.parse(leer('config/site.json'));
const id = config.identidad || {};
const secciones = config.secciones || [];
const fuenteDe = sid => secciones.find(s => s.id === sid && s.visible !== false)?.fuente;

const perfilRuta = fuenteDe('perfil') || fuenteDe('portada');
const perfil = perfilRuta && existsSync(join(raiz, perfilRuta)) ? frontMatter(leer(perfilRuta)) : { datos: {}, cuerpo: '' };
const nombre = perfil.datos.pseudonimo || id.pseudonimo || 'Oni';
const lema = perfil.datos.lema || '';
const p = partes(perfil.cuerpo);
const sitio = id.sitio || '';
const avatar = id.avatar || 'assets/avatar/avatar-grafito.webp';

const lineas = [];
const add = (...l) => lineas.push(...l);

add('<!-- Archivo generado por tools/build-readme.mjs: edita config/ y content/, no este archivo. -->',
  '<div align="center">', '',
  `<img src="${esc(avatar)}" alt="Avatar de ${esc(nombre)}: figura encapuchada con capa grafito, máscara y una rosa roja bajo la luna llena" width="100%">`, '',
  `# ${nombre}`, '');
if (lema) add(`**${lema}**`, '');
if (p.intro && !lema) add(p.intro, '');
if (sitio) add(`[Explorar la plataforma](${sitio}) · [Ver presentación](${sitio}#presentar)`, '');
add('</div>', '', '---', '');

for (const s of p.secciones) add(`### ${s.titulo}`, '', s.texto, '');

const statsRuta = fuenteDe('github');
if (statsRuta && existsSync(join(raiz, statsRuta))) {
  let st = null;
  try { st = JSON.parse(leer(statsRuta)); } catch (e) {}
  if (st && st.estado === 'ok') {
    const r = st.resumen || {}, n = v => (v ?? null) === null ? '—' : v;
    const titulo = secciones.find(s => s.id === 'github')?.titulo || 'Estadísticas de GitHub';
    add(`### ${titulo}`, '',
      `**${n(r.repositorios)}** repositorios · **${n(r.commits_90_dias)}** commits en 90 días · **${n(r.estrellas)}** estrellas · **${n(r.seguidores)}** seguidores`, '');
    if (existsSync(join(raiz, 'assets/github/lenguajes.svg'))) add('<img src="assets/github/lenguajes.svg" alt="Lenguajes en repositorios públicos" width="100%">', '');
    if (existsSync(join(raiz, 'assets/github/actividad.svg'))) add('<img src="assets/github/actividad.svg" alt="Commits por semana en los últimos 90 días" width="100%">', '');
    if (st.fecha_consulta) add(`<sub>Datos públicos de la API de GitHub, actualizados el ${st.fecha_consulta.slice(0, 10)}.</sub>`, '');
  }
}

const logRuta = fuenteDe('evolution-log');
if (logRuta && existsSync(join(raiz, logRuta))) {
  const entradas = leer(logRuta).split(/\r?\n/).filter(l => /^\s*[-*]\s+/.test(l));
  if (entradas.length) add('### Evolution Log', '', ...entradas.slice(-3).reverse(), '', `<sub>[Historial completo](${logRuta})</sub>`, '');
}

const objRuta = fuenteDe('objetivos');
if (objRuta && existsSync(join(raiz, objRuta))) {
  const pend = leer(objRuta).split(/\r?\n/).filter(l => /^\s*[-*]\s+\[ \]/.test(l)).map(l => l.replace(/\[ \]\s*/, ''));
  if (pend.length) add('### Próximos objetivos', '', ...pend.slice(0, 3), '');
}

if (lineas[lineas.length - 2] !== '---') add('---', '');
add('<sub>Portada generada automáticamente desde <code>content/</code> y <code>config/</code>.</sub>', '');

const salida = lineas.join('\n');
const actual = existsSync(join(raiz, 'README.md')) ? leer('README.md') : '';
if (process.argv.includes('--check')) {
  if (actual !== salida) { console.error('README.md no está al día: ejecuta node tools/build-readme.mjs'); process.exit(1); }
  console.log('README.md al día.');
} else if (actual === salida) {
  console.log('README.md sin cambios.');
} else {
  writeFileSync(join(raiz, 'README.md'), salida);
  console.log('README.md actualizado.');
}
