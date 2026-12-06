# Project Memory

## Active Feature

**„Нашата история“** is an optional, photo-first cinematic story for wedding guests, not a carousel. It is Божидар's letter back to Сиси, told in short Bulgarian captions addressed to her. It opens on her real school note and ends by revealing that their wedding on **15 May 2027** is exactly eight years after their first kiss. The experience should feel personal and authored: hold on the note and ring, make the birthday photo the first image of them together, and let Paris lead into a short travel montage rather than a timeline of every trip.

- [Feature PRD](docs/our-story-prd.md) is the source for creative intent, requirements, proposed technology, scope, and acceptance criteria. Read it before work on the story.
- [Story and asset plan](.kilo/plans/1796551715540-our-story-treatment.md) is the source for the chronology, chapter treatments, and asset selection. It is not a player implementation plan.
- [PRODUCT.md](PRODUCT.md) and [DESIGN.md](DESIGN.md) remain the app-wide product and visual references.

## Current State

- **Done:** The six-chapter treatment is agreed as the starting point, not a final cut. The PRD now specifies chapter-level creative direction, sound, guest controls, and approval gates. The reply stays on the final date card, chapter segments show progress only in the MVP, and replay retains the guest's music choice.
- **Pending:** Private selection and review of the real photos, final Bulgarian captions, music, and the story's production access decision. No story route, player, or media has been implemented for this feature.
- **Technical direction:** One authored timeline that works with audio off. A visual master clock with audio following is a candidate, not a selection. Validate timing and controls after the opening creative proof; library and delivery choices remain open.
- **Design tooling:** Refreshed `.impeccable/design.json` against `DESIGN.md` and the implemented components without changing the design source or app. Doctor no longer flags the sidecar as stale. All ten preview snippets parsed successfully; the six updated previews were checked at desktop and mobile widths. Optional `DESIGN.md` compaction was not applied.

## Next Task

Prepare the **Chapter 1 Cinematic Storyboard and Creative Treatment** before implementation: privately review the note scan or straight-on photo, one cake-preparation photo, and the first photo together from June 2019. Map the note, walk, kiss, and birthday reveal into a phone-first sequence with readable holds, provisional sound cues, and a still/silent equivalent. Planning can begin with labelled placeholders; creative sign-off needs the real images. Build the local Chapter 1 prototype only once separately authorized. Do not publish media or build the full player as part of the documentation handoff.

After meaningful work, update this file with what was completed and verified, what remains open, and one concrete next task. Put durable changes to feature requirements in the PRD and editorial changes in the story plan. Do not store a conversation transcript, credentials, private links, or raw media here.
