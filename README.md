This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [https://localhost:3000](https://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to load Cormorant Garamond for headings and Manrope for body text and controls. Shared design tokens live in `app/globals.css`.

## Our Story development

The normal development command automatically enables the protected production reader when all 95 private review photographs are available:

```bash
npm run dev
```

This prepares the display and finale film variants from the 95 WebPs in the ignored `.local-our-story/` directory, starts Next.js on HTTPS loopback, and prints a disposable invitation access link. Open that link once after the server is ready to establish the normal signed session, then visit the album.

| Review                    | URL                                                            |
| ------------------------- | -------------------------------------------------------------- |
| Full experience           | [Our Story](https://localhost:3000/our-story)                  |
| Start cinema at Chapter 3 | [Chapter 3](https://localhost:3000/our-story?chapter=3)        |
| Manual album              | [Manual](https://localhost:3000/our-story?manual)              |
| Open manual Chapter 6     | [Chapter 6](https://localhost:3000/our-story?manual&chapter=6) |

Use any chapter from 1 to 6. The cinema shortcut starts at that chapter when you press the play button and continues through the remaining chapters. The manual shortcut opens the selected chapter immediately. All six chapter controls remain available in both modes.

The local command uses the production reader, authenticated runtime and versioned media endpoints. It prepares private temporary image variants, does not contact AWS, and removes its generated images when the server exits normally. Review mode and URL shortcuts are available only in explicitly enabled HTTPS loopback development outside Vercel. If the private source set is missing or incomplete, the normal invitation development server starts. To opt out of local review, run `OUR_STORY_LOCAL_REVIEW=false npm run dev`. Custom loopback ports are supported with `npm run dev -- --port 3001`.

The protected reader is built before Next.js starts. After editing reader or album source, run `npm run story:runtime` and refresh the browser, or use `npm run story:runtime -- --watch` in a second terminal. If you change review image files or the image inventory, restart `npm run dev` to regenerate the manifest and photo variants.

For production media changes, `npm run story:publication` prepares and validates the publication, `npm run story:storage` generates deployment configuration or uploads and verifies private objects, and `npm run story:rehearsal` verifies authenticated HTTP delivery. Normal reader development uses `dev` and `story:runtime`; their lifecycle hooks (`predev`, `prebuild`) handle the initial runtime build automatically.

See the [Our Story delivery runbook](docs/our-story-production-image-delivery.md#local-development-with-real-photographs) for the architecture, local review checks and production media-release procedures.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
