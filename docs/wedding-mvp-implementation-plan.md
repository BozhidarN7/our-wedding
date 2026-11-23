# Wedding MVP: Guest-Facing Design Scaffold

This is a plan for a reviewable frontend prototype, not a guest-ready RSVP system. It narrows the original [wedding requirements](wedding-app-requirements.md) according to the decisions made during the planning interview. No implementation is authorized by this document.

## Confirmed Scope

| Decision            | First milestone                                                                                                                                     |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Language and layout | Bulgarian UI and metadata, English URL paths and section IDs, mobile-first layout.                                                                  |
| Access and routing  | `/` is the public invitation and wedding information. `/rsvp` is a separate public demo, accessible directly and from the homepage. No access gate. |
| Visual direction    | Editorial invitation: prominent serif couple names, a portrait-oriented photo placeholder, generous spacing, and restrained decoration.             |
| Content             | Clearly labeled Bulgarian sample copy and a local visual placeholder. Do not invent a real venue address, contact, or countdown target.             |
| RSVP                | Interactive demo for one fictional household. Guests can try a per-person response and a clearly labeled demo result. Nothing is sent or saved.     |

Excluded: admin pages and workflows, backend code and real RSVP rules, databases, APIs, authentication, invitation tokens and personalization, real guest or dietary data, exports, additional features listed as out of scope in the brief, and all 3D, scroll storytelling, and audio work. No 3D proof of concept is part of this plan. The original requirements remain a reference for a separately approved later milestone, not an additional checklist for this one.

## Repository Assessment

| Area                    | Observed baseline and reuse                                                                                                                                                                                                                                                                                  |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Workspace               | Single root npm package and Next.js App Router. `package.json` and `package-lock.json` resolve Next.js 16.4.6, React/React DOM 19.3.0, and TypeScript 5.9.3. `.nvmrc` pins Node 26.9.0.                                                                                                                      |
| Routing and UI          | `app/page.tsx` serves the only application route, `/`: an English placeholder invitation with two `#celebration` links, an inline decorative SVG, and one details section. `app/layout.tsx` renders `lang="en"`, English metadata, and the existing fonts. No RSVP or shared site navigation is implemented. |
| Styling                 | Reuse `app/globals.css` semantic colors, spacing, font variables, `.site-shell`, `.button-primary`, focus styles, and 44px control token. It already defines ten of the eleven brief palette colors. `app/page.module.css` already uses a mobile-first layout and adds columns at `48rem`.                   |
| Assets and localization | No wedding photos or character assets found. Keep Cormorant Garamond and Manrope. The installed font definitions support Cyrillic for both; the current Latin preload choice is not a coverage guarantee. Verify actual Bulgarian glyphs and preload behavior.                                               |
| Infrastructure          | No database, API routes, Server Actions, authentication, storage, or deployment configuration found. `next.config.ts` enables Cache Components, partial prefetching, and React Compiler; none needs to change for the prototype.                                                                             |
| Testing                 | Existing Vitest 4.1.12, jsdom, Testing Library, ESLint and Next type generation are sufficient for component and build checks. `app/page.test.tsx` currently checks the English hero heading and original links. No browser test runner or CI config found.                                                  |

Before implementing, consult the installed Next.js guides under `node_modules/next/dist/docs/` for layouts/pages, Server and Client Components, metadata, and fonts, as required by `AGENTS.md`. The configured dev command uses `https://localhost:3000` by default.

## Architecture and Technology

- Keep the root layout and both route pages as Server Components with static content and metadata. Reuse CSS Modules for route styling. Use ordinary section links for the homepage and a Next `Link` between routes. No locale-prefixed URLs or i18n package for one language.
- Keep homepage content in a small typed module local to the route, not in a CMS or a translation store. Use a separate RSVP client component with ephemeral React state; put no demo state in the shared layout or URL.
- No new dependencies. Use existing Next.js, React, TypeScript, CSS and the test stack. Use native links, buttons, fieldsets, radios, and FAQ disclosure controls. UI SDK is installed but not used; this scaffold does not require adopting or removing it.
- Keep both pages usable as documents without JavaScript. Only the demo interactions need hydration. Keep the RSVP disclaimer and link home available without it, and show a Bulgarian explanation that interaction requires JavaScript.

