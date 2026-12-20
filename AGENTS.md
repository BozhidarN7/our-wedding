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

## Our Story — Development Instructions

### Source of truth

Before working on the Our Story feature, read:

- The Our Story PRD.
- DESIGN.md.
- The approved storyboard and cinematic direction.
- The feature architecture document.
- The implementation progress document.
- package.json.

The PRD defines the requirements. Approved editorial documents define the story. DESIGN.md defines the visual identity.

Do not silently change approved decisions.

### Development approach

- Implement only the explicitly requested milestone.
- Build incrementally on previous approved milestones.
- Inspect existing code before introducing new abstractions.
- Follow existing project conventions.
- Do not install or upgrade dependencies without approval.
- Do not refactor unrelated wedding website functionality.
- Do not implement future milestones prematurely.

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

Run the relevant existing tests and:

- npm run lint
- npm run ts:check
- npm test

Run npm run build when appropriate.

Verify interactive changes in a browser wherever tooling permits.

Do not claim visual or device verification that was not actually performed.

### Completion protocol

After each milestone, report:

1. What was implemented.
2. Architectural decisions made.
3. Files created or modified.
4. Tests and verification results.
5. Remaining risks and unresolved decisions.
6. Manual review instructions.
7. Whether acceptance criteria were satisfied.

Update the implementation progress document.

Stop after completing the requested milestone. Do not automatically proceed to the next milestone.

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
