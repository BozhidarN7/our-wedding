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
- **Storyboard drafted for approval:** [Chapter 1 storyboard and six-chapter allocation](docs/our-story-chapter-1-storyboard.md) specifies a 41.6 s opening and proposes first sound on the finished cake at 31.5 s. Checked the timing arithmetic and reconciled 89 playback candidates plus six reserves to all 95 catalogued originals. The full draft budgets 200 s and 20 logical pages plus the cover. Checked the dimensions of the three opening files; crops, playback, and score have not been reviewed in a prototype. No media imported or app code changed.
- **Local opening proof ready for visual approval:** `npm run prototype:story` serves [the standalone prototype](prototypes/our-story/) only on `127.0.0.1:4173`. It contains the linen cover, green note transcript, two dated letter pages, and the birthday pair with labeled 3:4 placeholder mounts. It uses shared design tokens, local Cormorant Garamond and Manrope, and manual UI SDK controls. Captured all five views in Chromium at 390 × 844 and 1440 × 900; checked keyboard page turns and overflow at 320 × 568. Lint, types and tests passed (202 passed, one skipped). No originals, automatic playback, music, or production route were added.
- **Pending:** Visual approval of binding, typography, and birthday framing. The actual note silhouette, face and cake crops, watermark handling, final Bulgarian copy and reply, score, publication consent and protected production access are still unverified.
- **Technical direction:** One authored timeline that works with audio off. A visual master clock with audio following is a candidate, not a selection. Validate timing and controls after the opening creative proof; library and delivery choices remain open.
- **Design tooling:** Refreshed `.impeccable/design.json` against `DESIGN.md` and the implemented components without changing the design source or app. Doctor no longer flags the sidecar as stale. All ten preview snippets parsed successfully; the six updated previews were checked at desktop and mobile widths. Optional `DESIGN.md` compaction was not applied.

## Next Task

Hold for visual approval of the manual opening on phone and desktop. Review the cover material, note readability, spacing of the dated pages, and cake/portrait hierarchy. Any later use of original media or implementation of timed playback requires separate authorization.

After meaningful work, update this file with what was completed and verified, what remains open, and one concrete next task. Put durable changes to feature requirements in the PRD and editorial changes in the story plan. Do not store a conversation transcript, credentials, private links, or raw media here.