Proposed files (only add a shared component if markup is genuinely shared):

```text
app/
  layout.tsx                  # Bulgarian document, metadata, fonts
  globals.css                 # existing shared tokens and focus styles
  not-found.tsx               # Bulgarian 404 and return link
  page.tsx                    # public homepage sections
  page.module.css             # editorial layout and responsive styles
  page.test.tsx               # headings, sections, CTA and placeholders
  wedding-content.ts         # preset Bulgarian copy and placeholder status
  rsvp/
    page.tsx                  # static intro, disclaimer and navigation
    rsvp-demo.tsx             # fictional household and client-only controls
    rsvp-demo.module.css      # mobile controls, error and result states
    rsvp-demo.test.tsx        # selection, validation, edit and reset
```

## Guest Experience

| Surface                  | Deliverable and acceptance criteria                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Invitation hero on `/`   | One H1 using clearly fictional sample couple names, wedding date placeholder, welcoming Bulgarian invitation copy rather than guest personalization, and a visible RSVP demo CTA. Use a fixed-aspect-ratio portrait area with local artwork (for example, adapt the existing SVG). No third-party image requests or fabricated photo credit.                                                                                          |
| Wedding details on `/`   | Provide distinct sections for the ceremony and reception, an ordered schedule, venues and directions, dress code, parking, FAQ, and contact. Use English IDs such as `#schedule`, `#venues`, and `#faq`. Make missing details obvious; no dead links, embedded maps, invented addresses, or unapproved personal contact details. Repeat the demo CTA near the end.                                                                    |
| Countdown and directions | Include a design-ready date/countdown position, with Bulgarian copy when the date is not confirmed. Do not run a clock, show fake live values, or link to a guessed location. The clock and Google Maps links activate only in a follow-up with a confirmed timestamp and venue.                                                                                                                                                      |
| RSVP on `/rsvp`          | Clearly label the demo on the homepage CTA, near the start of the RSVP page, and in the result. Show two fictional invitees, each with labeled attend/decline radio options. Start unanswered. Trying the demo with an unanswered invitee gives a Bulgarian inline validation message; answering both shows a local summary, including when both decline. Allow editing the choices or resetting the demo. Provide a clear link home. |
| Mobile and language      | Start with one column at narrow widths; use more columns only where they improve scanning. Bulgarian visible copy, browser titles, navigation names, accessibility labels, validation, and fallback states; `lang="bg"`. Keep controls at least 44px high, visible keyboard focus, and normal text at WCAG AA contrast. Do not use muted palette text for small essential copy unless measured contrast passes.                       |

### Data and Privacy Boundary

- `wedding-content.ts` holds public display data and placeholder flags: invitation copy, section content, and fixture schedule entries. Treat any content in this module as public. A bulleted list or explicit missing status is enough; no database-shaped model.
- The demo uses two fixed fictional invitee display labels and IDs. Local state holds only a choice per ID (`unanswered`, `attending`, or `declining`) and the current UI state. Do not introduce free-text fields, a guest-name entry, an editable guest list, or a dietary/allergy field.
- The demo action is a `type="button"` handled locally, not an HTML submission. No RSVP requests, query parameters, analytics events, cookies, browser storage, or telemetry for choices. Reloading or opening the demo in a new tab starts over. Do not use copy that could imply the couple received a response.

## Implementation Roadmap

