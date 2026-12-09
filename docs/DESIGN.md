### Direction

The printed festival programme informs the typography, colours and schedule layout.

### Type

- Headings: Newsreader (variable, loaded through `next/font/google`). Weight 500–600 for page headings, line-height 1.05–1.15, letter-spacing -0.01em. Italic only for one emphasised word per heading at most. The hero uses Barlow Condensed at weight 800.
- Body and UI: Instrument Sans, 400/500/600, 16px base, line-height 1.6.
- Labels, dates, times, fees, references: IBM Plex Mono, 400/500. Small labels are uppercase with 0.06em tracking at 12–13px.
- Scale: 12, 14, 16, 18, 22, 28, 40, 56, 72. The hero heading scales with the available width using `clamp()`.
- Numerals in times and fees are tabular.
- Do not use Inter, Roboto, Poppins, Montserrat, Space Grotesk, or techno fonts. Do not fall back to the browser default look: every family has a proper fallback stack.

### Color tokens (CSS variables on `:root`, mapped into the Tailwind theme)

| Token | Value | Use |
| --- | --- | --- |
| paper | #F7F3EA | Page background |
| paper-deep | #EEE7D7 | Alternate bands, placeholders |
| ink | #151F3A | Text, primary buttons, rules of emphasis |
| ink-soft | #4B5266 | Secondary text |
| rule | #D8CFBA | Hairlines (1px) |
| saffron | #D98324 | Marks, underlines, small fills. Never body text on paper |
| saffron-deep | #9A5509 | Accent text on paper (passes 4.5:1) |
| success | #2F6B4F | Confirmed |
| danger | #A3392B | Errors |

The application uses a light paper theme. The landing hero pairs a warm paper surface with a festival portrait and a dark scrim around the image caption.

### Layout and components

- Container max-width 1180px, 12-column grid, 24px gutters, 20px side padding on mobile. Section spacing 96px desktop, 56px mobile. Design at 360px first; check 360, 768, 1280.
- Dividers are 1px `rule` hairlines. No box-shadows. Corner radius 2px on buttons and inputs, none on images.
- Event listings pair an illustrative photo with the title, summary, time, venue, fee and registration action. The schedule stays in index rows.
- Status is text with a small square marker, not a pill. Never convey status by color alone.
- Buttons: primary is solid ink with paper text; secondary is a 1px ink outline; both 44px minimum height. Links are underlined (1px, offset 3px). Focus ring: 2px ink outline with 2px offset.
- Forms: label above the field, hairline border, help and error text below, error in danger with an icon-free text message.
- The landing page uses a short opening curtain, headline scaling, a full-colour Three.js photo that pulls back and drifts vertically on scroll, an angled reveal between stage and audience photos, and below-the-fold reveals. Keep the content accessible by keyboard and show the final layout immediately when reduced motion is enabled.

### Imagery and copy

- The hero and archive photographs come from the [PSIT Ignitia archive](https://psitche.ac.in/AnnualEvents.php?title=ignitia&c=88). Event cards and details use generated sample photos with illustrative labels.
- Copy is plain and specific, in sentence case. No superlatives or buzzwords (unleash, ultimate, next-gen, revolutionary). Dates read like `12 Mar, 10:00 IST`; money reads like `₹250`.

### Accessibility

Semantic landmarks, one h1 per page, visible focus, 44px touch targets, labelled form fields, alt text on every image, 4.5:1 contrast for text.
