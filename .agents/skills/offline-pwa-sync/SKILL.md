---
name: offline-pwa-sync
description: Use when building or editing offline storage, PWA Service Workers, client-side audio/photo compression, Low-Data Mode, or background sync in public/, src/lib/offline/, and src/components/
---

Load when: Editing PWA manifests, Service Workers, IndexedDB queues, media capture/compression, or Low-Data Mode UI.
Skip when: Editing server-only API routes, Prisma schemas, or payment/escrow state machines.

## Purpose
Ensures FarmPulse works reliably on low-memory Android phones in zero-signal or 2G/3G field zones without losing farmer logs or burning mobile data.

## Step-by-Step Instructions
1. Check exact media size, cache, and retry budgets in `docs/PRD.md` (Layer 4: Cost Limits & Responsiveness).
2. Store offline crop plots, text logs, compressed voice notes, and live-camera draft photos in IndexedDB with a client-generated UUID and timestamp.
3. Compress images and voice clips client-side before queuing; if capture or compression fails on low-RAM devices, show a plain-English retry prompt and keep text logging unblocked.
4. Trigger sync strictly on `online` events, app foreground resume, or manual "Sync Now" taps after a lightweight server reachability ping—never on a tight background loop.
5. Resolve multi-device sync conflicts by preserving all distinct dated activity logs and applying last-write-wins only to scalar plot fields.
6. Gate auto-play audio and marketplace image fetching behind the user's Low-Data Mode preference.

## Done Checklist
- [ ] Offline writes survive full PWA close and reopen.
- [ ] Compression, rolling audio cache caps, and backoff match `docs/PRD.md` Layer 4.
- [ ] Sync verifies server reachability before flushing and uses idempotent IDs.
- [ ] Media capture failure never blocks text logging; Low-Data Mode defers media.

## Short Example
**Task:** Queue an offline voice crop log (`F8`).
**Execution:** Record audio in `src/components/`, compress below the PRD clip limit, save blob + UUID in `src/lib/offline/`, increment the pending badge, and flush after a reachability ping succeeds on reconnect.