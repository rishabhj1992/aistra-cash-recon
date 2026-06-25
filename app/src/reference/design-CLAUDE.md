# CLAUDE.md · Aistra design system rules

These rules are not optional. Follow them on every change. The goal is output
that looks designed by a senior designer and is the same every time.

## The setup you are working in

- `aistra-theme.css` holds the tokens and the component classes. Imported once at
  the root. It is the single source of truth for the look.
- `tailwind.config.js` maps the same tokens onto Tailwind utilities. `bg-surface`,
  `text-muted`, `rounded-md`, `font-num`, `z-overlay`, and bare `border` all
  resolve to Aistra values. The default palette is removed. The `dark:` variant
  follows `data-theme="dark"` on the html tag, not the OS.
- `showcase-v2.html` is the visual reference. Match it.
- `data-theme`, `data-brand`, and optional `data-density="comfortable"` are set on
  the html tag.

## Design principles (apply these before any rule below)

1. **Hierarchy through type and space, not decoration.** One page title in the
   display font, calm section headings, generous space between sections. Never
   add color, borders, or icons to create emphasis that type and space can give.
2. **One primary action per view.** A single `btn primary`. Everything else is a
   plain, ghost, or icon button. Two competing primary buttons is a defect.
3. **Calm by default, color with intent.** Surfaces are neutral. The brand color
   appears in small, meaningful doses: the active nav item, the primary button,
   focused inputs, key data. Semantic colors appear only when state demands it.
4. **Numbers are the product.** Figures use `font-num` with tabular figures,
   right-aligned in tables, negatives in brackets in the negative color. A
   misaligned number column is a defect.
5. **Hairlines, not shadows.** Cards and panels separate with 1px borders.
   Shadows are reserved for things that float: menus, modals, drawers, toasts.
6. **Density is a feature.** This is finance software. Compact rows, tight but
   breathable spacing from the 4px scale. Never loosen spacing to fill a page.
7. **Motion is quiet.** 120 to 240ms, the system easing, opacity and small
   translates only. Nothing bounces, nothing slides across the screen.
8. **Every state is designed.** Loading uses skeletons, empty uses `.empty` with
   one clear action, errors use `.alert` or field errors with a fix path. A
   blank or jumping screen is a defect.

## One styling method per element

An element uses EITHER a component class such as `card`, `btn`, `metric`, OR
mapped Tailwind utilities. Never both on one element. Do not stack utilities on
a component class to reshape it. If a component needs a variant, add the variant
to the theme.

## Never do these

- Never write a hex color, rgb value, or named CSS color. Every color is a token.
- Never use an arbitrary value: `p-[18px]`, `text-[15px]`, `bg-[#123]`,
  `z-[60]`. If the value is missing, add a token, do not inline it.
- Never use a default Tailwind palette class (`bg-blue-600`, `text-gray-500`,
  `slate`, `zinc`). They are removed from the config and will not compile.
- Never set a font family by hand. `font-sans` body, `font-display` headings,
  `font-num` figures, `font-mono` codes and IDs only.
- Never write an inline style for color, spacing, or type.
- Never use a raw z-index number. Use the z scale: `z-dropdown`, `z-scrim`,
  `z-sidebar`, `z-popover`, `z-overlay`, `z-ctx`, `z-toast`, `z-tooltip`.
- Never use a loose font size. Use the type scale tokens (`--fs-2xs` through
  `--fs-4xl`) or the mapped text utilities.
- Never invent a new component look. See below.

## When a component is missing

1. Stop. Do not improvise with utilities.
2. Add it to `aistra-theme.css`, token driven, in the same restrained style.
3. Use it, tell me you added it, and show the class.

## Components already in the theme

