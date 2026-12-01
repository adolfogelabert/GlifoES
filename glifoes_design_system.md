---
name: "ÑStudio — Design System"
description: "Dark-first, precision typographic workbench design system for Spanish font localization and glyph editing."
---

## Overview

ÑStudio is a dark-first, precision typographic workbench built for designers and developers localizing Latin fonts into Spanish. Inspired by classic desktop glyph editors like FontCreator, it modernizes the multi-pane workspace into a clean, distraction-free dark studio with high-contrast glyph grids, crisp vector metric guides, and immediate live-preview feedback.

The visual personality is technical, modern, and competent: deep slate-charcoal surfaces prevent halation against bright vector outlines, restrained cool-blue accents anchor active tools and primary actions, and semantic crimson-red highlights isolate missing or empty Spanish characters (`ñ`, `Ñ`, `á`, `é`, `í`, `ó`, `ú`, `Á`, `É`, `Í`, `Ó`, `Ú`, `ü`, `Ü`, `¿`, `¡`).

## Colors

The palette uses a deep neutral dark surface hierarchy (`#0D0E12` to `#23262D`) paired with a calm technical blue primary (`#B6C6EE`) and high-visibility crimson error roles (`#FF716A` / `#A80619`) reserved strictly for missing or empty Spanish glyphs and validation states.

- **Primary:** Anchors primary actions such as downloading the compiled `.ttf` font and active tool toggles.
- **Error:** Highlights missing or empty essential Spanish glyphs in the glyph map and status counters.
- **Surface tiers:** Step outward from `#0D0E12` canvas to `#111318` side panels, `#17191F` toolbar/cards, and `#1D1F26` interactive controls.

```yaml
colors:
  accent: "#3B82F6"
  success: "#34D399"
  on-success: "#052E16"
  warning: "#FBBF24"
  on-warning: "#451A03"
  light:
    primary: "#495F8B"
    on-primary: "#F9F8FF"
    primary-container: "#B6CCFF"
    on-primary-container: "#2E436E"
    secondary: "#575F72"
    on-secondary: "#F9F8FF"
    secondary-container: "#DBE2F9"
    on-secondary-container: "#4A5264"
    tertiary: "#695781"
    on-tertiary: "#FEF6FF"
    tertiary-container: "#E4CEFF"
    on-tertiary-container: "#54436B"
    error: "#BA1B24"
    on-error: "#FFF7F6"
    error-container: "#FD4E4D"
    on-error-container: "#570007"
    surface: "#FAF9FE"
    surface-dim: "#D8D9E4"
    surface-bright: "#FAF9FE"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F3F3FA"
    surface-container: "#EDEDF6"
    surface-container-high: "#E7E7F1"
    surface-container-highest: "#E0E2ED"
    on-surface: "#2F323A"
    on-surface-variant: "#5C5F68"
    outline: "#787A84"
    outline-variant: "#AFB1BC"
  dark:
    primary: "#B6C6EE"
    on-primary: "#304060"
    primary-container: "#435274"
    on-primary-container: "#D9E3FF"
    secondary: "#BFC6DC"
    on-secondary: "#384052"
    secondary-container: "#343B4D"
    on-secondary-container: "#B8BFD5"
    tertiary: "#EFDFFF"
    on-tertiary: "#5D4C74"
    tertiary-container: "#E4CEFF"
    on-tertiary-container: "#54436B"
    error: "#FF716A"
    on-error: "#490005"
    error-container: "#A80619"
    on-error-container: "#FFB3AD"
    surface: "#0D0E12"
    surface-dim: "#0D0E12"
    surface-bright: "#292C34"
    surface-container-lowest: "#000000"
    surface-container-low: "#111318"
    surface-container: "#17191F"
    surface-container-high: "#1D1F26"
    surface-container-highest: "#23262D"
    on-surface: "#E3E5F0"
    on-surface-variant: "#A9ABB5"
    outline: "#73757E"
    outline-variant: "#454850"
    glifo-bg: "#0B0F17"
    glifo-card: "#131A26"
    glifo-border: "#1E293B"
    glifo-blue: "#2563EB"
    glifo-blue-bright: "#3B82F6"
    glifo-cyan: "#06B6D4"
    glifo-emerald: "#10B981"
    glifo-amber: "#F59E0B"
    glifo-text: "#F8FAFC"
    glifo-muted: "#94A3B8"
```

## Typography

**Red Hat Text** provides clean geometric precision for headings and panel titles. **Instrument Sans** handles UI labels and tool controls with open apertures and crisp legibility at compact sizes. **Red Hat Mono** renders Unicode codepoints, coordinates (`X/Y`), scale percentages, rotation angles, and advance widths with `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 48px
    fontWeight: 700
    lineHeight: 56px
    letterSpacing: -1px
  display-lg-mobile:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Red Hat Text"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-sm:
    fontFamily: "Red Hat Text"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  title-sm:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.1px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Red Hat Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

A full-width desktop workbench layout (`1280px+`) using a 3-zone CSS Grid shell: a sticky top toolbar (`header`) for font loading, live Spanish preview, and `.ttf` export; a left glyph map sidebar (`aside`); and a central interactive vector canvas paired with a right-hand glyph repair inspector. A strict 4px/8px spacing grid keeps dense numeric controls aligned.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 16px
```

## Elevation & Depth

Tonal layering and subtle 1px `outline-variant` hairlines separate the three workbench zones without heavy drop shadows. The central glyph canvas sits at `dark-surface` (`#0D0E12`), flanked by `dark-surface-container-low` (`#111318`) panels and `dark-surface-container` (`#17191F`) toolbars and cards.

## Shapes

Crisp, technical corner radii: `6px` (`DEFAULT`) for buttons and inputs, `8px` (`md`) for glyph cells and inspector cards, and `4px` (`sm`) for badges and keycaps.

```yaml
rounded:
  sm: 4px
  DEFAULT: 6px
  md: 8px
  lg: 12px
  full: 9999px
```

## Motion & Micro-interaction

Instant, mechanical feedback for tool selections and glyph cell hover (`100ms ease-out`), with zero decorative looping animations.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

All interface copy is in clear, direct Spanish tailored to typographers and designers:

- **Tone:** Technical, concise, action-oriented.
- **Capitalisation:** Sentence case for buttons and labels (`Cargar fuente`, `Descargar .ttf`, `Faltantes en Español`, `Clonar desde letra base`, `Importar SVG`).
- **Numeric precision:** Coordinates, percentages, angles, and advance widths use `tabular-nums` and explicit units (`px`, `%`, `°`, `u`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
