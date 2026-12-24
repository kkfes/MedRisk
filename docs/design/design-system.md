# Design System — MedRisk

**Author:** Sara Mukhammad (SE-2419) · **Task:** DIP-19 · **Stage:** M1 (data & baselines)
**Token file:** [`frontend/src/styles/tokens.css`](../../frontend/src/styles/tokens.css) ·
**Live style guide:** [`frontend/styleguide/index.html`](../../frontend/styleguide/index.html)
**Related:** [UX prototype notes](ux-prototype-notes.md),
[requirements specification](../requirements/requirements-specification.md),
[prototype](../../prototype/)

---

## 1. Purpose and scope

MedRisk is used by people who are not medically trained, on a phone or an old laptop, in a
state of mild anxiety about the result. The design system therefore optimises for three
things, in this order:

1. **Legibility.** Every text pair meets WCAG 2.1 AA; the focus indicator is always visible.
2. **Unambiguity of meaning.** A risk level is never communicated by colour alone, and a
   probability is never presented without the "this is not a diagnosis" context.
3. **Consistency.** One token file, one component inventory, so that the prototype, the
   React application and the style guide cannot drift apart.

**In scope for v1:** colour, typography, spacing, radius, shadow, focus, motion and the
inventory of the components listed in §6.

**Out of scope for v1:** dark theme (planned after v1), right-to-left layout.

**Version 2 (DIP-36, December 2026).** The first look was quiet and close to a paper form.
The team lead asked for a more modern one and chose the direction "a living health app": a
light background with a soft gradient from mint to sky, large rounded cards, rings and scales
that fill, icons, and one question per screen. The rules on contrast, on colour and on the
disclaimer did not change. The prototype keeps the first look as a record of the early stage.

---

## 2. Colour

### 2.1 Palette

| Group | Token | Value | Purpose |
|---|---|---|---|
| Brand | `--color-primary` | `#0a7668` | primary button, links, active nav item |
| | `--color-primary-hover` | `#075e53` | hover state of the above, secondary button label |
| | `--color-primary-active` | `#05483f` | pressed state |
| | `--color-primary-subtle` | `#dcf5ee` | banner background, selected option, subtle brand fill |
| | `--color-primary-ring` | `#0a7668` | focus ring |
| Surface | `--color-bg` | `#f3f9fa` | page background |
| | `--color-surface` | `#ffffff` | card / panel background |
| | `--color-surface-muted` | `#e9f2f4` | inset areas, the track of bars and scales |
| | `--color-border` | `#d9e6ea` | decorative dividers (not a UI boundary) |
| | `--color-border-strong` | `#67828c` | input and control borders (a UI boundary) |
| Text | `--color-text` | `#17292f` | body text |
| | `--color-text-muted` | `#49616b` | hints, captions, secondary text |
| | `--color-text-heading` | `#0b2a33` | headings |
| | `--color-text-inverse` | `#ffffff` | text on a dark brand background |
| Feedback | `--color-success` / `-subtle` | `#0b5c3c` / `#e0f6ea` | success message |
| | `--color-warning` / `-subtle` | `#7a5200` / `#fdf1d6` | warning message |
| | `--color-danger` / `-subtle` | `#8c1f1f` / `#fde4e4` | error message, destructive action |
| | `--color-note` / `-subtle` | `#5f5010` / `#fff7d6` | notice about mockup / illustrative data |
| Accent | `--color-mint` / `--color-sky` | `#c4f3e2` / `#cbe4fd` | the gradient behind the pages, on accent cards and icon tiles |
| | `--color-heart` / `-subtle` | `#c22f4e` / `#fde6eb` | cardiovascular disease, on every page |
| | `--color-sugar` / `-subtle` | `#1763ab` / `#ddedfc` | type 2 diabetes, on every page |
| | `--color-kidney` / `-subtle` | `#7a45b5` / `#efe6fa` | chronic kidney disease, on every page |
| | `--color-liver` / `-subtle` | `#8a5a12` / `#f7ebd8` | fatty liver disease, on every page |
| Risk | `--color-risk-low` / `-subtle` | `#0b5c3c` / `#e0f6ea` | risk level *low* |
| | `--color-risk-moderate` / `-subtle` | `#7a5200` / `#fdf1d6` | risk level *moderate* |
| | `--color-risk-high` / `-subtle` | `#8a3b00` / `#fde8dc` | risk level *high* |
| | `--color-risk-very-high` / `-subtle` | `#8c1f1f` / `#fde4e4` | risk level *very high* |
| Fill | `--color-fill-low` / `-moderate` | `#12936a` / `#b27a00` | the filled part of a ring or a bar |
| | `--color-fill-high` / `-very-high` | `#d95d0e` / `#d2334b` | the same, for the upper levels |
| Chart | `--color-chart-series-1` | `#c22f4e` | cardiovascular risk |
| | `--color-chart-series-2` | `#1763ab` | diabetes risk |
| | `--color-chart-series-3` | `#7a45b5` | kidney risk |
| | `--color-chart-series-4` | `#8a5a12` | liver risk |
| | `--color-chart-grid` | `#d9e6ea` | grid lines |

