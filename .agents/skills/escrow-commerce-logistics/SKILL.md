---
name: escrow-commerce-logistics
description: Use when manually invoked to build or modify harvest listings, checkout, payment webhooks, escrow holds/payouts, SMS stock confirmation, hybrid delivery dispatch, or disputes in src/lib/commerce/ and src/app/api/commerce/
---

Load when: The user manually invokes `/escrow-commerce-logistics` and approves work on commerce, escrow, or delivery flows.
Skip when: Editing AI chat, crop tracking, or offline PWA caching.

## Purpose
Implements tamper-proof escrow state transitions, live-verified listings, stock confirmation timers, hybrid delivery fulfillment, and dispute freezes.

## Step-by-Step Instructions
1. Read `docs/PRD.md` (Layer 3: `F16–F20`, `F23` & Layer 4: Security/Privacy) for exact state transitions, timing windows, inclusive KYC, and privacy rules.
2. Enforce live in-app camera photo validation, Grade tagging, reference-price anomaly holds (`F16`), and server-side contact/bank masking on public listing text.
3. Enforce server-side escrow state-machine transitions per `docs/PRD.md` (`F18–F20`); reject out-of-order updates and gate farm GPS/phone disclosure behind `Confirmed for Pickup`.
4. Verify payment gateway webhooks via cryptographic signature and idempotency key; trigger the farmer stock-confirmation timer and two-way SMS `YES` listener on funding, auto-refunding on timeout.
5. Route confirmed orders to the correct fulfillment mode (API corridor, rural operations queue, or Buyer Self-Pickup) and freeze payout immediately if a dispute opens within the crop's active window.

## Done Checklist
- [ ] Live-camera photo check, price-anomaly hold, and public contact masking enforced (`F16`).
- [ ] Payment webhooks are signature-verified and idempotent; timeout triggers 100% refund.
- [ ] Payout release requires valid buyer POD code and inclusive smallholder KYC (`F23`).
- [ ] Active disputes block automated payout until operations resolves them; GPS stays gated until confirmed.

## Short Example
**Task:** Process a payment gateway webhook (`F18`).
**Execution:** Verify the gateway signature in `src/app/api/commerce/webhooks/`, check the order's idempotency token, advance order state, and dispatch the push + SMS confirmation request to the farmer.