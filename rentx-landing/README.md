# RentX Landing

Marketing/brand landing page for the RealChainX/RentX platform, built with Next.js App Router.

The landing emphasizes:

- premium long-scroll storytelling layout
- animated sections with Framer Motion
- light/dark theme switching (`next-themes`)
- media-rich hero/listing sections (images + videos)

## Tech Stack

- Next.js 16 + React 19 + TypeScript
- Tailwind CSS 4
- Framer Motion
- `next-themes`
- `lucide-react`

## Prerequisites

- Node.js 20+ (recommended)
- npm 10+

## Install & Run

```bash
cd rentx-landing
npm install
npm run dev
```

App runs on `http://localhost:3000` by default.

## Environment Variables

Create `.env.local` (or copy from `.env.example`) and configure:

```bash
BACKEND_API_URL=https://backend.realchainx.net
```

## Available Scripts

- `npm run dev` - start development server
- `npm run build` - production build
- `npm run start` - run production server
- `npm run lint` - run ESLint

## Project Structure

- `src/app/page.tsx` - complete landing composition (hero, features, FAQ, CTA, footer)
- `src/app/layout.tsx` - metadata and font setup
- `src/app/providers.tsx` - theme provider
- `src/app/globals.css` - global styles and design tokens
- `public/images` - listing/brand image assets
- `public/videos` - background video assets

## Notes

- The waitlist form calls `POST /api/waitlist` (Next.js route handler), which proxies to `${BACKEND_API_URL}/api/waitlist/join`.
- Some content in `page.tsx` is intentionally placeholder/demo copy and can be replaced with production messaging.
- Metadata in `layout.tsx` is set for deployed preview URLs and can be updated for final domain branding.
