# Color Theme & Visual Style Guide

A portable, style-only design system extracted from the project's stylesheet (`public/css/style.css`), root layout (`src/app/layout.tsx`), and application views. Copy the tokens and starter CSS below directly into any new website or web app.

---

## 1. Visual Direction

**"Warm Ceramic & Sculptural Orange"** — crisp white and warm off-white surfaces paired with vibrant orange accents (`#FF5A00`), deep hover orange (`#B93D00`), warm gold highlights (`#FFB000`), hairline stone dividers, pill-shaped buttons, generous rounded corners (`20px`–`24px`), soft diffuse elevation shadows, and high-contrast charcoal dark feature cards (`#141415`).

---

## 2. Color Palette

### Brand Accents
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--color-brand-orange` | `#FF5A00` | Primary CTA fill, active tabs, accent borders, focus rings, eyebrow text, indicator dots |
| `--color-deep-orange` | `#B93D00` | Primary button hover fill, active pill text on light orange tint, high-contrast orange text |
| `--color-gold-orange` | `#FFB000` | Brand gradient start stop, warm ambient glow, highlighted graphic accents |
| Brand Hover Glow | `#FF6A00` | Subtle bright orange hover variation |

### Light Marketing Surfaces
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--color-page` | `#FFFFFF` | Primary page background |
| `--color-surface-card` | `#FFFFFF` | Elevated cards, modals, secondary buttons |
| `--color-surface-soft` | `#F7F7F5` | Alternating sections, footer background, muted control surfaces |
| `--color-surface-tint` | `#FFF4EB` | Eyebrow pill backgrounds, callout banners, active hover tints |

### Warm Ceramic App / Dashboard Surfaces
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--app-bg-page` | `#FFF9F5` | Warm porcelain canvas for app / dashboard / admin layouts |
| `--app-bg-card` | `#FFFFFF` | Dashboard cards, sticky app top bar |
| `--app-bg-soft` | `#FFF4EC` | Soft active pills, notification banners, selected filter chips |
| `--app-border` | `#F2E5DC` | Warm hairline card & header borders |
| `--app-badge-border` | `#FFD8BE` | Soft orange-tinted badge borders |

### Dark Feature & Portal Surfaces
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--color-surface-dark` | `#141415` | High-contrast dark CTA cards & feature blocks |
| `--color-surface-dark-card` | `#1D1D20` | Nested cards inside dark blocks |
| `--color-bg-page` | `#0A0A0C` | Full dark-mode page canvas |
| `--color-bg-card` | `#141419` | Dark-mode card surface |
| Dark Control Pill | `#1F1F23` | Embedded input/link pill background on dark surfaces |
| Dark Button Surface | `#2A2A30` | Secondary dark button fill (hover: `#383842`) |

### Text & Inks
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--color-ink` | `#171717` | Primary headings, primary button default text, strong emphasis |
| App Ink | `#18181B` | Primary body/heading text inside dashboard views |
| `--color-ink-muted` | `#52525B` | Body paragraphs, descriptions, navigation links |
| `--color-ink-subtle` | `#71717A` | Captions, metadata, helper notes, section micro-labels |
| `--color-ink-inverse` | `#FFFFFF` | Text on dark cards and hovered primary buttons |
| `--color-text-main` (Dark) | `#F7F7F5` | Primary text on dark portal pages |
| Dark Secondary Text | `#D4D4D8` | Dark-mode button/control labels |
| `--color-text-muted` (Dark) | `#A1A1AA` | Body copy & muted text on dark surfaces |

### Borders & Dividers
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--color-divider` | `#E7E7E5` | Default card, input, button, and section borders |
| `--color-divider-subtle` | `#F0F0EE` | Inner dividers, list row separators |
| Hover Border (Card / Btn) | `#D5D5D3` / `#D4D4D8` | Subtle border darkening on hover |
| `--color-divider-dark` | `#2A2A2D` | Borders on `#141415` dark cards |
| `--color-border-subtle` (Dark) | `#23232C` | Subtle borders on dark portal cards |
| Dark Control Borders | `#333338` / `#3F3F46` | Outlines on dark pills and buttons |

