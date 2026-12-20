---
name: 'Bozhidar & Sisi'
description: 'A Bulgarian wedding invitation that unfolds like a letter, with cinematic artwork and quiet, tactile controls.'
colors:
  primary: '#d9a6ae'
  light-rose: '#f8ecee'
  deep-rose: '#552f3a'
  rose-brown: '#765b60'
  classic-sage: '#a8b5a0'
  light-sage: '#eef1eb'
  garden-ink: '#3e5846'
  warm-white: '#fffdfb'
  warm-beige: '#f6f0ed'
  paper-border: '#eee7e4'
  soft-charcoal: '#424642'
  error-ink: '#8b253d'
typography:
  display:
    fontFamily: 'Cormorant Garamond, Georgia, serif'
    fontWeight: 500
    lineHeight: 0.87
    letterSpacing: '-0.045em'
  headline:
    fontFamily: 'Cormorant Garamond, Georgia, serif'
    fontWeight: 500
    lineHeight: 1.05
  title:
    fontFamily: 'Cormorant Garamond, Georgia, serif'
    fontWeight: 500
    lineHeight: 1.05
  body:
    fontFamily: 'Manrope, system-ui, sans-serif'
    fontSize: '1rem'
    fontWeight: 400
    lineHeight: 1.65
  control:
    fontFamily: 'Manrope, system-ui, sans-serif'
    fontSize: '0.875rem'
    fontWeight: 700
  label:
    fontFamily: 'Manrope, system-ui, sans-serif'
    fontSize: '0.75rem'
    fontWeight: 700
    letterSpacing: '0.17em'
rounded:
  small: '0.375rem'
  panel: '0.75rem'
  pill: '999px'
spacing:
  space-1: '0.25rem'
  space-2: '0.5rem'
  space-3: '0.75rem'
  space-4: '1rem'
  space-5: '1.5rem'
  space-6: '2rem'
  space-7: '3rem'
  control-size: '2.75rem'
components:
  button-primary:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.soft-charcoal}'
    typography: '{typography.control}'
    rounded: '{rounded.pill}'
  button-primary-hover:
    backgroundColor: '{colors.light-rose}'
  button-secondary:
    backgroundColor: '{colors.warm-white}'
    textColor: '{colors.deep-rose}'
    typography: '{typography.control}'
    rounded: '{rounded.small}'
  button-secondary-hover:
    backgroundColor: '{colors.light-rose}'
  button-secondary-disabled:
    backgroundColor: '{colors.warm-beige}'
    textColor: '{colors.rose-brown}'
  button-music:
    backgroundColor: '{colors.warm-white}'
    textColor: '{colors.deep-rose}'
    rounded: '{rounded.pill}'
  masthead-nav:
    textColor: '{colors.rose-brown}'
    typography: '{typography.control}'
  text-field:
    backgroundColor: '{colors.warm-white}'
    textColor: '{colors.soft-charcoal}'
    typography: '{typography.body}'
    rounded: '{rounded.small}'
  radio-option:
    rounded: '{rounded.small}'
  radio-option-selected:
    backgroundColor: '{colors.light-sage}'
  position-chip:
    backgroundColor: '{colors.light-sage}'
    textColor: '{colors.soft-charcoal}'
    typography: '{typography.control}'
    rounded: '{rounded.pill}'
  event-card:
    backgroundColor: '{colors.warm-beige}'
  rsvp-panel:
    backgroundColor: '{colors.warm-white}'
    rounded: '{rounded.panel}'
  faq-disclosure:
    textColor: '{colors.deep-rose}'
---

# Design System: Bozhidar & Sisi

## Overview

**Creative North Star: "The Unfolding Letter"**

The invitation should feel like a letter from the couple that unfolds into a scene. The two names, a fine crease of rose ink, and the oval monogram establish the stationery. Warm light and the couple's artwork give the invitation its romantic, cinematic character.

