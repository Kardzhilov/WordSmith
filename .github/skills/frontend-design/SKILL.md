---
name: frontend-design
description: "Use when designing or refining WordSmith frontend UI, MUI layouts, dashboards, modals, forms, combat tools, and responsive interaction states."
argument-hint: "Describe the UI surface or flow"
---
# Frontend Design

WordSmith is a TTRPG companion app for repeated use during play. Favor calm, information-dense, accessible interfaces over marketing-style presentation.

## Direction

- Prioritize fast scanning, clear hierarchy, and predictable controls.
- Use MUI components, `sx`, and existing app patterns before inventing new primitives.
- Keep cards for repeated items, dialogs, and framed tools. Do not nest cards inside cards.
- Use icons for common tool actions when available and provide labels or tooltips where needed.
- Make loading, empty, error, and disabled states intentional.
- Preserve keyboard navigation and visible focus.

## Responsive Behavior

- Use stable dimensions for boards, grids, toolbars, counters, and tiles.
- Ensure text fits inside buttons and compact controls at mobile widths.
- Avoid viewport-scaled font sizes and negative letter spacing.
- Verify important flows with Playwright or browser inspection.

## Visual Tone

The app can feel adventurous, but operational screens should stay usable at the table: restrained contrast, legible typography, clear affordances, and no decorative effects that obscure information.
