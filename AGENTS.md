<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project Context

- Before each task in this repo, read root `MEMORY.md`, `DESIGN.md`, and `PRODUCT.md`. For feature work, follow the relevant PRD and plan linked from `MEMORY.md`.
- After meaningful progress, update `MEMORY.md` with what is complete and verified, what is still open, and the next concrete task. Keep durable requirements in the PRD and don't store private media or credentials in memory.

## Collaboration Expectations

- Tell the user the important thing they need to know, even when it is inconvenient, unwelcome, or cuts against the current direction.
- Push back on incorrect assumptions, weak reasoning, or risky requests. Do not agree just to keep momentum.
- Ask a clarifying question when a decision is materially ambiguous and the wrong choice would change behavior, API shape, architecture, risk, scope, or cost. Do not make random important choices.
- Distinguish facts, assumptions, and recommendations clearly. When evidence is incomplete, say so directly.
- When leading a user-facing response with a likely mistake, omission, or risk, start that response with `❗️`.

## Context Markers

- Use lightweight context markers at the start of the first user-facing response after reading instruction files for the task.
- Marker order should go from broadest scope to narrowest scope.
- Only include markers for instruction sources that materially shaped the answer. Do not stack markers for every file read during exploration.
- Use the current marker registry:
- `🍀` root repo instructions in this file
- `🌐` `apps/web/AGENTS.md`
- `📘` repo docs or other non-AGENTS instruction documents that materially affected the answer
- If a needed context marker is missing from the registry, say so plainly instead of inventing a new emoji on the fly.
- Markers are a visibility aid, not proof of understanding. Keep the marker prefix short and let the actual answer demonstrate comprehension.

## Response State Markers

- After any context markers, an answer may include at most one response-state marker when it adds real signal.
- Use response-state markers sparingly. Omit them when the answer is straightforward and the state is obvious from the content.
- Use the current response-state registry:
- `❓` a material clarification is required before making an important choice
- `🧪` the answer or change was validated with a targeted test, typecheck, lint run, or other focused executable check
- `📘` the answer is primarily derived from documentation or instruction files rather than code execution
- Do not stack multiple response-state markers. Choose the single marker that best describes the current answer.
- Response-state markers supplement the answer; they do not replace stating concrete evidence, uncertainty, or next steps.

## UI SDK

- Before using ui-sdk, follow the `ui-sdk` skill if it is installed and read `node_modules/@ui-sdk/react/docs/llms.txt`.
- When building a new component, also search `node_modules/@ui-sdk/react/docs/core.md` by heading for relevant sections and read `node_modules/@ui-sdk/react/docs/rendering.md`.

## Our Story — Production Maintenance

Our Story is implemented, released and available to authorized invited guests. Maintain the existing six-chapter cinematic and manual album. Production verification and release history are recorded in [MEMORY.md](MEMORY.md) and the [production image delivery runbook](docs/our-story-production-image-delivery.md).

### Source of truth

- Use the [Our Story PRD](docs/our-story-prd.md) for product requirements and agreed editorial coverage, and [DESIGN.md](DESIGN.md) for visual identity.
- Inspect the authored album, playback implementation and relevant regression tests in `components/our-story/` for the current accepted behavior, including the picture order, captions, timing and controls.
- Consult the relevant approved editorial records or [audio cue sheet](docs/our-story-audio-cue-sheet.md) when changing narrative, photo selection, choreography or sound. Historical storyboards and milestone notes provide context for those changes.
- For access, storage, media publication and deployment checks, follow the production image delivery runbook.

### Maintenance approach

- Keep changes scoped to the requested bug fix, refinement or feature. Preserve approved story content, timing and guest interactions unless the requested change calls for updating them.
- Inspect and reuse the existing implementation before introducing new abstractions. Follow project conventions and avoid unrelated refactors.
- Do not install or upgrade dependencies without approval.
- Keep the ordinary invitation and RSVP usable independently of the album, with no story runtime or media requests when guests skip it.
- Use local review for iteration. Production changes to media, access policy or infrastructure follow the authorized release or operational workflow.

