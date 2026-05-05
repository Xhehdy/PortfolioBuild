# PortfolioBuild

PortfolioBuild is a React, Vite, TypeScript, Tailwind CSS, and shadcn-style portfolio website builder designed for polished portfolio creation and future expansion.

## Current client package

The default package is the Basic tier:

- 3 portfolio templates
- instant iframe preview
- editable business details and services
- downloadable HTML export
- no AI generation
- no ZIP export
- no authentication
- no saved projects

## Upgrade-ready stack

- React + Vite + TypeScript
- Tailwind CSS
- shadcn-style Radix UI components
- Zustand state management
- iframe website preview
- public website share links after deployment
- template registry
- Express backend for AI and license entitlements
- Supabase-ready client setup
- JSZip-powered advanced export path

## Feature tiers

| Feature | Basic | Pro | Premium |
| --- | --- | --- | --- |
| Classic template | Yes | Yes | Yes |
| Modern template | Yes | Yes | Yes |
| Minimal template | Yes | Yes | Yes |
| Creative premium template | No | Yes | Yes |
| HTML export | Yes | Yes | Yes |
| ZIP export | No | Yes | Yes |
| AI copy generation | No | Yes | Yes |
| Device preview controls | No | Yes | Yes |
| Theme color controls | No | Yes | Yes |
| Supabase Auth | No | No | Yes |
| Saved projects | No | No | Yes |

## Frontend setup

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env` and adjust values only when needed.

```bash
VITE_API_URL=http://localhost:3001
VITE_CLIENT_LICENSE_KEY=
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_PUBLIC_SHARE_ORIGIN=
```

Leaving `VITE_CLIENT_LICENSE_KEY` blank keeps the app on the Basic tier.

Set `VITE_PUBLIC_SHARE_ORIGIN` to the deployed app URL when you want the Share button to generate public website links instead of localhost links.

## Backend setup

```bash
cd server
npm install
npm run dev
```

Copy `server/.env.example` to `server/.env`.

```bash
PORT=3001
AI_API_KEY=
OPENAI_API_KEY=
AI_BASE_URL=
AI_MODEL=gpt-3.5-turbo
PRO_LICENSE_KEY=
PRO_LICENSE_OWNER=Pro Client
PREMIUM_LICENSE_KEY=
PREMIUM_LICENSE_OWNER=Premium Client
UPGRADE_URL=
```

## Unlocking upgrades

1. Set a secure `PRO_LICENSE_KEY` or `PREMIUM_LICENSE_KEY` in `server/.env`.
2. Put the matching key into the frontend `.env` as `VITE_CLIENT_LICENSE_KEY`.
3. Restart both frontend and backend.

The frontend asks the backend for entitlements at `/api/entitlements`, and paid backend features like AI are blocked unless the license has access.

## Source handover precautions

When handing over source code, frontend-only feature gates are not true security because a technical person can edit frontend code. The stronger protection in this project is:

- no AI API keys in frontend code
- real `.env` files ignored by Git
- safe `.env.example` files for handover
- AI generation blocked by backend license checks
- Basic tier used by default when no valid license exists
- upgrade keys controlled from the backend

For maximum commercial protection, do not hand over production backend secrets or premium deployment credentials unless the client has paid for those features.

## Build checks

```bash
npm run lint
npm run build
```