### Semantic Status Colors
| State | Text / Ink | Accent / Border | Soft Background |
| :--- | :--- | :--- | :--- |
| **Success** | `#166534` / `#065F46` | `#10B981` / `#16A34A` | `#DCFCE7` |
| **Warning** | `#92400E` / `#9A3412` | `#F59E0B` / `#FED7AA` | `#FEF3C7` / `#FFF7ED` |
| **Danger / Error** | `#B91C1C` | `#EF4444` / `#DC2626` / `#FECACA` | `#FEF2F2` |
| **Danger (Dark UI)** | `#F87171` | `#EF4444` | `rgba(239, 68, 68, 0.14)` |
| **Info** | `#0284C7` / `#2563EB` | `#2563EB` | `#EFF6FF` / `#E0F2FE` |

---

## 3. Gradients, Glows & Glassmorphism

```css
/* Signature Brand Gradient (text highlights, featured pillars, badges) */
--gradient-brand: linear-gradient(135deg, #FFB000 0%, #FF5A00 100%);
--gradient-brand-vertical: linear-gradient(180deg, #FFB000 0%, #FF5A00 100%);

/* Soft Ceramic Card Surface */
--gradient-ceramic: linear-gradient(145deg, #FFFFFF 0%, #F7F7F5 100%);

/* Ambient Radial Glows */
--gradient-glow: radial-gradient(circle at 50% 50%, rgba(255, 90, 0, 0.12) 0%, rgba(255, 90, 0, 0) 70%);

/* Hero Background Subtle Dual Warmth */
--bg-hero-ambient:
  radial-gradient(circle at 80% 20%, rgba(255, 90, 0, 0.05) 0%, rgba(255, 255, 255, 0) 60%),
  radial-gradient(circle at 10% 70%, rgba(255, 176, 0, 0.03) 0%, rgba(255, 255, 255, 0) 50%);

/* Dark CTA Card Top Ambient Glow */
--bg-dark-glow: radial-gradient(circle, rgba(255, 90, 0, 0.18) 0%, rgba(20, 20, 21, 0) 70%);

/* Frosted Glass Sticky Header */
--glass-header-bg: rgba(255, 255, 255, 0.92);
--glass-header-scrolled-bg: rgba(255, 255, 255, 0.96);
--glass-header-blur: blur(12px);

/* Modal & Drawer Backdrops */
--backdrop-drawer: rgba(15, 15, 17, 0.45);  /* backdrop-filter: blur(4px) */
--backdrop-modal: rgba(15, 15, 17, 0.65);   /* backdrop-filter: blur(8px) */
```

---

## 4. Typography

### Font Pairing (Google Fonts)
- **Headings & UI Controls:** `Manrope` (`500`, `600`, `700`, `800`)
- **Body Copy & Forms:** `Inter` (`300`, `400`, `500`, `600`, `700`)

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link
  href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Manrope:wght@500;600;700;800&display=swap"
  rel="stylesheet"