The palette uses **teal** for every action, **one fixed colour per disease** (rose for the
heart, blue for diabetes, violet for the kidneys, brown for the liver) and a warm amber-to-red ramp for the risk levels. A colour-blind user still gets the full meaning, because the ramp is
always accompanied by a text label and a symbol (§2.3).

### 2.2 Measured contrast (WCAG 2.1 AA)

The ratios below were computed from the token file with the WCAG 2.1 relative-luminance
formula. Requirement: **4.5:1** for normal text, **3:1** for large text and for the
boundary of a UI component.

| Foreground | Background | Ratio | Requirement |
|---|---|---|---|
| `--color-text` `#17292f` | `--color-surface` `#ffffff` | 15.06:1 | 4.5:1 (text) |
| `--color-text` `#17292f` | `--color-bg` `#f3f9fa` | 14.16:1 | 4.5:1 (text) |
| `--color-text` `#17292f` | `--color-mint` `#c4f3e2` | 12.38:1 | 4.5:1 (text) |
| `--color-text` `#17292f` | `--color-sky` `#cbe4fd` | 11.51:1 | 4.5:1 (text) |
| `--color-text-muted` `#49616b` | `--color-surface` `#ffffff` | 6.55:1 | 4.5:1 (text) |
| `--color-text-muted` `#49616b` | `--color-bg` `#f3f9fa` | 6.16:1 | 4.5:1 (text) |
| `--color-text-muted` `#49616b` | `--color-surface-muted` `#e9f2f4` | 5.76:1 | 4.5:1 (text) |
| `--color-text-muted` `#49616b` | `--color-mint` `#c4f3e2` | 5.39:1 | 4.5:1 (text) |
| `--color-text-muted` `#49616b` | `--color-sky` `#cbe4fd` | 5.01:1 | 4.5:1 (text) |
| `--color-text-heading` `#0b2a33` | `--color-surface` `#ffffff` | 15.07:1 | 4.5:1 (text) |
| `--color-text-heading` `#0b2a33` | `--color-bg` `#f3f9fa` | 14.17:1 | 4.5:1 (text) |
| `--color-text-heading` `#0b2a33` | `--color-mint` `#c4f3e2` | 12.39:1 | 4.5:1 (text) |
| `--color-text-heading` `#0b2a33` | `--color-sky` `#cbe4fd` | 11.52:1 | 4.5:1 (text) |
| `--color-text-heading` `#0b2a33` | `--color-heart-tint` `#ffc9d3` | 10.44:1 | 4.5:1 (text) |
| `--color-text-heading` `#0b2a33` | `--color-sugar-tint` `#b9dbff` | 10.51:1 | 4.5:1 (text) |
| `--color-text-heading` `#0b2a33` | `--color-kidney-tint` `#dccafa` | 9.96:1 | 4.5:1 (text) |
| `--color-text-heading` `#0b2a33` | `--color-liver-tint` `#fbdcab` | 11.43:1 | 4.5:1 (text) |
| `--color-primary` `#0a7668` | `--color-surface` `#ffffff` | 5.52:1 | 4.5:1 (text) |
| `--color-primary` `#0a7668` | `--color-bg` `#f3f9fa` | 5.19:1 | 4.5:1 (text) |
| `--color-primary` `#0a7668` | `--color-primary-subtle` `#dcf5ee` | 4.82:1 | 4.5:1 (text) |
| `--color-primary-hover` `#075e53` | `--color-surface` `#ffffff` | 7.68:1 | 4.5:1 (text) |
| `--color-primary-hover` `#075e53` | `--color-primary-subtle` `#dcf5ee` | 6.71:1 | 4.5:1 (text) |
| `--color-primary-hover` `#075e53` | `--color-mint` `#c4f3e2` | 6.31:1 | 4.5:1 (text) |
| `--color-primary-hover` `#075e53` | `--color-sky` `#cbe4fd` | 5.87:1 | 4.5:1 (text) |
| `--color-text-inverse` `#ffffff` | `--color-primary` `#0a7668` | 5.52:1 | 4.5:1 (text) |
| `--color-text-inverse` `#ffffff` | `--color-primary-hover` `#075e53` | 7.68:1 | 4.5:1 (text) |
| `--color-text-inverse` `#ffffff` | `--color-primary-active` `#05483f` | 10.47:1 | 4.5:1 (text) |
| `--color-text-inverse` `#ffffff` | `--color-danger` `#8c1f1f` | 9.01:1 | 4.5:1 (text) |
| `--color-text-inverse` `#ffffff` | `--color-danger-hover` `#6f1717` | 11.60:1 | 4.5:1 (text) |
| `--color-success` `#0b5c3c` | `--color-success-subtle` `#e0f6ea` | 7.10:1 | 4.5:1 (text) |
| `--color-warning` `#7a5200` | `--color-warning-subtle` `#fdf1d6` | 6.17:1 | 4.5:1 (text) |
| `--color-danger` `#8c1f1f` | `--color-danger-subtle` `#fde4e4` | 7.46:1 | 4.5:1 (text) |
| `--color-note` `#5f5010` | `--color-note-subtle` `#fff7d6` | 7.39:1 | 4.5:1 (text) |
| `--color-risk-low` `#0b5c3c` | `--color-risk-low-subtle` `#e0f6ea` | 7.10:1 | 4.5:1 (text) |
| `--color-risk-moderate` `#7a5200` | `--color-risk-moderate-subtle` `#fdf1d6` | 6.17:1 | 4.5:1 (text) |
| `--color-risk-high` `#8a3b00` | `--color-risk-high-subtle` `#fde8dc` | 6.56:1 | 4.5:1 (text) |
| `--color-risk-very-high` `#8c1f1f` | `--color-risk-very-high-subtle` `#fde4e4` | 7.46:1 | 4.5:1 (text) |
| `--color-primary` `#0a7668` | `--color-surface` `#ffffff` | 5.52:1 | 3:1 (graphic, UI boundary) |
| `--color-border-strong` `#67828c` | `--color-surface` `#ffffff` | 4.08:1 | 3:1 (graphic, UI boundary) |
| `--color-border-strong` `#67828c` | `--color-bg` `#f3f9fa` | 3.83:1 | 3:1 (graphic, UI boundary) |
| `--color-fill-low` `#12936a` | `--color-surface` `#ffffff` | 3.88:1 | 3:1 (graphic, UI boundary) |
| `--color-fill-moderate` `#b27a00` | `--color-surface` `#ffffff` | 3.70:1 | 3:1 (graphic, UI boundary) |
| `--color-fill-high` `#d95d0e` | `--color-surface` `#ffffff` | 3.80:1 | 3:1 (graphic, UI boundary) |
| `--color-fill-very-high` `#d2334b` | `--color-surface` `#ffffff` | 4.87:1 | 3:1 (graphic, UI boundary) |
| `--color-heart` `#c22f4e` | `--color-surface` `#ffffff` | 5.51:1 | 3:1 (graphic, UI boundary) |
| `--color-sugar` `#1763ab` | `--color-surface` `#ffffff` | 6.16:1 | 3:1 (graphic, UI boundary) |
| `--color-heart` `#c22f4e` | `--color-heart-subtle` `#fde6eb` | 4.64:1 | 3:1 (graphic, UI boundary) |
| `--color-sugar` `#1763ab` | `--color-sugar-subtle` `#ddedfc` | 5.16:1 | 3:1 (graphic, UI boundary) |

