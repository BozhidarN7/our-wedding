# Project Memory

## Active Feature

**„Нашата история“** is an optional, photo-first story for wedding guests. The original treatment is Божидар's letter back to Сиси, opening on her school note and ending with the connection between their first kiss and their wedding on **15 May 2027**. After reviewing the archive, Божидар wants guests to see nearly all the selected photos as a record of the eight years together. The format for showing that collection has not been agreed; the PRD still records the original treatment.

- [Feature PRD](docs/our-story-prd.md) is the source for creative intent, requirements, proposed technology, scope, and acceptance criteria. Read it before work on the story.
- [Story and asset plan](.kilo/plans/1796551715540-our-story-treatment.md) is the source for the chronology, chapter treatments, and asset selection. It is not a player implementation plan.
- [PRODUCT.md](PRODUCT.md) and [DESIGN.md](DESIGN.md) remain the app-wide product and visual references.

## Current State

- **Done:** The six-chapter treatment is agreed as the starting point, not a final cut. The PRD now specifies chapter-level creative direction, sound, guest controls, and approval gates. The reply stays on the final date card, chapter segments show progress only in the MVP, and replay retains the guest's music choice.
- **Photo catalog complete:** The private `Our Story Photo Reference.md` sits beside the originals and their owner notes, outside the repo. Verified one entry per original JPEG by exact filename: 95 of 95, with no duplicates or extras. Each entry separates visual details from event context and flags uncertainty where relevant. No media has been imported or approved for publication.
- **Pending:** Decide how guests see nearly all the photos, then approve the revised treatment, selected media, final Bulgarian captions, music, and production access. No story route, player, or media has been implemented for this feature.
- **Technical direction:** One authored timeline that works with audio off. A visual master clock with audio following is a candidate, not a selection. Validate timing and controls after the opening creative proof; library and delivery choices remain open.
- **Design tooling:** Refreshed `.impeccable/design.json` against `DESIGN.md` and the implemented components without changing the design source or app. Doctor no longer flags the sidecar as stale. All ten preview snippets parsed successfully; the six updated previews were checked at desktop and mobile widths. Optional `DESIGN.md` compaction was not applied.

## Next Task

Resume editorial discussion on the main decision: whether nearly all photos play automatically, appear in grouped scenes, or are available to browse alongside a shorter playback. Once the couple agrees on the format, revise the treatment and plan the opening storyboard. Build the local opening prototype only once separately authorized. Do not publish media or build the full player as part of the documentation handoff.

After meaningful work, update this file with what was completed and verified, what remains open, and one concrete next task. Put durable changes to feature requirements in the PRD and editorial changes in the story plan. Do not store a conversation transcript, credentials, private links, or raw media here.