/>
```

### Type Scale & Hierarchy
| Element | Font | Size | Weight | Line Height | Tracking |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Hero Headline (`H1`)** | `Manrope` | `clamp(1.85rem, 7.2vw, 4.2rem)` | `800` | `1.08` | `-0.03em` |
| **Section Title (`H2`)** | `Manrope` | `clamp(1.75rem, 5.2vw, 3rem)` | `700` | `1.15` | `-0.02em` |
| **Dark CTA Title** | `Manrope` | `clamp(1.75rem, 5.5vw, 3.4rem)` | `800` | `1.15` | `-0.025em` |
| **Modal / Card Title** | `Manrope` | `clamp(1.25rem, 4.5vw, 1.5rem)` | `800` | `1.25` | `-0.02em` |
| **Lead / Hero Intro** | `Inter` | `clamp(1rem, 2.5vw, 1.1875rem)` | `400` | `1.65` | `0` |
| **Body Copy** | `Inter` | `1.0625rem` (`17px`) | `400` | `1.65` | `0` (`max-width: 68ch`) |
| **Buttons / Nav Links** | `Manrope` | `0.9375rem` (`15px`) | `600`–`700` | `1.2` | `0` |
| **Eyebrow Pill** | `Manrope` | `0.8125rem` (`13px`) | `700` | `1.2` | `+0.08em` (`uppercase`) |
| **Micro Badge / Label** | `Manrope` | `0.6875rem`–`0.75rem` | `600`–`700` | `1.2` | `+0.04em`–`+0.06em` |

---

## 5. Shape, Elevation, Layout & Motion

### Border Radii
- `--radius-sm`: `8px` (compact tags, small chips)
- `--radius-md`: `14px` (form inputs, banners, icon buttons)
- `--radius-lg`: `20px` (control bars, mobile cards/modals)
- `--radius-xl`: `24px` (feature cards, pricing cards, modals, dark CTA card)
- `--radius-full`: `9999px` (buttons, eyebrows, segmented toggles, badges)

### Shadows
- `--shadow-sm`: `0 1px 3px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.02)`
- `--shadow-md`: `0 4px 16px -2px rgba(0, 0, 0, 0.06), 0 2px 6px -1px rgba(0, 0, 0, 0.03)`
- `--shadow-lg`: `0 16px 36px -4px rgba(0, 0, 0, 0.08), 0 4px 12px -2px rgba(0, 0, 0, 0.04)`
- `--shadow-orange`: `0 12px 30px -4px rgba(255, 90, 0, 0.22)`
- **Dark Card / Modal Shadow:** `0 24px 60px -12px rgba(0, 0, 0, 0.25)`
- **Focus Ring (Inputs):** `0 0 0 3px rgba(255, 90, 0, 0.12)` + border `#FF5A00`
- **Keyboard Focus Outline:** `2px solid #FF5A00` with `outline-offset: 3px`

### Spacing & Breakpoints
- **Max Container Width:** `1200px`
- **Horizontal Gutters:** `32px` desktop · `20px` tablet/mobile (`<= 768px`) · `16px` compact (`<= 480px`)
- **Section Vertical Padding:** `100px` desktop · `56px` tablet (`<= 768px`) · `48px` compact (`<= 480px`)
- **Sticky Header Height:** `76px` default → `68px` scrolled (`64px` → `60px` on mobile)
- **Touch Targets:** Minimum `44px`–`48px` height on all interactive buttons & links
- **Responsive Breakpoints:** `480px`, `600px`, `640px`, `768px`, `860px` (desktop nav switch), `992px` (multi-column grids), `1024px`

### Transitions & Easing
- **Signature Easing:** `cubic-bezier(0.16, 1, 0.3, 1)` (snappy exponential ease-out)
- `--transition-fast`: `160ms cubic-bezier(0.16, 1, 0.3, 1)` (buttons, hovers, focus)
- `--transition-normal`: `250ms cubic-bezier(0.16, 1, 0.3, 1)` (cards, header, modals)
- `--transition-slow`: `450ms cubic-bezier(0.16, 1, 0.3, 1)` (section reveals)

---

## 6. Drop-In Reusable CSS (`theme.css`)

Copy and paste this block into your new project's stylesheet to immediately adopt the full theme and core UI primitives.