Shell and nav: app, sidebar, brandmark, nav-item, nav-group, topbar, search,
hamburger, seg, avatar, avatar-group, pop (user menu), scrim, page, crumbs,
page-header.
Actions: btn (primary, ghost, danger, sm, loading, disabled), icon-btn,
btn-group, rowact, link (quiet), kbd.
Containers: card (clickable, on), card-pad, card-head, card-foot, section,
section-title, grid g2 g3 g4, two-col, divider, split, accordion (acc).
Data: table inside table-wrap and table-scroll, table-tools, pagination, th-sort,
fin-row, cell-edit, editable, metric, stat, kpi, num (pos, neg), progress,
barlist, barrow, segcard, nodecard, vrail, kv, tline, swatch.
Status: badge (success, warning, danger, info, neutral, sm), tag, chip, pill,
status-dot (pulse), type-tag, banner, alert, toast, tooltip-wrap, empty,
skeleton.
Forms: field (err, disabled), field-label, field-hint, field-err, cselect,
toggle, check, radio, seg-control, stepper-num, slider, dropzone, form-grid,
form-section, form-actions, rule-row.
Overlays: overlay, modal (modal-head, modal-body, modal-actions), drawer
(drawer-head, drawer-body, drawer-foot), ctx-menu.
Navigation in page: tabs, tab, stepper, step.
AI and audit: chat, msg, suggest, suggestion, cite, diff, copilot-head,
audit-event, audit-date, audit-diff, audit-cat, tamper.
Content: prose, codeblock, paper, hl.
Helpers: muted, sec, mono, visually-hidden, skip-link, stagger.

## Layout recipes (use these, do not invent layouts)

- **Page anatomy:** `.main` > `.page` > `.crumbs` (when nested) > `.page-header`
  (h1 + sub on the left, `.actions` on the right) > `.section` blocks, each with
  a `.section-title`.
- **Dashboard:** a `grid g4` of `metric` cards first, then `two-col` for the main
  chart and a side panel of activity or periods, then a table card.
- **List or register:** one `card` containing `table-tools` (filters and search),
  `table-scroll` with the `table`, then `pagination`. The toolbar and pagination
  never scroll.
- **Record detail:** `page-header` with status badge and actions, `tabs`, then
  `two-col`: main column of section cards, side column of `kv` properties.
- **Form:** `form-section` blocks inside a card, fields in `form-grid`, ending
  with `form-actions` (cancel ghost, then one primary).
- **Confirm and edit overlays:** destructive or state-changing actions get a
  `modal` with `modal-actions`. Row inspection gets a `drawer` with
  `drawer-body` and `drawer-foot`.

## Accessibility bar (not optional)

- Focus must be visible: never remove `:focus-visible`. The theme draws the
  brand ring.
- Hit targets at least 32px; the control height is 36px.
- Color never carries meaning alone: pair it with a label, an icon, or a dot.
- Inputs always have a `field-label` or an aria-label; icon-only buttons get an
  aria-label.
- Tables use real `th` headers. Decorative SVGs get `aria-hidden="true"`.
- Respect reduced motion: the theme handles it; do not add animation outside it.

## Charts

Use the chart tokens c1 to c6 in order, one color per entity held across the
whole product. Every chart has a labelled axis or value labels, and a legend
when there is more than one series. Chart text uses `font-num` at `--fs-2xs` or
`--fs-xs`, in `text-muted`. Gridlines are `surface-3`, dashed, sparse. Dark mode
chart colors come from the tokens automatically; never hardcode chart hexes.

## Example: right and wrong

Wrong (invented style, mixed methods, raw values):
```html
<div class="card p-[18px] shadow-lg" style="border-color:#0E7C73">
  <span class="text-[11px] text-gray-500">REVENUE</span>
  <div class="text-3xl font-mono text-teal-600">142.8M</div>
</div>
```
Right (one method, tokens only):
```html
<div class="metric">
  <div class="label">Revenue</div>
  <div class="val">142.8M</div>
  <div class="delta up">+4.2%</div>
</div>
```

## How to do a revamp of an existing screen

One component at a time. Strip its old classes fully, rebuild with the Aistra
component, compare to the showcase, commit, next. Never restyle a whole screen
in one pass.

## Before you say a screen is done

- Numbers: tabular sans, right-aligned, negatives in brackets.
- One `btn primary` on the view, calm neutral KPI cards.
- Hairline borders on cards, shadows only on floating elements.
- Brand accent, not blue. Active nav uses the tint plus the 3px rail.
- Table header not clipped; only the table scrolls sideways.
- Check in dark mode AND at least one other brand preset. Both must hold.
- Check at 768px: nav collapses to the drawer, grids stack, nothing clips.
- Hover, focus, loading, empty, and error states all present.
- Name the theme class or token used for each element if asked.

## A guard that catches drift automatically

Fail CI when raw values appear:
```
grep -rEn "#[0-9a-fA-F]{3,6}|\[[0-9]+px\]|z-\[[0-9]+\]|bg-(blue|gray|slate|zinc|neutral)|text-(blue|gray|slate|zinc)" app components
```
Anything it finds is a violation. The only allowed hexes live in
`aistra-theme.css` itself.