**Result: all 48 pairs pass.** Two rules follow from this table:

- `--color-border` is **not** allowed as the boundary of an interactive control — 1.28:1 is
  far below 3:1. It is used for decorative dividers only.
- Every "tint" background is paired with a **dark** foreground of the same hue. A white
  foreground on a tint would fail, which is why no tint is used as a button background.

### 2.3 Risk levels (colour + symbol + text)

| Level | Symbol | Text label | Colour pair |
|---|---|---|---|
| Low | `●` | Low risk | `--color-risk-low` on `--color-risk-low-subtle` |
| Moderate | `◆` | Moderate risk | `--color-risk-moderate` on `--color-risk-moderate-subtle` |
| High | `▲` | High risk | `--color-risk-high` on `--color-risk-high-subtle` |
| Very high | `■` | Very high risk | `--color-risk-very-high` on `--color-risk-very-high-subtle` |

**Rule (mandatory).** A risk level is always rendered as *symbol + text label*. The colour
may be removed entirely and the meaning must survive — this satisfies WCAG 1.4.1
(Use of Color) and covers colour-vision deficiency, greyscale printing and sunlight
screens. The symbol must not be replaced by another symbol of the same family (for example
`▲` and `▼` for high and low), because the meaning would then depend on shape recognition
alone.

