/* Les dessins des commandes du tableau de bord : un trait, 24 × 24, lisibles à 26 points. */
const t = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const ICO = {
  volant: t('<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="2.5"/><path d="M12 14.6v6M4 14l5.6-1.3M20 14l-5.6-1.3"/>'),
  film: t('<rect x="3.2" y="5" width="17.6" height="14" rx="3.6"/><path d="m10.2 9 5 3-5 3Z" fill="currentColor"/>'),
  test: t('<circle cx="12" cy="13.2" r="7.6"/><path d="M12 9v4.2l2.8 1.8M9.6 2.8h4.8M12 2.8v2.6"/>'),
  questions: t('<path d="M9 9a3 3 0 1 1 4.3 2.7c-.9.5-1.3 1-1.3 2"/><circle cx="12" cy="17" r=".7" fill="currentColor"/><circle cx="12" cy="12" r="9"/>'),
  liste: t('<path d="M9.4 6.4h10.4M9.4 12h10.4M9.4 17.6h10.4"/><path d="M4.4 6.4h.01M4.4 12h.01M4.4 17.6h.01" stroke-width="3"/>'),
  memo: t('<path d="M6 4.4h12a1 1 0 0 1 1 1V20l-7-4-7 4V5.4a1 1 0 0 1 1-1Z"/><path d="M9 9h6"/>'),
  etoile: t('<path d="m12 3.6 2.6 5.3 5.8.9-4.2 4.1 1 5.8L12 17l-5.2 2.7 1-5.8-4.2-4.1 5.8-.9Z"/>'),
  jour: t('<circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>'),
  erreurs: t('<path d="M4.2 12a7.8 7.8 0 1 0 2.4-5.6"/><path d="M4 3.8v4.4h4.4"/><path d="m9.8 9.8 4.4 4.4M14.2 9.8l-4.4 4.4"/>'),
  examen: t('<rect x="4.6" y="3.4" width="14.8" height="17.2" rx="3"/><path d="M8.4 8.2h7.2M8.4 12h4.2"/><path d="m11.6 16.4 1.8 1.8 3.4-3.8"/>'),
  rapide: t('<path d="M13.2 2.8 5.4 13.4h5.4l-1 7.8 8.4-11.2h-5.6Z"/>'),
  themes: t('<rect x="3.8" y="3.8" width="7" height="7" rx="2"/><rect x="13.2" y="3.8" width="7" height="7" rx="2"/><rect x="3.8" y="13.2" width="7" height="7" rx="2"/><path d="M16.7 13.4v6.6M13.4 16.7H20"/>'),
  defis: t('<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9Z"/><path d="m4.4 7.7 7.6 4.3 7.6-4.3M12 12v8.6"/>'),
  ami: t('<circle cx="8.4" cy="8.4" r="3.2"/><path d="M2.8 19c.4-3.4 2.6-5.2 5.6-5.2s5.2 1.8 5.6 5.2"/><circle cx="16.8" cy="9.2" r="2.6"/><path d="M16.4 13.8c2.7-.1 4.5 1.5 4.8 4.2"/>'),
  aide: t('<path d="M9.4 18.2h5.2M10.2 21h3.6"/><path d="M8.8 15.4c0-1.6-2.8-2.8-2.8-6.2a6 6 0 0 1 12 0c0 3.4-2.8 4.6-2.8 6.2Z"/>'),
  refaire: t('<path d="M4.2 12a7.8 7.8 0 1 0 2.4-5.6"/><path d="M4 3.8v4.4h4.4"/>'),
  permis: t('<rect x="3" y="5.5" width="18" height="13" rx="3"/><circle cx="8.6" cy="10.8" r="1.9"/><path d="M5.8 15.6c.6-1.7 5-1.7 5.6 0M14.4 10h3.4M14.4 13.6h3.4"/>'),
  auto: t('<path d="M3.6 16.4v-3.2c0-1 .6-1.8 1.6-2l1.2-.3 1.5-3.4c.4-.9 1.2-1.5 2.2-1.5h4c1 0 1.9.6 2.3 1.5l1.4 3.3 1 .3c1 .2 1.7 1 1.7 2.1v3.2Z"/><path d="M6.4 10.9h11.2"/><circle cx="7.6" cy="16.6" r="1.9" fill="currentColor"/><circle cx="16.4" cy="16.6" r="1.9" fill="currentColor"/>'),
  monde: t('<circle cx="12" cy="12" r="8.8"/><path d="M3.4 12h17.2M12 3.2c-5 5.2-5 12.4 0 17.6M12 3.2c5 5.2 5 12.4 0 17.6"/>'),
  fini: t('<path d="M5.6 21V4M5.6 5h11.8l-2 3.6 2 3.6H5.6"/>'),
  ok: t('<circle cx="12" cy="12" r="8.8"/><path d="m8 12.4 2.8 2.8 5.4-6"/>'),
  ko: t('<circle cx="12" cy="12" r="8.8"/><path d="m9 9 6 6M15 9l-6 6"/>')
};
