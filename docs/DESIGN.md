### Direction

An editorial programme guide: calm, typographic, schedule-first. It should look like a carefully set festival booklet, not a startup landing page. Quiet beats clever everywhere.

### Type

- Headings: Newsreader (variable, loaded through `next/font/google`). Weight 500–600, line-height 1.05–1.15, letter-spacing -0.01em. Italic only for one emphasised word per heading at most.
- Body and UI: Instrument Sans, 400/500/600, 16px base, line-height 1.6.
- Labels, dates, times, fees, references: IBM Plex Mono, 400/500. Small labels are uppercase with 0.06em tracking at 12–13px.
- Scale: 12, 14, 16, 18, 22, 28, 40, 56, 72. The hero heading uses `clamp()` between 40 and 72.
- Numerals in times and fees are tabular.
- Do not use Inter, Roboto, Poppins, Montserrat, Space Grotesk, or any techno or display font. Do not fall back to the browser default look: every family has a proper fallback stack.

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

No dark mode. No gradients anywhere.

### Layout and components

- Container max-width 1180px, 12-column grid, 24px gutters, 20px side padding on mobile. Section spacing 96px desktop, 56px mobile. Design at 360px first; check 360, 768, 1280.
- Dividers are 1px `rule` hairlines. No box-shadows. Corner radius 2px on buttons and inputs, none on images.
- Section headings carry a mono number and label, for example `01 Events`, above a serif title.
- Event lists are index rows (time, title and summary, venue, fee or status in a row), not card grids.
- Status is text with a small square marker, not a pill. Never convey status by color alone.
- Buttons: primary is solid ink with paper text; secondary is a 1px ink outline; both 44px minimum height. Links are underlined (1px, offset 3px). Focus ring: 2px ink outline with 2px offset.
- Forms: label above the field, hairline border, help and error text below, error in danger with an icon-free text message.
- Motion: 150ms color and underline transitions, one fade for the lightbox. Honor `prefers-reduced-motion`. No parallax, marquee, scroll effects, or entrance animations.

### Imagery and copy

- Photos come from the organizers. Until then a placeholder is a flat paper-deep rectangle with a mono caption reading Photo pending. No AI-generated imagery, stock illustrations, blobs, sparkles, or emoji.
- Copy is plain and specific, in sentence case. No superlatives or buzzwords (unleash, ultimate, next-gen, revolutionary). Dates read like `12 Mar, 10:00 IST`; money reads like `₹250`.

### Accessibility

Semantic landmarks, one h1 per page, visible focus, 44px touch targets, labelled form fields, alt text on every image, 4.5:1 contrast for text.

### Frontend review for Ignitia

- Lead with the programme. On a 360px screen, visitors should be able to identify an event, read its time and venue, and find its primary action. Group related information through spacing. Remove badges and repeated labels that add no information. [UI editing examples](https://www.instagram.com/reel/DfcnAJFhAa1/)
- Align times and fees with tabular numerals. Test long event titles, headline wrapping, focus outlines and touch targets with realistic content. If loading placeholders are needed, reserve the final row height. Payment success always waits for backend confirmation. [Design terminology and examples](https://www.instagram.com/reel/Dgnq6kfMR_8/)
- Use the gallery lightbox as the place to apply motion from the visual references. Use a CSS fade, return focus to the thumbnail on close, and skip the transition with reduced motion. Keep native scrolling on the programme and registration pages. [Animation references](https://www.instagram.com/reel/Dej3oaeqrry/)
- Review each implemented screen in the browser against one visitor task. On the schedule, find an event by day and venue. On its detail page, find the fee and registration action. Repeat at 360px and with keyboard navigation. [Hallmark](https://github.com/nutlope/hallmark)
- Review screenshots of the same event at phone and desktop widths. Look first at reading order, then at type, spacing and copy. Verify that a long title still leaves the time, fee and registration status easy to scan. [Unslop](https://github.com/heydamir/unslop)
