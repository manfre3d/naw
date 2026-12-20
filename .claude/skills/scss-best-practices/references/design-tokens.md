# Design Tokens Reference

## Token inventory (defined in `src/styles.scss`, v3)

One light palette: ink, paper and flat comic colours. `styles.scss` is the source of truth, with values and contrast notes: check it before adding a token. What each kind of information looks like is in CLAUDE.md ("Styling").

### Colors
| Token | Use |
|---|---|
| `--color-ink`, `--color-text`, `--color-border` | Outlines, shadows, text |
| `--color-paper`, `--color-surface`, `--color-on-accent` | Panels, text on red |
| `--color-surface-2` | Quiet fill inside a panel |
| `--color-muted` | Secondary text on paper; not on the sky |
| `--color-bg` | The sky, where no scene shows |
| `--color-sun`, `--color-sun-dots` | The bars and the dates, nothing else |
| `--color-accent`, `-text`, `-solid`, `-hover` | Links, the primary action, what is picked, results |
| `--color-night`, `--color-sky`, `--color-sky-light`, `--color-sun-disc`, `--color-beam` | Grounds of the pages |

### Lines, type, spacing
| Token | Use |
|---|---|
| `--line`, `--line-thin` | Ink outlines (4px and 3px; thinner on compact screens) |
| `--shadow`, `--shadow-press` | Hard shadow of a sheet; under what can be pressed |
| `--radius-sm`, `--radius-md` | 2px on buttons, 0 elsewhere |
| `--font-display`, `--font-body` | Bangers (never under 1.375rem), Albert Sans |
| `--text-xs` … `--text-2xl`, `--text-section` | Type scale, topic titles |
| `--space-1` … `--space-8` | 0.25rem … 4rem |

### Layout and motion
| Token | Use |
|---|---|
| `--stage-x`, `--bar-inset`, `--header-h`, `--tabbar-h` | The home page's frame |
| `--stage-h`, `--page-top` | Height of a page, room for the bar (set by the stage) |
| `--strip-slant` | Lean of Experience's panels |
| `--gutter` | Side margin of the legal pages |
| `--transition-fast`, `--transition-base` | Hover, state changes |
| `--turn-duration`, `--ease-turn`, `--swap-duration` | Changes of view |

## Adding a new token

1. Add to `:root` in `src/styles.scss` with a descriptive name
2. Use `var(--your-token)` everywhere — never reference the raw value directly in component files

## Colour scheme

Day and night are two sets of the same tokens in `styles.scss`: `:root` and `:root[data-time='night']`. The visitor switches them; the system's theme is ignored on purpose, so no stylesheet needs `@media (prefers-color-scheme: …)`.
