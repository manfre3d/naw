# Design Tokens Reference

## Token inventory (defined in `src/styles.scss`, v2)

One dark, warm palette taken from the scene. `styles.scss` is the source of truth: check it before adding a token.

### Colors
| Token | Value | Use |
|---|---|---|
| `--color-bg` | `#14100D` | Ground under the scene, opaque bars |
| `--color-surface` | `rgb(28 22 18 / 0.8)` | Cards over the dimmed scene |
| `--color-surface-2` | `#1C1612` | Opaque inset surfaces |
| `--color-border` / `--color-border-strong` | text at 14% / 40% | Dividers, card and control edges |
| `--color-text` | `#F1E8DF` | Body copy (15.6:1 on bg) |
| `--color-muted` | `#B8A99B` | Secondary text, icons (7.4:1 on a card) |
| `--color-accent` (+ `-hover`, `-light`, `-border`, `-border-strong`) | `#F2A477` peach | Links, actions, the active place |
| `--color-accent-text` | `#F2A477` | Accent as text |
| `--color-accent-solid` / `--color-on-accent` | `#F2A477` / `#14100D` | Primary action fill and its text |
| `--color-gold` / `--color-gold-glow` | `#F7C98B` | Light only: ribbons, card glint, picked outline, timeline. Never text, never a fill |
| `--shadow-text` | | Text over the bright scene |

### Spacing, type, radii
| Token | Use |
|---|---|
| `--space-1` … `--space-8` | 0.25rem … 4rem spacing scale |
| `--text-xs` … `--text-2xl` | Type scale |
| `--text-section` | Section titles (h2) |
| `--text-display` | The surname in the hero, nothing else |
| `--radius-sm` / `-md` / `-lg` | 8 / 12 / 18px |

### Motion
| Token | Value | Use |
|---|---|---|
| `--transition-fast` / `--transition-base` | 150ms / 300ms ease | Hover, state changes |
| `--ease-enter`, `--enter-duration`, `--stagger` | 340ms, 50ms | Topic entrance (`.enter`) |
| `--swap-duration` | 220ms | Item switch (`.swap-in`) |

### Layout
| Token | Value | Use |
|---|---|---|
| `--header-h` | 64 / 56 compact / 52 short landscape | Top bar |
| `--tabbar-h` | 0 wide, 64px + safe area compact | Compact tab bar |
| `--scene-photo-h` | 51svh (compact) | Photo band above the hero text |
| `--content-max`, `--gutter`, `--page-max` | | Legal pages' column |

## Adding a new token

1. Add to `:root` in `src/styles.scss` with a descriptive name
2. Use `var(--your-token)` everywhere — never reference the raw value directly in component files

## Colour scheme

The site is dark only (v2): one palette in `:root`, `color-scheme: dark`, no theme toggle. No stylesheet needs `@media (prefers-color-scheme: …)` or `[data-theme]`.
