---
name: "Voice Studio"
description: "Warm light editorial design system for Voice Studio, an open-source in-browser voice-cloning studio for charity fundraising voice-overs."
---

## Overview

Voice Studio is an open-source, 100% local in-browser voice-cloning studio designed for creating charity fundraising voice-overs. The interface embodies a warm, light editorial studio aesthetic: calm, human, and trustworthy, with classic serif warmth paired with clean humanist UI and precision studio instrumentation.

The target audience includes charity organizers, non-profit storytellers, and community advocates who need reliable, studio-grade voice-overs without cloud uploads or technical friction. The UI avoids neon AI clichés, heavy drop shadows, and decorative gradients, relying instead on warm paper surfaces, crisp hairline borders, and terracotta accents for primary actions.

## Colors

The palette is anchored in a warm alabaster canvas (`#FAF8F5`), stepped through crisp white cards (`#FFFFFF`) and warm stone input panels (`#F3EFEA`), separated by subtle charcoal hairline borders (`#18181B17`). Rich terracotta (`#B84A30`) drives primary actions and active voice selection, while deep forest green (`#1F5E4B`) signals local engine readiness.

- **Canvas & Surfaces:** Warm alabaster (`surface`), crisp white (`surface-card`), and warm stone (`surface-elevated`) create gentle, paper-like hierarchy.
- **Primary (Terracotta):** `#B84A30` reserved for primary CTAs (`Generate Voice-Over`, `Save Voice`) and active voice highlights.
- **Status Tokens:** Forest green `#1F5E4B` (`ready`) for local engine readiness; `#DC2626` (`recording`) for active microphone capture.

```yaml
colors:
  surface: "#FAF8F5"
  on-surface: "#18181B"
  on-surface-muted: "#52525B"
  surface-card: "#FFFFFF"
  on-surface-card: "#18181B"
  surface-elevated: "#F3EFEA"
  on-surface-elevated: "#18181B"
  surface-hover: "#E9E4DC"
  primary: "#B84A30"
  on-primary: "#FFFFFF"
  primary-muted: "#FBECE8"
  on-primary-muted: "#8C331D"
  ready: "#1F5E4B"
  on-ready: "#FFFFFF"
  ready-muted: "#E6F2ED"
  on-ready-muted: "#154637"
  recording: "#DC2626"
  on-recording: "#FFFFFF"
  recording-muted: "#FEE2E2"
  on-recording-muted: "#991B1B"
  hairline: "#18181B17"
  hairline-strong: "#18181B2E"
```

## Typography

Voice Studio pairs **Crimson Pro** for editorial titles with **Lato** for warm, legible UI controls and **Source Code Pro** for timers, word counts, durations, and local status badges. All numeric readouts use `tabular-nums` so live timers and scrubbers never jitter.

```yaml
typography:
  display-lg:
    fontFamily: "Crimson Pro"
    fontSize: 36px
    fontWeight: 500
    lineHeight: 42px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Crimson Pro"
    fontSize: 28px
    fontWeight: 500
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Crimson Pro"
    fontSize: 26px
    fontWeight: 500
    lineHeight: 32px
    letterSpacing: -0.25px
  title-lg:
    fontFamily: "Lato"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Lato"
    fontSize: 15px
    fontWeight: 700
    lineHeight: 22px
    letterSpacing: -0.1px
  body-md:
    fontFamily: "Lato"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Lato"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Lato"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Lato"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
```

## Layout & Spacing

Desktop uses a centered 1440px-capped two-column studio workspace with equal-height step panels (`Step 1: Clone a Voice` and `Step 2: Generate Voice-Over`) separated by a 24px gutter. Mobile (`390px`) stacks Step 1 above Step 2 with a 16px page margin and thumb-friendly 44px+ touch targets.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 24px
```

## Elevation & Depth

Depth is achieved strictly through tonal surface stepping (`#FAF8F5` → `#FFFFFF` → `#F3EFEA`) and 1px hairline borders (`rgba(24,24,27,0.09)`). Drop shadows are avoided on cards and inputs; only the modal overlay uses a subtle scrim (`rgba(24,24,27,0.45)`) and crisp hairline border to separate from the workspace below.

## Shapes

Console panels and cards use a clean 12px radius (`md`), inner elevated inputs and buttons use 8px (`DEFAULT`), and status badges, tabs, and voice pills use full pill (`9999px`) or 6px (`sm`) radii.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp and hardware-like. Button and tab transitions settle within 120ms, while modal overlays enter smoothly over 200ms. Active recording waveforms pulse gently at a steady audio-meter cadence; nothing animates purely for decoration.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Calm, direct, and trustworthy. Avoid hype or AI buzzwords.
- **Capitalisation:** Title case for primary section headings (`Clone a Voice`, `Generate Voice-Over`) and primary CTA buttons (`Generate Voice-Over`, `Download WAV`, `Save Voice`); sentence case for helper copy and privacy notes.
- **Numbers & timecodes:** Always use `tabular-nums` in `JetBrains Mono` for timecodes (`00:08 / 00:24`, `00:11 / 00:15`), word counts (`64 words`), and read durations (`~24s`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
