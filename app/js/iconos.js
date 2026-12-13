// Iconos SVG en línea (trazo, 24×24). Sin dependencias externas.
(function () {
  const s = d => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  window.ICONOS = {
    pausa: s('<circle cx="12" cy="12" r="9"/><path d="M10 9v6M14 9v6"/>'),
    play: s('<circle cx="12" cy="12" r="9"/><path d="M10 8.5l5 3.5-5 3.5z"/>'),
    presentar: s('<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M12 16v4M8 20h8M10 8l4 2-4 2z"/>'),
    anterior: s('<path d="M15 6l-6 6 6 6"/>'),
    siguiente: s('<path d="M9 6l6 6-6 6"/>'),
    expandir: s('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
    contraer: s('<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>'),
    sorpresa: s('<path d="M6 20V10a6 6 0 0 1 12 0v10l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5z"/><circle cx="10" cy="10.5" r="1" fill="currentColor"/><circle cx="14" cy="10.5" r="1" fill="currentColor"/>'),
    sorpresa_no: s('<path d="M6 20V10a6 6 0 0 1 12 0v10l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5z"/><path d="M4 4l16 16"/>'),
    cerrar: s('<path d="M6 6l12 12M18 6L6 18"/>')
  };
})();
