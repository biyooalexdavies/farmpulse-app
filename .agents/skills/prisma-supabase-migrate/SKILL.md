---
name: prisma-supabase-migrate
description: Use when manually invoked to edit Prisma schemas, run Supabase migrations, or write atomic database transactions for prisma/ and src/lib/
---

Load when: The user manually invokes `/prisma-supabase-migrate` and approves a schema or database change.
Skip when: Writing read-only queries, UI components, or AI/offline logic without schema changes.

## Purpose
Guides safe, non-destructive Prisma schema updates and atomic Supabase transactions so FarmPulse data stays consistent without wiping records.

## Step-by-Step Instructions
1. Inspect `prisma/schema.prisma` and the target active feature (`Must have` or approved `Should have` only, per `AGENTS.md` Layer 4 #4) in `docs/PRD.md` Layer 3.
2. Design additive, backward-compatible schema changes; avoid dropping or renaming columns with live data unless explicitly approved.
3. Wrap multi-step state changes (such as inventory deduction plus escrow order creation) in a single atomic Prisma transaction.
4. Add database-level uniqueness constraints for idempotent tokens (webhooks, checkout requests, offline sync IDs).
5. Regenerate the Prisma client and run the approved migration workflow defined in `AGENTS.md` (Layer 2 & Layer 4).

## Done Checklist
- [ ] Schema changes map only to active v1.2 features and are user-approved.
- [ ] Zero destructive drop or reset statements included.
- [ ] Atomic transactions protect all stock and payment state updates.
- [ ] Prisma client regenerated cleanly with zero TypeScript errors.

## Short Example
**Task:** Add an idempotency key to prevent duplicate escrow orders (`F18`).
**Execution:** Add a unique `idempotencyKey` field to the order model in `prisma/schema.prisma`, present the migration plan for approval, apply the migration, and wrap stock deduction + order creation in one atomic transaction.