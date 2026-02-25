# RentX Dashboard

Frontend dashboard for the RealChainX/RentX platform, built with Next.js (App Router).  
It includes:

- public catalog browsing (`/dashboard`)
- booking/reservation flow (`/dashboard/item/[id]`)
- auth pages and session-aware UI
- client/provider dashboard flows (`/client-dashboard/*`)
- API routes that proxy requests to the backend (`/api/auth/*`, `/api/quotes/*`, `/api/services/*`, `/api/metadata/*`)

## Tech Stack

- Next.js 16 + React 19 + TypeScript
- Tailwind CSS 4
- Framer Motion
- MUI (`@mui/material`, `@mui/x-date-pickers`)
- `ethers` for wallet/on-chain interactions

## Prerequisites

- Node.js 20+ (recommended)
- npm 10+
- Running backend API (default expected at `http://localhost:4000`)

## Environment Variables

Create `rentx-dashboard/.env`:

```env
BACKEND_API_URL=http://localhost:4000
NEXT_PUBLIC_CHAIN_ID=11155111
NEXT_PUBLIC_MARKETPLACE_ADDRESS=0x0000000000000000000000000000000000000000
NEXT_PUBLIC_RPC_URL=
```

Notes:

- `BACKEND_API_URL` is used by server routes/proxies and SSR fetches.
- `NEXT_PUBLIC_CHAIN_ID` and `NEXT_PUBLIC_MARKETPLACE_ADDRESS` are required for reserve/withdraw blockchain actions.
- `NEXT_PUBLIC_RPC_URL` is optional but needed for some NFT/profile read paths.

## Install & Run

```bash
cd rentx-dashboard
npm install
npm run dev
```

App runs on `http://localhost:3000` by default.

## Available Scripts

- `npm run dev` - start development server
- `npm run build` - production build
- `npm run start` - run production server
- `npm run lint` - run ESLint

## App Structure

- `src/app/dashboard/*` - catalog and item pages
- `src/app/client-dashboard/*` - provider/client operational pages
- `src/app/auth/*` - login/register/reset/verify flows
- `src/app/api/*` - backend proxy routes
- `src/components/*` - feature UIs (dashboard, profile, booking, auth)
- `src/lib/*` - auth and backend helpers (`callBackend`, cookie forwarding, auth guards)
- `middleware.ts` - protects `/dashboard/item/*` for unauthenticated users

## Auth & Backend Flow

- Browser calls local Next API routes (`/api/auth/*`).
- Routes forward requests/cookies to the backend (`BACKEND_API_URL`).
- Session marker cookie is set in frontend (`SESSION_COOKIE`) and used by middleware/client state.
- `AuthProvider` refreshes `/api/auth/me` and keeps user state cached.

## Troubleshooting

- `Missing NEXT_PUBLIC_MARKETPLACE_ADDRESS`:
  set `NEXT_PUBLIC_MARKETPLACE_ADDRESS` in `.env` and restart dev server.
- Cannot reserve/withdraw due to network mismatch:
  ensure wallet network chain ID matches `NEXT_PUBLIC_CHAIN_ID`.
- Backend auth routes failing:
  verify backend is running and `BACKEND_API_URL` is correct.
