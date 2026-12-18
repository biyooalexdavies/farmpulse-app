# AGENTS.md — FarmPulse (Google Antigravity)

## LAYER 1: Project Summary & Context Map

### Project Summary
FarmPulse is a mobile-first Progressive Web App (PWA) for smallholder farmers and produce buyers, built with Next.js, TypeScript, Prisma, Supabase, and the Gemini API. This file governs coding-agent behavior; `docs/PRD.md` owns all product requirements.

### Context Map
| File Path | When to Read |
|---|---|
| `docs/PRD.md` | Before planning or coding any feature (`Layer 3: F1–F25`), screen, AI rule, quality budget (`Layer 4`), or edge case (`Layer 5`). |
| `prisma/schema.prisma` | Before any data-access query or Supabase migration. |
| `package.json` | Before running scripts or checking installed package versions. |

## LAYER 2: Tech Stack, Commands & Folder Structure

### Tech Stack, Versions & Installations
- **Runtime & Framework:** Node.js `22.x` `[Assumption]`, Next.js `16.x` (App Router) `[Assumption]`, TypeScript `5.x` `[Assumption]`
- **Data & AI:** Prisma `7.x` `[Assumption]` with Supabase (PostgreSQL), `@google/genai` `3.x` `[Assumption]`
- **Testing & Linting:** Playwright `1.x` `[Assumption]`, ESLint `9.x` + Prettier `3.x` `[Assumption]`
- **Package Manager:** Use `pnpm` (or equivalent `npm` commands) — install with `pnpm install`.

### Commands
- **Dev server:** `pnpm dev`
- **Typecheck:** `pnpm typecheck` (`tsc --noEmit`)
- **Lint & format check:** `pnpm lint` (`eslint .`) and `pnpm format:check` (`prettier --check .`)
- **Tests (Playwright):** `pnpm test` (`playwright test`)
- **Production build:** `pnpm build` (`next build`)
- **Prisma:** `pnpm prisma generate` | `pnpm prisma migrate dev` (requires approval)

### Folder Structure
```text
/
├── docs/PRD.md          # Product requirements (source of truth)
├── prisma/              # Prisma schema and Supabase migrations
├── public/              # PWA manifest, Service Worker, static icons
├── src/
│   ├── app/             # Next.js App Router pages and API route handlers
│   ├── components/      # Reusable mobile-first UI components
│   ├── lib/ai/          # Server-only Gemini API and RAG grounding logic
│   ├── lib/offline/     # IndexedDB/Service Worker offline sync queue
│   └── lib/commerce/    # Escrow, payment webhook, and logistics clients
└── tests/               # Playwright E2E and integration test specs
```

## LAYER 3: Coding Conventions & Security

### Coding Conventions (Clean Code)
- **TypeScript Strictness:** `strict: true` required; zero `any` types and zero `@ts-ignore` comments.
- **File & Component Limits:** Keep React components under 200 lines and functions under 50 lines; extract shared logic into `src/lib/`.
- **Naming:** `PascalCase` for React components, `camelCase` for functions/variables, `kebab-case` for route folders and utility files.
- **Server vs. Client:** Default to React Server Components; add `"use client"` only for interactive UI, audio/camera capture, or offline storage hooks.
- **Product Quality Budgets:** Enforce all viewport, touch-target, image-compression, and offline-cache limits defined in `docs/PRD.md` (Layer 4: Quality Rules).
- **Error Handling:** Return typed error objects from API routes; never expose raw stack traces or unhandled promise rejections to the UI.
- **Git Convention:** Use feature branches (`feat/<id>-<slug>`, `fix/<slug>`) and Conventional Commits (`feat:`, `fix:`, `chore:`, `test:`).

### Security & Secrets
- **Server-Only Secrets:** Access `GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, payment/escrow keys, and SMS keys strictly in server code; never prefix them with `NEXT_PUBLIC_`.
- **Input Validation:** Validate 100% of API route inputs and webhooks with a strict runtime schema before touching Prisma or external APIs.
- **Product Security & AI Rules:** Enforce server-side session/role/KYC checks and AI safety/confirmation guardrails exactly as defined in `docs/PRD.md` (Layer 3: AI Behavior Rules & Layer 4: Security).

## LAYER 4: Boundaries (Hard Guardrails)
1. **Always Run Tests Before Saying "Done":** Run `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, and `pnpm build`. All 5 commands MUST exit with code `0` before reporting any task complete.
2. **Ask Permission First:** Stop and ask the user for explicit approval before:
   - Deleting any file or directory.
   - Running database migrations, resets, or destructive Supabase/Prisma commands (`migrate dev`, `migrate reset`, `db push --force-reset`).
   - Modifying payment, escrow, payout, authentication, AI safety guardrail (`F13`), or 24-hour voice-deletion logic.
   - Installing or upgrading production dependencies in `package.json`.
3. **Never Push Secret Keys:** Never commit, log, hardcode, or place `.env*` files, API keys, tokens, or real user credentials in source code, client bundles, or Playwright fixtures.
4. **Never Build Outside the PRD:** Implement `Must have` features from `docs/PRD.md` (Layer 3) first; implement `Should have` features only when explicitly requested by the user; never build `Later` items or unrequested refactors without written approval.

## LAYER 5: Agent Workflow, Definition of Done & Self-Update

### Coding Agent Workflow
1. **Read Context:** Read `AGENTS.md`, the exact target feature/screen section in `docs/PRD.md`, and all files to be modified.
2. **Plan:** Output a brief plan listing the PRD Feature ID (`F1–F25`), exact files to touch, and Playwright test cases. Wait for approval if any Layer 4 permission boundary applies.
3. **Build Small:** Implement one isolated feature slice or bug fix per turn, then stop and report.

### Definition of Done (Verification Loop)
Repeat until every check passes with `0` errors:
`Implement -> Run pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm build -> Fix failures -> Re-run all 5 checks -> Verify exact "Done when" criteria in docs/PRD.md -> Report`

### Reporting & Self-Update
- **Mandatory Report:** End every completed turn with: (1) What changed, (2) Files modified, (3) Exact commands run + pass/fail exit codes, (4) PRD Feature ID & `"Done when"` status, (5) Next single small step.
- **Self-Update Rule:** When discovering a new CLI command, recurring bug pattern, or approved stack change, propose a 1–3 line diff to `AGENTS.md` (keeping total lines strictly `< 150`) and ask before applying.

### Skill Triggers
| Skill | Activation | Trigger Scope |
|---|---|---|
| `prisma-supabase-migrate` | **Manual** (`/prisma-supabase-migrate`) | Schema edits, migrations, atomic DB transactions (`prisma/`, `src/lib/`). |
| `offline-pwa-sync` | Automatic | Service Worker, IndexedDB sync, media compression, Low-Data Mode (`public/`, `src/lib/offline/`, `src/components/`). |
| `gemini-agronomy-ai` | Automatic | Gemini prompts, RAG, voice/photo pipelines, 18+ gate (`src/lib/ai/`, `src/app/api/ai/`). |
| `escrow-commerce-logistics` | **Manual** (`/escrow-commerce-logistics`) | Listings, checkout, webhooks, escrow, dispatch, disputes (`src/lib/commerce/`, `src/app/api/commerce/`). |
| `prd-playwright-verify` | Automatic | Playwright E2E, 3G/offline/mobile tests, PRD `"Done when"` checks (`tests/`). |

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
