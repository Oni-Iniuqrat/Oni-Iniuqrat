# Guía para editar tu plataforma

Todo se edita desde GitHub, sin instalar nada: abre el archivo, pulsa el lápiz (✏️), cambia el texto y pulsa **Commit changes**. En 1–2 minutos se actualizan el sitio y la portada del perfil.

## Dónde está cada cosa

| Quiero cambiar… | Archivo |
|---|---|
| Mi presentación, intereses y líneas de investigación | `content/identidad/perfil.md` |
| El lema de la portada | `content/identidad/perfil.md` → línea `lema:` |
| Anagrama I · GATEEA (letras y palabras) | `config/site.json` → `anagrama` |
| Qué secciones se ven, su orden y sus títulos | `config/site.json` → `secciones` |
| Botones de la barra Explorar | las dos primeras secciones visibles (nombre corto en `corto`); el resto va en «Otros» |
| Colores del tema y de la capa del avatar | `config/site.json` → `tema` |
| Frases y mensaje secreto del easter egg | `config/site.json` → `easter_eggs` |
| Orden de las diapositivas | `presentaciones/principal.json` |
| Historial de cambios (oculto en el sitio) | `docs/evolution-log.md` |
| Próximos objetivos (ocultos en el sitio) | `docs/pendientes.md` |
| Estadísticas de GitHub | se generan solas cada día (`tools/build-stats.mjs`, Action «Actualizar estadísticas de GitHub») |

La portada del perfil (`README.md`) se genera sola: **no la edites a mano**, cambia los archivos de arriba.

Para volver a mostrar Evolution Log o Próximos objetivos, pon `"visible": true` en su sección de `config/site.json`. Para actualizar las estadísticas al momento: pestaña **Actions** → «Actualizar estadísticas de GitHub» → **Run workflow**. Solo se leen datos públicos con la API oficial de GitHub; no se usan servicios de terceros.

## Ejemplos

**Añadir intereses** en `content/identidad/perfil.md`:

```markdown
## Intereses

- Ciberseguridad
- Videojuegos retro
```

Cada `##` con contenido aparece en el sitio, como diapositiva en el modo presentar y en la portada del perfil. Las partes vacías no se muestran.

**Añadir una frase al easter egg** en `config/site.json`:

```json
"frases": ["¡Wazzaaaaa!", "¡Ardiente!", "¡Bazinga!", "Tu nueva frase"]
```

Respeta las comillas y las comas: si el JSON queda mal escrito, el sitio no carga.

**Mostrar una sección oculta**: en `config/site.json`, cambia `"visible": false` por `"visible": true`.

**Marcar un objetivo como hecho** en `docs/pendientes.md`: cambia `- [ ]` por `- [x]`.

## Formato de texto (Markdown)

- `## Título` crea un apartado.
- `- elemento` crea una lista.
- `**negrita**`, `*cursiva*`, `` `código` ``.
- `[texto](https://enlace)` crea un enlace.

## Si cambias el diseño o el código

Si editas archivos de `app/`, sube el número `?v=` en `index.html` (por ejemplo `?v=20261220`). Así nadie ve la versión antigua guardada en su navegador.

## Atajos

- Oni asoma por cualquier borde de la ventana (izquierda, derecha, arriba o abajo), casi siempre cerca de donde tienes el puntero. Asoma solo a los ~25 s y luego cada 1–2 minutos (`easter_eggs.primera_aparicion_segundos` e `intervalo_segundos`). Escribe **oni** para llamarlo cuando quieras; funciona aunque pauses las animaciones. El icono del fantasma apaga las sorpresas.
- La pista animada de la portada se puede conducir con ↑ ↓, el ratón o el dedo. El juego completo solo se abre desde el easter egg: pulsando a Oni cuando asoma o escribiendo **turbo**.
- Escribe **turbo** para jugar a Carrera digital (← → para moverte, Espacio para empezar, P para pausar). Cada 15 segundos sube de nivel y aumenta la velocidad (ajustable en `app/js/carrera.js`: `SEG_NIVEL`, `VEL_SALTO`, `VEL_MAX`). Cada 7 s aparece una alcantarilla justo donde más se ha quedado tu coche en los últimos segundos (un carril o una línea punteada) y cada 90 s un coche arcoíris: al tocarlo, tu coche es inmune a los demás coches durante 10 s (no a bordes ni alcantarillas). Tocar el borde de la pista es choque. Ajustes: `SEG_ALCANTARILLA`, `SEG_ARCOIRIS`, `ESCUDO`. El código se cambia en `config/site.json` → `easter_eggs.codigo_juego`.
- En el modo presentar: ← → para moverte, **Esc** para salir.
- Enlace directo a la presentación: `https://oni-iniuqrat.github.io/Oni-Iniuqrat/#presentar`