```css
/* ==========================================================================
   Warm Ceramic & Sculptural Orange — Standalone Theme Starter
   ========================================================================== */

:root {
  /* Light Marketing Surfaces */
  --color-page: #FFFFFF;
  --color-surface-soft: #F7F7F5;
  --color-surface-tint: #FFF4EB;
  --color-surface-card: #FFFFFF;

  /* Warm Ceramic App Surfaces */
  --app-bg-page: #FFF9F5;
  --app-bg-card: #FFFFFF;
  --app-bg-soft: #FFF4EC;
  --app-border: #F2E5DC;

  /* Dark Feature & Portal Surfaces */
  --color-surface-dark: #141415;
  --color-surface-dark-card: #1D1D20;
  --color-bg-page: #0A0A0C;
  --color-bg-card: #141419;
  --color-text-main: #F7F7F5;
  --color-text-muted: #A1A1AA;
  --color-border-subtle: #23232C;

  /* Light Text & Inks */
  --color-ink: #171717;
  --color-ink-muted: #52525B;
  --color-ink-subtle: #71717A;
  --color-ink-inverse: #FFFFFF;

  /* Brand Accents */
  --color-brand-orange: #FF5A00;
  --color-deep-orange: #B93D00;
  --color-gold-orange: #FFB000;
  --gradient-brand: linear-gradient(135deg, #FFB000 0%, #FF5A00 100%);
  --gradient-glow: radial-gradient(circle at 50% 50%, rgba(255, 90, 0, 0.12) 0%, rgba(255, 90, 0, 0) 70%);

  /* Semantic Status */
  --color-success: #10B981;
  --color-success-bg: #DCFCE7;
  --color-success-ink: #166534;
  --color-warning: #F59E0B;
  --color-warning-bg: #FEF3C7;
  --color-warning-ink: #92400E;
  --color-danger: #EF4444;
  --color-danger-bg: #FEF2F2;
  --color-danger-ink: #B91C1C;
  --color-info: #2563EB;
  --color-info-bg: #EFF6FF;

  /* Borders & Dividers */
  --color-divider: #E7E7E5;
  --color-divider-subtle: #F0F0EE;
  --color-divider-dark: #2A2A2D;

  /* Typography */
  --font-heading: 'Manrope', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  --font-body: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;

  /* Radii */
  --radius-sm: 8px;
  --radius-md: 14px;
  --radius-lg: 20px;
  --radius-xl: 24px;
  --radius-full: 9999px;

  /* Shadows */
  --shadow-sm: 0 1px 3px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.02);
  --shadow-md: 0 4px 16px -2px rgba(0, 0, 0, 0.06), 0 2px 6px -1px rgba(0, 0, 0, 0.03);
  --shadow-lg: 0 16px 36px -4px rgba(0, 0, 0, 0.08), 0 4px 12px -2px rgba(0, 0, 0, 0.04);
  --shadow-orange: 0 12px 30px -4px rgba(255, 90, 0, 0.22);

  /* Layout */
  --max-width: 1200px;
  --gutter-desktop: 32px;
  --gutter-mobile: 20px;
  --gutter-compact: 16px;

  /* Motion */
  --transition-fast: 160ms cubic-bezier(0.16, 1, 0.3, 1);
  --transition-normal: 250ms cubic-bezier(0.16, 1, 0.3, 1);
  --transition-slow: 450ms cubic-bezier(0.16, 1, 0.3, 1);
}

/* Base & Typography */
*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  -webkit-tap-highlight-color: rgba(255, 90, 0, 0.12);
}

html {
  font-family: var(--font-body);
  color: var(--color-ink);
  background-color: var(--color-page);
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  scroll-behavior: smooth;
}

h1, h2, h3, h4, h5, h6 {
  font-family: var(--font-heading);
  color: var(--color-ink);
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: -0.02em;
  text-wrap: balance;
}

p {
  color: var(--color-ink-muted);
  font-size: 1.0625rem;
  line-height: 1.65;
  max-width: 68ch;
}

/* Keyboard Focus Ring */
button:focus-visible,
a:focus-visible,
input:focus-visible,
textarea:focus-visible {
  outline: 2px solid var(--color-brand-orange);
  outline-offset: 3px;
}

/* Container & Sections */
.container {
  width: 100%;
  max-width: var(--max-width);
  margin: 0 auto;
  padding: 0 var(--gutter-desktop);
}

.section {
  padding: 100px 0;
}

.section-soft {
  background-color: var(--color-surface-soft);
}

@media (max-width: 768px) {
  .container { padding: 0 var(--gutter-mobile); }
  .section { padding: 56px 0; }
}

@media (max-width: 480px) {
  .container { padding: 0 var(--gutter-compact); }
  .section { padding: 48px 0; }
}

/* Frosted Glass Sticky Header */
.site-header {
  position: sticky;
  top: 0;
  z-index: 1000;
  background-color: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid transparent;
  transition: all var(--transition-normal);
}

.site-header.is-scrolled {
  background-color: rgba(255, 255, 255, 0.96);
  border-bottom-color: var(--color-divider);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.04);
}

/* Gradient Accent Text */
.highlight-accent {
  color: var(--color-brand-orange);
  background: var(--gradient-brand);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

/* Eyebrow Pill */
.section-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: var(--font-heading);
  font-size: 0.8125rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--color-brand-orange);
  background-color: var(--color-surface-tint);
  border: 1px solid rgba(255, 90, 0, 0.15);
  padding: 6px 14px;
  border-radius: var(--radius-full);
}

/* Buttons */
.btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 48px;
  padding: 12px 24px;
  border-radius: var(--radius-full);
  border: 1px solid transparent;
  background-color: var(--color-brand-orange);
  color: var(--color-ink);
  font-family: var(--font-heading);
  font-size: 0.9375rem;
  font-weight: 700;
  box-shadow: 0 2px 8px rgba(255, 90, 0, 0.25);
  transition: all var(--transition-fast);
  cursor: pointer;
}

.btn-primary:hover {
  background-color: var(--color-deep-orange);
  color: var(--color-ink-inverse);
  transform: translateY(-1px);
  box-shadow: 0 4px 14px rgba(185, 61, 0, 0.35);
}

.btn-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 48px;
  padding: 12px 22px;
  border-radius: var(--radius-full);
  border: 1px solid var(--color-divider);
  background-color: var(--color-surface-card);
  color: var(--color-ink);
  font-family: var(--font-heading);
  font-size: 0.9375rem;
  font-weight: 600;
  box-shadow: var(--shadow-sm);
  transition: all var(--transition-fast);
  cursor: pointer;
}

.btn-secondary:hover {
  background-color: var(--color-surface-soft);
  border-color: #D4D4D8;
  transform: translateY(-1px);
}

/* Cards */
.card-base {
  background-color: var(--color-surface-card);
  border: 1px solid var(--color-divider);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-sm);
  transition: transform var(--transition-normal), box-shadow var(--transition-normal), border-color var(--transition-normal);
}

.card-base:hover {
  border-color: #D5D5D3;
  box-shadow: var(--shadow-md);
}

.card-featured {
  border: 2px solid var(--color-brand-orange);
  box-shadow: var(--shadow-orange);
}

/* Dark Spotlight Card */
.card-dark {
  position: relative;
  overflow: hidden;
  background-color: var(--color-surface-dark);
  border: 1px solid var(--color-divider-dark);
  border-radius: var(--radius-xl);
  color: var(--color-ink-inverse);
  box-shadow: 0 24px 60px -12px rgba(0, 0, 0, 0.25);
}

/* Form Inputs */
.form-input,
.form-textarea {
  width: 100%;
  padding: 12px 14px;
  border: 1px solid var(--color-divider);
  border-radius: var(--radius-md);
  font-family: var(--font-body);
  font-size: 1rem;
  color: var(--color-ink);
  background: #FFFFFF;
  transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
}

.form-input:focus,
.form-textarea:focus {
  border-color: var(--color-brand-orange);
  box-shadow: 0 0 0 3px rgba(255, 90, 0, 0.12);
  outline: none;
}

/* Respect Reduced Motion */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```
