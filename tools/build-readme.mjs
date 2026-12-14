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
// Anagrama del lema como SVG propio (se ve en tema claro y oscuro de GitHub).
let anagramaSvg = '';
const ana = config.anagrama;
if (ana && Array.isArray(ana.grupos) && ana.grupos.length) {
  const COL = 124, SEP = 56, letra = '#2fbf71', tinta = '#8b949e';
  const fuente = 'font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace"';
  let x = 0, piezas = '';
  ana.grupos.forEach((g, gi) => {
    if (gi) { piezas += `<text x="${x + SEP / 2}" y="70" font-size="64" font-weight="700" fill="${tinta}" text-anchor="middle" ${fuente}>·</text>`; x += SEP; }
    for (const l of g) {
      const cx = x + COL / 2;
      piezas += `<text x="${cx}" y="70" font-size="72" font-weight="700" fill="${letra}" text-anchor="middle" ${fuente}>${esc(String(l.letra || '').slice(0, 2))}</text>`;
      (l.palabras || []).forEach((p, i) => { piezas += `<text x="${cx}" y="${98 + i * 18}" font-size="13" fill="${tinta}" text-anchor="middle" ${fuente}>${esc(p)}</text>`; });
      x += COL;
    }
  });
  const alto = 98 + 18 * Math.max(...ana.grupos.flat().map(l => (l.palabras || []).length)) - 4;
  const todas = ana.grupos.flat().flatMap(l => l.palabras || []);
  anagramaSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${x}" height="${alto}" viewBox="0 0 ${x} ${alto}" role="img" aria-label="${esc(ana.titulo || '')}: ${esc(todas.join(', '))}">${piezas}</svg>\n`;
  add(`<img src="assets/anagrama.svg" alt="${esc(ana.titulo || '')}: ${esc(todas.join(', '))}" width="${x}">`, '');
}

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
const anaRuta = join(raiz, 'assets/anagrama.svg');
const anaActual = existsSync(anaRuta) ? readFileSync(anaRuta, 'utf8') : '';
const actual = existsSync(join(raiz, 'README.md')) ? leer('README.md') : '';
if (process.argv.includes('--check')) {
  if (actual !== salida || anaActual !== anagramaSvg) { console.error('README.md no está al día: ejecuta node tools/build-readme.mjs'); process.exit(1); }
  console.log('README.md al día.');
} else if (actual === salida && anaActual === anagramaSvg) {
  console.log('README.md sin cambios.');
} else {
  writeFileSync(join(raiz, 'README.md'), salida);
  if (anagramaSvg) writeFileSync(anaRuta, anagramaSvg);
  console.log('README.md actualizado.');
}
