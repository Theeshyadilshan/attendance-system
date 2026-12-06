# DESIGN.md — Anti-Slop UI Rules

## 1. Visual Identity & Palette
- **Do NOT use** purple/indigo accents, cyan-to-violet gradients, or generic dark-mode neon glows.
- **Background:** `#FAFAFA` (light) / `#0F1115` (dark)
- **Surface / Cards:** `#FFFFFF` (light) / `#161920` (dark) with `1px solid #E5E7EB` (no heavy drop shadows).
- **Primary Ink:** `#111827` (high contrast; never use gray text on colored backgrounds).
- **Accent (Use sparingly for primary CTAs only):** `#0F766E` (Deep Teal) or your brand hex.

## 2. Typography
- **Do NOT use** Inter, Roboto, or default system sans for headings.
- **Headings:** `'Plus Jakarta Sans'`, `'Instrument Sans'`, or `'Geist'` — tight tracking (`-0.02em`), crisp hierarchy.
- **Body / Data:** `'Geist'` or `'DM Sans'`; use `tabular-nums` for numbers and metrics.
- **No** ALL-CAPS eyebrow labels above every heading.

## 3. Layout & Components
- **No cards inside cards.** Use whitespace, subtle dividers, or alignment instead of nesting bordered boxes.
- **No colored left-border accent stripes** on cards.
- **Radius:** Stick to a strict scale (`6px` buttons/inputs, `8px` cards). Avoid pill-shaped badges everywhere.
- **Icons:** Use clean monochrome line icons (Lucide/Phosphor). **Never use emojis** as feature icons or bullet points.
- **Copy:** Write direct, functional microcopy. Do not invent fake testimonials, vanity metrics, or marketing fluff.