### Development and media-release commands

Use the single production reader in `components/our-story/` through the protected Next.js routes in `app/our-story/`. The private runtime uses a Vite build for authenticated delivery. The standalone prototype has been retired.

| Script                      | Purpose and when to run it                                                                                                                                                                                                                                                                                                          |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`               | Default local development. Automatically prepares the complete ignored `.local-our-story/` photo set and serves the production reader on HTTPS loopback. Open the disposable access link printed at startup to establish the normal signed session. Use `OUR_STORY_LOCAL_REVIEW=false npm run dev` for invitation-only development. |
| `npm run story:runtime`     | Rebuilds the protected reader JavaScript and CSS in `build/our-story-runtime/`. After changing reader, content, animation or playback code while the dev server is running, rebuild and refresh, or use `npm run story:runtime -- --watch` in another terminal.                                                                     |
| `predev` and `prebuild`     | npm lifecycle hooks that run `story:runtime` automatically before `npm run dev` and `npm run build`. Invoke the main commands directly; they already build the reader.                                                                                                                                                              |
| `npm run story:publication` | Offline fixture creation or preparation and verification of an explicitly approved publication input set. Produces display and film WebPs and a deterministic versioned manifest. Outputs belong in private directories outside Git worktrees.                                                                                      |
| `npm run story:storage`     | `template` and `manifest` generate private deployment configuration offline. `upload` and `verify` use the AWS CLI against the intended private bucket. Use for the relevant authorized media release or storage verification.                                                                                                      |
| `npm run story:rehearsal`   | HTTP verification of a configured fixture or approved HTTPS deployment, including session/access controls, image hashes, caching, rotation and disable/re-enable. For measured browser playback, use the separate `tools/our-story/rehearsal-browser.mjs` diagnostic.                                                               |

- For local browser verification, use `/our-story`, `/our-story?chapter=3`, `/our-story?manual`, or `/our-story?manual&chapter=6` after establishing the local session. Chapter shortcuts support 1–6. See the [local development instructions](README.md#our-story-development).
- Changes to code, captions, layout, timing and animation can be developed and verified locally using the existing photographs. A photo inventory or crop change requires restarting `npm run dev` to regenerate the local variants. Updating the published photograph bytes or inventory requires the corresponding publication and storage workflow.
- Follow the [production image delivery runbook](docs/our-story-production-image-delivery.md) for publication, cloud operations and release diagnostics. Keep fixture and approved releases isolated and follow the existing authorization and photo-consent requirements. Real-photo local review never constitutes publication approval.
- The generated runtime contains private story content. Keep it outside `public/` and `.next/static/`, served through the existing authenticated runtime route. Use disposable local credentials for review and keep production credentials and private media out of source, logs and chat.

### Design direction

The experience combines a physical photograph album, a romantic short film, a living scrapbook and a personal love letter.

Preserve warmth, intimacy, authenticity, restrained cinematic movement and intentional photographic hierarchy.

Avoid generic application layouts, excessive cards, gradients, decorative particles, unnecessary glass effects and visually distracting controls.

All guest-facing content must be in Bulgarian.

### Agent skills

Before implementing interactive UI components, load the ui-sdk skill and consult documentation bundled with the installed packages.

Use existing UI SDK primitives where appropriate. Prefer semantic native HTML where an abstraction adds no value.

Before designing or refining visual components, load the Impeccable skill. Use the relevant command or design guidance while preserving DESIGN.md and the approved creative direction.

Do not allow design skills to modify playback logic or approved editorial decisions.

### Architecture

Maintain separation between:

- Authored album content.
- Timeline calculations.
- Playback state and control.
- Visual rendering and animation.
- Audio playback and synchronization.
- Media loading and retention.
- Guest-facing controls.

Maintain one authoritative cinematic position.

The renderer and audio subsystem must follow the playback controller rather than independently advancing the story.

Avoid per-frame React tree updates, competing clocks, nested independent playback timers and nondeterministic seeking.

Use GSAP where justified for animation. Do not introduce WebGL or React Three Fiber into the album without demonstrated need and approval.

### Privacy and authenticity

Do not publish, commit or expose private originals, unapproved photographs, rough cuts or unapproved music.

Use explicitly labelled placeholders when approved assets are unavailable.

Never invent archival photographs, dates, dialogue, handwritten notes or personal memories.

### Verification

For code changes, run the relevant existing tests and `npm run lint`, `npm run ts:check` and `npm test`. Run `npm run build` for changes affecting the protected runtime, Next.js integration or production build.

- For interactive changes, verify the affected flow in the protected local reader. Cover both reading modes, responsive layouts, keyboard/focus behavior and reduced motion where relevant.
- For playback or media-loading changes, verify timing, continuity, chapter navigation, pause/resume, replay and slow or failed media as applicable. Use the runbook's measured browser diagnostics for changes affecting production loading or performance.
- For authorization, caching, runtime or media delivery changes, verify the relevant signed-in and signed-out behavior, including direct resource requests. Follow the runbook for scoped production checks after an authorized deployment.
- Report only the browser, device and deployment checks actually performed.

### Completion

Summarize the change, relevant verification, unresolved issues and any manual review needed. Update `MEMORY.md` with the current state and next concrete task. Update the PRD when approved requirements change and the runbook when operational procedures change.

## React Components

### Component Architecture

- Keep page files minimal. Pages should primarily compose components, handle routing concerns, and coordinate page-level data requirements.
- Do not implement large UI sections or complex business logic directly inside page files.
- Extract reusable or logically independent UI sections into separate components.
- Use meaningful, descriptive component names that clearly communicate their purpose.
- Follow the **Single Responsibility Principle**: each component should have one clear responsibility.
- Prefer composition over large, monolithic components.

### Component Organization

- Keep feature components in the top-level `components/` directory, alongside `app/`. Organize them by **feature or domain** (for example, `components/invitation/`). Keep route files in `app/`.
- Each component must have its own directory.
- Use **PascalCase** for component names, filenames, and component directories.
- Keep component-specific styles, tests, types, and utilities colocated with the component.
- Use `components/shared/` only for components that are genuinely reusable across multiple features.
- Avoid creating unnecessary abstractions or extracting trivial components that do not improve readability, maintainability, or reuse.

### Component File Structure

Each component should follow this structure:

```text
ComponentName/
├── ComponentName.tsx
├── ComponentName.module.css
├── ComponentName.test.tsx
└── index.ts
```

**File responsibilities:**

- `ComponentName.tsx` — Component implementation.
- `ComponentName.module.css` — Component-specific styles.
- `ComponentName.test.tsx` — Component tests.
- `index.ts` — Public exports for the component.

### Component Implementation Rules

- Use functional React components with TypeScript.
- Define explicit TypeScript types for component props.
- Keep components focused and reasonably sized.
- Extract complex stateful logic into custom hooks when it improves separation of concerns.
- Avoid unnecessary prop drilling; prefer composition or appropriate state management when needed.
- Use named exports for components unless the framework requires a default export.
- Do not create additional files, hooks, or abstractions unless they serve a clear purpose.

### Imports and Exports

- Use the project-root `@/` alias for imports between directories (for example, `@/components/invitation/InvitationHero`). Keep same-directory imports and exports relative.
- Export components through their `index.ts` file.
- Prefer importing components through their public exports rather than directly referencing implementation files.
- Avoid circular dependencies between features and components.
- Keep internal component utilities private unless they need to be reused elsewhere.

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, from this file's directory run `npx --no-install next internal agent-feedback-instructions` once without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->
