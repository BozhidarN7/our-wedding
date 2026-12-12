# Project Memory

## Active Feature

**„Нашата история“** is an optional six-chapter letter from Божидар to Сиси. Her school note opens it; their reunion, shared adventures and small rituals lead to a quiet first-home chapter. The proposal leads back to the first kiss and wedding date, **15 May**, eight years apart. His reply on the **15 May 2027** card ends the album.

- [Feature PRD](docs/our-story-prd.md) is the source for the agreed story treatment, coverage, scope, and acceptance criteria. Read it before work on the story.
- [Original story and asset plan](.kilo/plans/1796551715540-our-story-treatment.md) is historical context and a source of earlier dates and draft copy, not the current shot list or timing target.
- [PRODUCT.md](PRODUCT.md) and [DESIGN.md](DESIGN.md) remain the app-wide product and visual references.

## Current State

- **Editorial treatment confirmed:** Adventures lead the middle, with both July 2022 Rila Lakes photos in a dedicated scene. Keep early birthday photos separate from the first kiss, tell the move-in over the renovation sequence, and end on the reply with no extra page. Nearly all approved photos should appear in automatic playback through holds, small groups and montages, with individual inspection on pause. Target 3:00–3:30 without rushing anchors. This is not a final cut.
- **Photo catalog reviewed:** Verified one entry per original JPEG: 95 of 95, with no duplicates or extras. All catalog entries informed the treatment and key originals were spot-checked. That does not constitute individual crop, consent or rights approval. Originals and catalog remain private; no media has been imported or approved for publication.
- **Visual concept prepared:** [Standalone concept board](docs/our-story-concept.html) shows representative frames from all six chapters, including the cover, green note, desktop Rila spread, paused photo inspection and closing date cards. Inspected browser captures at 390px and 1440px and checked for horizontal overflow at 320px. Uses labeled illustrations and draft text only; no private media or app changes.
- **Chapter 1 storyboard approved:** The user confirmed approval of the [Chapter 1 storyboard](docs/our-story-chapter-1-storyboard.md): 41.6 s through its outgoing turn, with the proposed first score cue on the finished cake at 31.5 s. The six-chapter allocation in the same document is still provisional: 200 s, 20 logical pages plus the cover, 89 playback candidates and six reserves. Storyboard approval does not clear media, crops, or the recording.
- **Visual baseline:** The approved standalone opening established the linen cover, green note transcript, dated letter pages, and birthday pair with labeled 3:4 placeholder mounts. The renderer reuses its styles, shared tokens, and local Cormorant Garamond and Manrope fonts.
- **Pending:** The actual note silhouette, face and cake crops, watermark handling, final Bulgarian copy and reply, score, publication consent and protected production access are still unverified.
- **Technical direction:** One authored timeline that works with audio off. A visual master clock with audio following is a candidate, not a selection. Validate timing and controls after the opening creative proof; library and delivery choices remain open.
- **Typed content milestone complete:** `components/our-story/` models the album hierarchy and compiles validated, integer-millisecond intervals for the opening, beats and turns. Test-only fixtures verify the Chapter 1 outgoing turn, distinct montage positions and shared group timestamps.
- **Design tooling:** Refreshed `.impeccable/design.json` against `DESIGN.md` and the implemented components without changing the design source or app. Doctor no longer flags the sidecar as stale. All ten preview snippets parsed successfully; the six updated previews were checked at desktop and mobile widths. Optional `DESIGN.md` compaction was not applied.

## Implementation Progress

- **Functional album renderer complete:** `components/our-story/StoryAlbumReader/` displays one logical page from the typed album at any viewport width. Manual reading immediately renders the selected page's settled beat without consulting timeline durations. UI SDK buttons support explicit entry, non-wrapping Previous/Next, and close. Arrow keys step between pages; Escape closes to the cover. Entry and page changes focus the page heading, which describes its position, and exit restores focus to the opener. The chapter indicator shows six non-interactive segments without titles or future content.
- **Local fixture only:** `npm run prototype:story` serves `http://127.0.0.1:4173/`. The preview imports the four-page `openingAlbumFixture` and does not import the synthetic Chapter 2 used in tests. It includes labeled placeholders and no original media. No production invitation entry/route, automatic playback, audio playback, or animated page turns were added.
- **Verified:** `npm run lint`, `npm run ts:check`, `npm test` (256 passed, one skipped), and the standalone Vite build passed. Chromium checks covered Enter/Space, arrow navigation, boundaries, six segments, Escape and pointer exit, focus restoration, and responsive layout at 320 × 568, 390 × 844 and 1440 × 900. No physical-device or screen-reader check was performed.

## Next Task

Review the functional preview on a phone: open the album, read all four pages, and check the note, placeholder hierarchy, and return to the cover. Keep later content, timed playback, and original media out of scope until separately approved.

After meaningful work, update this file with what was completed and verified, what remains open, and one concrete next task. Put durable changes to feature requirements in the PRD and editorial changes in the story plan. Do not store a conversation transcript, credentials, private links, or raw media here.
