---
name: Elio
description: Your Business. Your AI Team. Your Time Back.
colors:
  forest: "#142723"
  canopy: "#1d342e"
  brass: "#efc66d"
  clay: "#b75e45"
  moss: "#627867"
  stone: "#e3e5d9"
  limewash: "#f0f0e8"
  paper: "#f7f5eb"
  ink: "#192824"
  muted-ink: "#52625b"
  rule: "#b8c1b5"
typography:
  display:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontWeight: 600
    lineHeight: 0.96
  body:
    fontFamily: "DM Sans, sans-serif"
    fontSize: "15px"
    lineHeight: 1.6
rounded:
  micro: "3px"
  control: "4px"
  mark: "8px"
  circle: "50%"
---

# Design System: Elio

## Creative North Star

**The Owner’s Work in Motion.** Elio gives the owner a clear desk where invoices, commitments, pay records, connected tools, and AI suggestions meet a human decision. Forest surfaces establish the work environment; paper and limewash keep forms and records easy to scan; brass marks primary actions and review points. Barlow Condensed carries the signage voice, and DM Sans keeps labels, values, and instructions familiar.

The visual system is flat and architectural. Fine rules organize information. Dark timber green frames the workspace. Brass is a focused signal, not a decorative sprinkle. A single drawn route connects the planned product areas on public and account screens. It illustrates connected capability, not an automatic process.

## Colors

- **Timber Forest** (`#142723`): primary app rail, story surface, and high-focus work area.
- **Deep Canopy** (`#1d342e`): secondary navigation and selected states.
- **Wayfinding Brass** (`#efc66d`): primary calls to action, selected markers, and review attention; use forest text on it.
- **Terracotta Clay** (`#b75e45`): focus outlines and limited warning/action emphasis.
- **Moss** (`#627867`): secondary navigation detail.
- **Architectural Stone** (`#e3e5d9`): app canvas and structural background.
- **Pale Limewash** (`#f0f0e8`): quiet reading surfaces.
- **Warm Paper** (`#f7f5eb`): forms and elevated work surfaces.
- **Deep Ink** (`#192824`), **Muted Ink** (`#52625b`), **Fine Rule** (`#b8c1b5`): type and dividers.

### Named Rule: The Brass Signal

Reserve brass for the primary action, a current selection, or a meaningful review state. On brass, use dark green text.

## Typography

- **Display and page headings:** Barlow Condensed, weight 600, short line height. Use for page titles, section names, and the story headline.
- **Body and controls:** DM Sans, 15–16px, normal line height around 1.6.
- **Compact state labels:** DM Sans, 9–12px, medium or bold. Keep all-caps labels short.

### Named Rule: The Signage Voice

Barlow Condensed names places and stages. DM Sans explains work, prompts decisions, and displays record details.

## Layout

- Public and account screens use an open, wide composition with forest story space and a readable form area.
- Auth screens keep the actual fields and submission state in a clear column; the illustration supports the process without carrying essential instructions.
- Onboarding is three short, focused steps: business context, selected focus areas, and owner review preference.
- The authenticated workspace uses a forest navigation rail and a limewash canvas. The owner dashboard connects current money, time, review, payroll, tasks, and recorded activity through open rows and clear links.
- Tables keep a ruled, low-decoration structure. On narrow screens they scroll within their own region; the shell turns into a forest mobile bar and menu.
- Modal forms use a clear heading, field labels, concise consequences, visible submit feedback, keyboard focus return, and a narrow maximum width.

## Authored Motion

The account screens draw one brass path around five work areas, then settle. Onboarding moves the active step and progress line with a short crossfade. Form controls use short feedback transitions. Do not loop ambient movement continuously. Reduced motion removes travel while preserving clear state changes and feedback.

Motion explains a connection or confirms a choice; it does not delay the user or imply that an action completed. All static states remain understandable when animation is disabled or does not run.

## Components

### Navigation

Forest rail on desktop, forest bottom bar on mobile. Show readable route labels. The active item uses a restrained brass cue. Keep all destinations reachable by keyboard and in the compact menu.

### Primary Actions

Brass background, forest text, 4px corners, clear action wording. Focus uses an offset clay outline. Secondary links are underlined or plainly bordered.

### Forms and Steps

Warm paper fields, fine full borders, direct labels, useful placeholders, visible error recovery, and no decorative glass or blur. Multi-select uses a visible selected state plus `aria-pressed`. Progress text names the current onboarding step.

### Owner Records

Open rows, thin rules, left-aligned labels, tabular numeric values, and text status tags. Amounts and dates stay attached to their currency and timezone context. Empty, unavailable, and error states distinguish no records from an unavailable database module.

### Review State

Every consequential next step has an explicit status and a clearly named owner action. Elio must not claim it sent, paid, scheduled, filed, or completed anything unless the backend confirms that outcome.

## Do

- Preserve semantic structure, keyboard operation, visible focus, responsive layouts, and reduced-motion support.
- State what each feature stores and what it does not perform.
- Keep current product truth next to the action: payment status is manual, payroll values are owner-entered, and chat replies do not directly change records.
- Keep database-unavailable states separate from true empty states.

## Don’t

- Reintroduce the 3D headquarters as the app’s organizing surface.
- Suggest automatic feature activation, provider connection, payroll calculation, payment collection, or external calendar sync without evidence.
- Use gradients, glow, blur, diffuse card elevation, or decorative iconography as substitutes for information hierarchy.
- Show invented testimonials, benchmarks, monetary totals, or integration states.