### 2.4 Colour usage rules

| Do | Do not |
|---|---|
| Use the semantic tokens (`--color-danger`, `--color-risk-high`), never a raw hex value | Hard-code `#0a7668` in a component |
| Pair a tint with its matching dark foreground | Put white text on a tint |
| Use `--color-border-strong` for the border of an input, a button or a checkbox | Use `--color-border` for a control boundary (1.28:1) |
| Use the risk ramp only for risk levels | Use the risk colours for ordinary warnings — a "high risk" badge must not compete with a validation error |
| Keep the danger colour for destructive and error states only | Use red for the primary action |

---

## 3. Typography

**Family:** `--font-family-base` is **Onest**, a variable font with Latin, Cyrillic and Kazakh
letters, with the system fonts behind it. The font files are part of the build
(`@fontsource-variable/onest`), so nothing is loaded from another company. The browser takes
only the alphabet that a page needs and shows the text in a system font until it has arrived.

| Token | Size | Used for |
|---|---|---|
| `--font-size-display` | 2.7 to 6 rem, with the window | the headline of the start page |
| `--font-size-4xl` | 2.3 to 5.4 rem, with the window | large headings of the start page |
| `--font-size-2xl` | 1.9 to 2.75 rem, with the window | page title (`h1`), the risk number |
| `--font-size-xl` | 1.4 to 1.75 rem, with the window | section heading, the question |
| `--font-size-lg` | 1.15 rem (18.4 px) | card heading, lead text |
| `--font-size-base` | 1 rem (16 px) | body text |
| `--font-size-md` | 0.92 rem (14.7 px) | form labels, table cells |
| `--font-size-sm` | 0.84 rem (13.4 px) | hints, captions |
| `--font-size-xs` | 0.78 rem (12.5 px) | the smallest labels |

**Rules**

- The base size is **16 px** and is never reduced. Browser zoom to 200 % must keep the
  layout usable (WCAG 1.4.4).
- A line of body text never exceeds **75 characters**; the content column is capped at
  `--layout-content-max-width` (1080 px).
- `--font-size-xs` is only used for symbols and very short labels. It is never used for a
  paragraph.
- Numbers that must be compared (risk percentages, trend deltas) use tabular figures where
  the platform provides them (`font-variant-numeric: tabular-nums`), so that digits line up
  in a table.