The practical interface is quiet, clear, and tactile. Fine rules, firm outlines, and readable Bulgarian typography carry that same identity into venue details and RSVP without asking those parts of the site to perform like the hero.

**Key Characteristics:**

- Warm paper, dusty rose, sage, and dark rose ink.
- Expressive Cyrillic serif headlines and legible sans-serif controls.
- Cinematic artwork against mostly flat surfaces, with a static composition when needed.

## Colors

The palette comes from warm paper and muted wedding colors. The accent tints frame content and signal interaction; the darker inks carry the reading.

### Primary

- **Dusty Rose** (`primary`): the filled RSVP action, monogram outline, and fine accent rules.
- **Light Rose** (`light-rose`): the schedule's full-width wash and the softer hover fill for actions.
- **Deep Rose** (`deep-rose`): headings, form labels, and links or controls that need emphasis.
- **Rose Brown** (`rose-brown`): secondary copy, navigation, control outlines, and the focus ring.

### Secondary

- **Classic Sage** (`classic-sage`): the green wedding swatch, paired with Dusty Rose.
- **Light Sage** (`light-sage`): selected RSVP rows and guest-position chips.
- **Garden Ink** (`garden-ink`): the checked accent on native radios and checkboxes.

### Neutral

- **Warm White** (`warm-white`): the main paper, form surfaces, and pale control fills.
- **Warm Beige** (`warm-beige`): venue cards, the lower RSVP page wash, and disabled secondary controls.
- **Paper Border** (`paper-border`): fine dividers and panel outlines; not the boundary for an input.
- **Soft Charcoal** (`soft-charcoal`): body copy, typed values, and the label on the Dusty Rose action.

**Feedback:** Error Ink (`error-ink`) marks invalid borders and accompanying error text, rather than providing an alternate decorative accent.

**The Ink on Paper Rule.** Use dark ink for readable text and control outlines; use the pale palette for fills, washes, and ornament.

## Typography

Cormorant Garamond (Georgia, serif fallback) supplies the letterform character; Manrope (system UI, sans-serif fallback) carries the instructions and actions. Both fonts are loaded with Cyrillic subsets in `@app/layout.tsx`.

- **Display:** the couple's names, medium (500), `clamp(3.25rem, 2rem + 5.5vw, 7.75rem)`, with tight leading (`0.87`) and tracking (`-0.045em`). The italic connective is smaller than the names.
- **Headline:** standard section headings use medium weight (500), `clamp(2.5rem, 2rem + 2vw, 4rem)`, and `1.05` leading. The RSVP heading uses `clamp(2.75rem, 1.9rem + 4vw, 4.75rem)` and `-0.025em` tracking.
- **Title:** smaller serif titles sit below section headings. Venue cards use `clamp(1.75rem, 1.55rem + 1vw, 2.5rem)`; the timeline uses `clamp(1.5rem, 1.3rem + 1vw, 2rem)`.
- **Body:** Manrope regular (400), `1rem` at `1.65` leading. Introductory copy can grow to `1.125rem`; secondary copy and controls use `0.875rem`, with controls in bold (700).
- **Label:** uppercase Manrope, bold (700), `0.75rem`, tracked at `0.17em` for the shared eyebrow. The RSVP step marker and countdown labels use their own tighter tracking.

## Layout

Use a centered shell up to `72rem`, with fluid gutters (`1rem` to `3rem`) and section padding (`2rem` to `6.5rem`). The RSVP shell is capped at `62rem`; copy stays narrow where it reads like a letter (`44ch` in the invitation message and `36ch` to `38ch` in the RSVP introduction). Controls and related content use the smaller spacing steps; alternating washes and open space separate sections.

Start with a single column. At `48rem`, the masthead moves to one row and suitable content splits into columns: equal widths for venue cards, and a `0.8fr / 1.2fr` split for headings beside detail lists and for the RSVP introduction beside the form. The invitation's wide story profile uses both `64rem` width and `36rem` height: copy stays on the left and the artwork is staged to its right. The RSVP roster can move its secondary action beside the field when the row itself reaches `19rem`.

