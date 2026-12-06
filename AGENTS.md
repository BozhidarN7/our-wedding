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
