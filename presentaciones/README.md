# Presentaciones

Cada presentación es un archivo `.json` que elige y ordena secciones de `config/site.json`. No copia contenido: lo referencia.

```json
{
  "titulo": "Nombre de la presentación",
  "diapositivas": [
    { "tipo": "portada" },
    { "seccion": "perfil" },
    { "tipo": "cierre", "texto": "Gracias." }
  ]
}
```

- `{ "seccion": "<id>" }` usa el `.md` de esa sección. Cada `##` del Markdown se convierte en una diapositiva; las partes vacías se omiten.
- `{ "tipo": "portada" }` muestra el avatar, el pseudónimo y el lema.
- `{ "tipo": "cierre", "texto": "…" }` cierra la presentación.

La presentación principal se indica en `config/site.json` → `presentacion_principal`.