- **Medical wording rule:** the user-facing text avoids "risk score", "probability",
  "attribution" and "SHAP". The plain-language alternatives are in the factor explanation
  template of the report (see [UX prototype notes §3.3](ux-prototype-notes.md#33-the-result-screen-separates-your-input-from-the-estimate)).

---

## 4. Spacing and layout

### 4.1 Spacing scale (4 px base)

`--space-1` 4 · `--space-2` 8 · `--space-3` 12 · `--space-4` 16 · `--space-5` 20 ·
`--space-6` 24 · `--space-8` 32 · `--space-10` 40 · `--space-12` 48 · `--space-16` 64 px

**Rules**

- Only the scale values are used. A spacing value that is not on the scale is a bug.
- Vertical rhythm inside a card: `--space-6` (24 px) between blocks, `--space-3`/`--space-4`
  between a label and its control.
- The gap between two cards: `--space-5` (20 px) on desktop, `--space-4` on mobile.
- Touch targets are at least 44 × 44 px (`--control-height-md`).

### 4.2 Layout

| Token | Value | Purpose |
|---|---|---|
| `--layout-max-width` | 1160 px | outer container (header, footer) |
| `--layout-content-max-width` | 1080 px | the content of a page |
| `--layout-form-max-width` | 620 px | the questionnaire |
| `--layout-gutter` | 20 px | horizontal padding on small screens |
| `--layout-header-height` | 68 px | sticky header |
| `--layout-tab-bar-height` | 68 px | the navigation at the bottom of the screen on a phone |
| `--breakpoint-sm` | 480 px | single-column phone layout below this width |
| `--breakpoint-md` | 760 px | two-column grids collapse to one column |
| `--breakpoint-lg` | 1080 px | the content container reaches its maximum width |

---

## 5. Radius, shadow, border, focus, motion

| Token | Value | Used for |
|---|---|---|
| `--radius-sm` | 14 px | inputs, notices, small tiles |
| `--radius-md` | 20 px | answers of the questionnaire, inner cards |
| `--radius-lg` | 32 px | cards |
| `--radius-full` | 999 px | buttons, badges, bars |
| `--shadow-sm` / `--shadow-md` | see the token file | raised controls / cards |
| `--border-width` / `--border-width-strong` | 1 px / 2 px | normal / selected or invalid |
| `--focus-ring-width` / `--focus-ring-offset` | 3 px / 2 px | the focus outline |
| `--duration-fast` / `--duration-base` | 120 ms / 220 ms | hover and state transitions |
| `--duration-enter` | 420 ms | a page or a question that opens |
| `--duration-fill` | 1100 ms | a ring, a bar or a line that fills |
| `--easing-standard` / `--easing-out` | see the token file | transitions / entrances and fills |

**Focus rule (mandatory).** Every interactive element receives

```css
outline: var(--focus-ring-width) solid var(--focus-ring-color);
outline-offset: var(--focus-ring-offset);
```

The outline is never removed and never relies on `box-shadow` alone, because a
`box-shadow` focus ring is invisible in Windows High Contrast Mode. `:focus-visible` is
used for the modern behaviour, with a plain `:focus` fallback.

**Motion rule.** Motion shows a change or a size, it does not decorate every block:

- a page and a question open with one short movement;
- a ring, a factor bar, a range bar and the trend line fill once, when they come into view
  (`useInView`). The number next to them is readable from the first moment;
- the heart on the report beats three times and stops;
- the scene of the start page is the only thing that moves on its own for longer. It has a button that
  stops it. The questionnaire, the report and the lab results stay calm;
- under `@media (prefers-reduced-motion: reduce)` everything stands at its end state at once.

---

## 6. Component inventory

Every component below is shown in the style guide, and its rules are
implemented once in [`frontend/src/styles/components.css`](../../frontend/src/styles/components.css).
The React components use the same classes.

### 6.1 Button

| Variant | Background | Label | Border | Usage |
|---|---|---|---|---|
| Primary | `--color-primary` | `--color-text-inverse` | `--color-primary` | the single main action of a screen ("Show my risk report") |
| Secondary | `--color-surface` | `--color-primary-hover` | `--color-primary` | a secondary action ("Cancel and go back") |
| Danger | `--color-danger` | `--color-text-inverse` | `--color-danger` | destructive action only ("Delete account") |

| State | Rule |
|---|---|
| Default | as above |
| Hover | background `--color-primary-hover` (secondary: `--color-primary-subtle`) |
| Focus | the standard focus ring, `outline-offset: 2px` |
| Active | background `--color-primary-active`, no movement |
| Disabled | background `--color-surface-muted`, border `--color-border-strong`, label `--color-text-muted` (5.76:1, see §2.2), `cursor: not-allowed`; the element stays in the DOM and is explained by a hint, it is not hidden |
| Loading | label replaced by "Working…", `aria-busy="true"`, width kept to avoid a layout jump |

Rules: one primary button per screen; the minimum target size is 44 px; a button never
uses colour alone to convey an action — the label always states the action.

### 6.2 Text field (input)

| Element | Token |
|---|---|
| Border | `--color-border-strong` (4.08:1 against the surface) |
| Background / text | `--color-surface` / `--color-text` |
| Label | `--font-size-md`, weight 600, `--color-text` |
| Hint | `--font-size-sm`, `--color-text-muted`, referenced by `aria-describedby` |
| Error message | `--color-danger`, weight 600, referenced by `aria-describedby` |
| Error state | border `--color-danger` at `--border-width-strong` **and** `aria-invalid="true"` — the border alone is not enough |
| Focus | the standard focus ring |
| Placeholder | `--color-text-muted` — a placeholder is never the only label |

Rules: every field has a visible `<label>`; the error message sits **below** the field and
is connected with `aria-describedby`; the first invalid field receives focus after a failed
submit.

### 6.3 Checkbox and radio

- Rendered as a rounded option with the native input kept visible,
  `accent-color: var(--color-primary)`. In the questionnaire an option is a full row
  (`choice--large`).
- The whole option is the click target; the selected one gets a `--color-primary` border and
  `--color-primary-subtle`.
- A radio group is a `<fieldset>` with a `<legend>`; the group is **one tab stop** and the
  arrow keys move inside it (verified in the prototype walkthrough).
- The selected state is marked by the native control, not only by the chip colour.

### 6.4 Card

Background `--color-surface`, no border, radius `--radius-lg`, shadow `--shadow-md`.
`card--accent` has the gradient and marks the one next step of a page. Cards are the only container for grouped content on
the report and history screens.

### 6.5 Result table (history)

| Element | Rule |
|---|---|
| Header row | `--font-size-sm`, sentence case, `--color-text-muted`, `scope="col"` |
| Row header | `--font-size-md`, `--color-text`, `scope="row"` |
| Cell | `--font-size-md`, padding `--space-3` / `--space-2`, divider `--color-border` |
| Caption | `--font-size-sm`, `--color-text-muted`, describes what the table contains |
| Delta column | the change is written in words as well: "−1.3 pp (down)", never by colour alone |

A table with the same values is the accessible equivalent of the charts and must always be present
when charts are shown (on the account page under "Show the values as a table").

### 6.6 Disclaimer banner

| Variant | Appearance | Used for |
|---|---|---|
| `note` | `--color-sugar-subtle` background, an information icon | the sentence of the service "… not a diagnosis" at the top of every result, and the same remark on the lab page |
| `disclaimer-top` | `--color-danger` border, `--color-danger-subtle` background | errors, and lab values that need a doctor today |
| `notice` | `--color-note-subtle` background | warnings about one estimate, demo data |

Rules: the disclaimer stands on every screen that shows a risk number, above the number. It is
never inside a collapsible element, never shortened to an icon, and the text is never replaced
by an image. The footer of **every** page says that MedRisk does not diagnose and does not
replace a doctor.

### 6.7 Risk badge

See §2.3. Padding `--space-1`/`--space-3`, radius `--radius-full`,
the tint of the level as background, font `--font-size-sm`, weight 700.

### 6.8 Progress bar

`role="progressbar"` with **`aria-valuetext`** (the raw value "5" means nothing to a screen
reader). The visible text next to it repeats the same words: "Question 5 of 12".

### 6.9 Factor bar (contribution magnitude)

A decorative 8 px bar. It is always `aria-hidden="true"` and is always accompanied by:

- the factor name in plain language,
- the direction as a **word** ("raises the risk" / "lowers the risk") plus an arrow,
- the magnitude in words for screen readers ("88 % of the largest factor").

### 6.10 Line chart

`LineChart.tsx` shows one value over time. Every disease and every measurement has its own chart,
because the blue and the violet line are hard to tell apart for people with colour blindness. The
name stands above the chart, so no legend is needed. The last value is written above the line; the
pointer picks another one. Dashed horizontal lines are the common limits, a dotted vertical line is
a new model version.

### 6.11 Ring

`Ring.tsx`: a circle that is filled to a share, with the number in its middle. On the report the
circle is filled to the risk in percent and has the fill colour of the level; the badge with
symbol and word stands below it. On the lab page it shows how many values are normal. The
drawing is hidden from screen readers, the number is text.

### 6.12 Range bar (lab results)

`RangeBar.tsx`: the normal range as a green part of a line and the value as a point on it. A
value far outside stops at the edge. It is `aria-hidden="true"`; the value, the range and the
words "Above the range" stand next to it.

### 6.12a Lab trend (history of lab results)

`LabTrend.tsx`: one test over time, drawn by the line chart of 6.10. The green area is the normal
range; each point has the range of its own report, so the area has steps where the laboratory
changed. Points outside are orange. The pointer picks a point, and its value, date, status and
range stand above the chart in words. The account page shows up to four such charts; the history
of lab results shows all of them, with a sentence and the list "All values".

### 6.13 Question

One question fills the screen: icon, question, hint, answer, "Back" and "Continue". A click on an
answer opens the next question by itself; with the keyboard "Continue" does it, because the arrow
keys select while they move. An optional question has the button "Skip". The focus moves to the
new question.

### 6.14 Icons

`lucide-react`, line icons in the text colour. An icon is always `aria-hidden="true"` and stands
next to a word; a button with an icon alone has an `aria-label`.

### 6.15 Languages (FR-12)

English, Russian and Kazakh, with a switch "EN / RU / KZ" in the header. The first visit takes the language of
the browser, the choice is kept in the browser. Russian and Kazakh texts are 15 to 25 % longer, so no
control has a fixed width.

---

## 7. Accessibility rules (summary)

| Rule | Implementation |
|---|---|
| Every text pair ≥ 4.5:1 | §2.2 table, all pairs measured from the token file |
| Every UI boundary ≥ 3:1 | `--color-border-strong` |
| Visible focus on every interactive element | `--focus-ring-width` outline, never removed |
| No meaning by colour alone | risk badge = symbol + text; deltas = word + number; one chart per disease with its name |
| Programmatic names for all controls | `<label for>`, `<fieldset>/<legend>`, `aria-label` |
| Errors linked to their field | `aria-describedby` + `aria-invalid`, the focus goes to the field |
| Landmark structure | `header`, `nav[aria-label]`, `main`, `footer` + skip link |
| Language of the page | `lang` on `<html>` follows the chosen language |
| Charts have a text equivalent | `<svg role="img">` with `<title>`/`<desc>` + a data table |
| Motion can be switched off | `prefers-reduced-motion` |
| Target size ≥ 44 × 44 px | `--control-height-md` |

---

## 8. Using the tokens

Plain CSS (the prototype, the style guide):

```css
@import url("../src/styles/tokens.css");
@import url("../src/styles/components.css");

.panel {
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
  padding: var(--space-6);
}
```

The style guide ([`frontend/styleguide/index.html`](../../frontend/styleguide/index.html))
imports exactly these two files, so the components shown in the guide are the real
components and not a copy of them.

The React application imports the same files once in `frontend/src/main.tsx`.

---

## 9. Open items

1. **Dark theme.** Not designed yet. When it is added, every pair must be re-measured; the
   dark surface will need its own risk ramp.
2. **Kazakh (FR-12).** Translated on 24 December 2026, not yet read by a native speaker or a
   physician.
3. **Usability.** The new look was not tested with users (DIP-39).
4. **Supervisor review.** The palette and the risk ramp should be confirmed with the
   supervisor and with the doctor-interview participant (DIP-44) — especially whether four
   risk levels are the right granularity for a lay audience.
