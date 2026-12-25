/** Ícones de uma família só: 24 x 24, traço de 2, pontas redondas. */
const svg = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d.replace(/<(path|circle|rect) /g, '<$1 pathLength="1" ')}</svg>`;

export const ICON = {
  help: svg('<circle cx="12" cy="12" r="9"/><path d="M9.3 9.3a2.8 2.8 0 1 1 4 2.5c-.9.5-1.3 1-1.3 1.9M12 17v.01"/>'),
  prefs: svg('<path d="M4 8h8M18 8h2M4 16h2M12 16h8"/><circle cx="15" cy="8" r="2.6"/><circle cx="9" cy="16" r="2.6"/>'),
  pause: svg('<path d="M9 6v12M15 6v12"/>'),
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  up: svg('<path d="M12 20V5M6 11l6-6 6 6"/>'),
  down: svg('<path d="M12 4v15M6 13l6 6 6-6"/>'),
  load: svg('<path d="M6 5v10a4 4 0 0 0 8 0V5M9.5 9.5L14 5l4.5 4.5"/>'),
  arc: svg('<path d="M5 20C4 10 10 5.5 19 5.5M15 2l4 3.5L15.5 10"/>'),
  still: svg('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/>'),
  hold: svg('<rect x="6.5" y="3" width="11" height="18" rx="5.5"/><path d="M12 3v7M6.5 10h11"/>'),
};