## Elevation & Depth

Use paper layers for the interface and cinematic light for the artwork. Warm Beige cards, the Light Rose schedule, thin dividers, and the RSVP paper panel establish hierarchy without drop shadows on standard UI. The sticky masthead becomes translucent Warm White with a `16px` backdrop blur when scrolled. Local text halos protect legibility over the couple's stage; the inset error stroke reinforces an invalid field, not elevation.

**The Light Belongs to the Story Rule.** Keep cards and controls flat; use washes, halos, and the couple's artwork to give the invitation depth.

## Shapes

- Keep venue cards, schedule bands, and dividers square, like laid-out pieces of paper. Venue cards use a fine rose top rule; the RSVP panel uses a `3px` rose top border and softer panel corners (`0.75rem`).
- Use small corners (`0.375rem`) on text fields, radio rows, and secondary form buttons. Use fully rounded ends (`999px`) on the primary action, music toggle, and position chip.
- Keep distinctive circles and ovals for identity marks and illustrations: the masthead monogram, paired swatches, and countdown tracks.

## Components

### Buttons and Navigation

- **Primary:** a Dusty Rose pill with Soft Charcoal text and a `1px` Rose Brown border, at least `2.75rem` tall, with `0.5rem 1.5rem` padding. Hover-capable devices get a Light Rose fill on hover.
- **Secondary:** a Warm White outlined control with small corners and `0.5rem 0.75rem` padding. Hover uses Light Rose; disabled buttons use Warm Beige, subdued text, and a dashed border. The music control is a separate outlined pill with a small note icon and a text label.
- **Focus:** preserve the `2px` Rose Brown outline with a `0.25rem` offset on keyboard focus; the radio and checkbox rows additionally outline the row when its native input is focused.
- **Masthead:** pair the oval monogram with plain, bold Manrope section links. The links underline on hover and sit on a second row on narrow screens; keep sticky-header clearance for anchors and focused content.

### Fields, Panels, and Disclosures

- **RSVP fields:** keep bold Deep Rose labels above warm paper fields. Use dark outlines (not Paper Border), `2.75rem` minimum control height, and `0.5rem 0.75rem` padding. A selected radio row gets a Light Sage fill and retains its native marker. Errors use a colored stroke and explicit text.
- **Position chip:** use a compact Light Sage pill and bold tabular numerals to identify the current guest; it is not an action.
- **Venue card and RSVP panel:** venue cards use square Warm Beige panels with a fine rose rule; RSVP uses a Warm White rounded panel and a stronger rose rule. Use fluid padding from `1rem` to `2rem` and avoid shadows.
- **FAQ:** use native disclosures separated by fine rules. Put the question in dark, bold text and rotate the thin chevron when the answer is expanded.

### Invitation Signatures

- **Opening and couple scene:** the title unfolds along a thin rose crease before the hand-joining flourish. The 3D couple is decorative; the invitation uses static artwork where appropriate and does not depend on WebGL or motion for its text or actions.
- **Countdown:** an oval, softly lit illustration pairs rose and sage tracks with tabular serif numerals. Keep the live numbers and the wedding date readable independently of the tracing effects.
- Keep the title reveal, countdown effects, and masthead transitions conditional on motion preference. Music stays opt-in.

## Do's and Don'ts

- Do keep the couple's names and artwork personal, and use the established Cyrillic type pairing.
- Do keep controls at least `2.75rem` tall where the shared control pattern applies, with visible keyboard focus and explicit selected or error states.
- Do keep schedules, directions, and RSVP actions usable without 3D, animation, or audio.
- Don't replace the couple's monogram, illustrated scenes, and fold motif with generic wedding-template ornament.
- Don't use pale accent colors as body text or substitute them for control outlines.
- Don't add drop shadows to standard cards or turn every action into a filled rose pill.