| Task                             | Objective and files                                                                                                                                                                         | Dependencies                                                                                   | Acceptance and verification                                                                                                                     | Complexity / risk                                                                                  |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| 1. Localize the foundation       | Update `app/layout.tsx`, `app/globals.css` as needed, and `app/not-found.tsx`. Set document language, Bulgarian metadata, Cyrillic preload as warranted, and shared responsive conventions. | None.                                                                                          | Build; inspect page source and Cyrillic typography on mobile; check focus and 404 copy.                                                         | Small. Font fetching uses build-time network access.                                               |
| 2a. Build the editorial homepage | Populate `app/wedding-content.ts`; replace the starter presentation in `app/page.tsx` and `app/page.module.css`; update `app/page.test.tsx`.                                                | Task 1 typography and token decisions; agreed `/rsvp` path.                                    | Heading and CTA are present, details and placeholder states are readable, and there is no horizontal overflow at narrow widths.                 | Medium. Long Cyrillic names or venue labels can stress spacing; do not rely on short fixture copy. |
| 2b. Build the RSVP demo          | Add the `/rsvp` files. Wire native attendance options, local validation, summary, edit and reset.                                                                                           | Task 1 typography and token decisions; agreed `/rsvp` path. Does not depend on task 2a markup. | Component tests for unanswered, mixed, and all-declined results plus edit/reset. Browser confirms no RSVP network or storage operations.        | Medium. The main risk is users mistaking the demo for a real response.                             |
| 3. Verify the preview            | Check both routes together and fix only blocking layout, navigation, language, accessibility or scope issues.                                                                               | Tasks 2a and 2b.                                                                               | Build and repo commands pass; complete the browser checks below. Preview is explicitly labeled and can be reviewed without backend credentials. | Small. Emulator checks alone may miss mobile Safari behavior.                                      |

Tasks 2a and 2b can run in parallel after task 1. Keep the initial phase to these four bounded tasks. Optional after acceptance: refine spacing, adjust the decorative artwork, or add a static social preview using only approved imagery and Bulgarian copy. None should delay review of the core flow.

## Testing and Performance

- Run `npm test`, `npm run lint`, `npm run ts:check`, and `npm run build` once implementation exists. Use role-, label-, and link-based Testing Library assertions. Keep browser verification manual for this scaffold rather than introducing an E2E dependency.
- Serve the production build and check at 320px, a representative 375-390px mobile width, and a desktop width. Include iOS Safari and Android Chrome, on devices if available. Verify the hero does not shift, Cyrillic text wraps at 200% zoom, and the CTA and return link are easy to find and use.
- Use keyboard-only navigation and a screen reader smoke test. Check heading hierarchy, fieldset legends, arrow-key radio selection, FAQ controls, visible focus, and an announced outcome or validation message. Make the state change understandable without relying on color. With JavaScript disabled, verify the homepage and both routes' navigation still work and the demo limitation is clear.
- Monitor the RSVP flow in browser DevTools: using the demo itself sends no requests, changes no URL, and writes nothing to cookies or web storage. Reload the page and confirm it starts unanswered. Inspect route metadata for Bulgarian and mark placeholder previews `noindex`; that setting is not an access control.
- On a throttled mobile profile, verify that the initial invitation and CTA appear promptly, the portrait has reserved space, and there are no remote runtime asset requests or interactive dependencies for the homepage. Keep the RSVP controls' client code out of the homepage component tree.

## Risks, Approvals, and First Task

- **False confirmation:** This preview is not a live invitation response system. Keep the demo designation visible before and after interaction and don't use it to track actual attendance.
- **Unapproved public information:** Use fixtures only. Before replacing them, get approval for the names, date and timezone, schedule, ceremony/reception details, map destinations, contact channel, and rights to any photos. Use a confirmed timestamp with the event timezone when implementing the real countdown; do not infer it from the visitor's device.
- **Mobile legibility:** Verify Cyrillic fonts and color contrast early. Prioritize clear details and controls over fine decoration. If the build cannot fetch the configured fonts reliably, investigate licensed local copies as a follow-up rather than changing fonts by default.
- **Approval needed now:** Approve this scope and the start of application work. No backend, hosting provider, real-data, or 3D decisions block the prototype. Real wedding copy and activating real RSVP require separate approval.

**First implementation task after approval:** localize the root document and metadata, verify Cormorant Garamond and Manrope on Bulgarian text at a narrow viewport, and confirm the existing palette, spacing and focus tokens before building the two page layouts.
