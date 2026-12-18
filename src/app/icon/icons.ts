// Filled icons: path data from Font Awesome Free 6.7.2 (https://fontawesome.com), icons licensed CC BY 4.0.
// Inlined so the site makes no third-party requests at runtime.

export const ICONS = {
  // Line icons (v2): drawn on a 24px grid, stroked at 1.5px in currentColor.
  'user': { viewBox: '0 0 24 24', stroke: true, path: 'M15.5 8a3.5 3.5 0 1 1-7 0a3.5 3.5 0 1 1 7 0M5 20c1.2-3.6 4-5.5 7-5.5s5.8 1.9 7 5.5' },
  'window': { viewBox: '0 0 24 24', stroke: true, path: 'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM3 9h18M8 4v5' },
  'briefcase': { viewBox: '0 0 24 24', stroke: true, path: 'M5 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12.5h18' },
  'code': { viewBox: '0 0 24 24', stroke: true, path: 'M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 6l-3 12' },
  'mail': { viewBox: '0 0 24 24', stroke: true, path: 'M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM4 7l8 6 8-6' },
  'copy': { viewBox: '0 0 24 24', stroke: true, path: 'M10 8h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zM16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2' },
  'check': { viewBox: '0 0 24 24', stroke: true, path: 'M5 12.5l4.5 4.5L19 7.5' },
  'external': { viewBox: '0 0 24 24', stroke: true, path: 'M14 5h5v5M19 5l-8 8M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4' },
  'arrow-up-right': { viewBox: '0 0 24 24', stroke: true, path: 'M8 16L16 8M9 8h7v7' },
  'arrow-down': { viewBox: '0 0 24 24', stroke: true, path: 'M12 4v11M7 10l5 5 5-5M5 20h14' },
  'file': { viewBox: '0 0 24 24', stroke: true, path: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h4' },
  'linkedin': { viewBox: '0 0 24 24', stroke: true, path: 'M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM8 10.5V17M8 7.25v.01M12 17v-6.5M12 13.5c0-1.8 1.2-3 2.6-3S17 11.5 17 13v4' },
  'chevron-down': { viewBox: '0 0 24 24', stroke: true, path: 'M6 9l6 6 6-6' },
  'pause': { viewBox: '0 0 24 24', stroke: true, path: 'M9 6v12M15 6v12' },
  'play': { viewBox: '0 0 24 24', stroke: true, path: 'M8 5.5v13l10-6.5z' },
  // GitHub mark (Octicons, MIT): a brand mark, filled, kept monochrome.
  'github': { viewBox: '0 0 16 16', path: 'M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z' },
} as const;

export type IconName = keyof typeof ICONS;
