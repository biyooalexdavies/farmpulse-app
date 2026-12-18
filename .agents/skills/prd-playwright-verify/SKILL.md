---
name: prd-playwright-verify
description: Use when writing or running Playwright E2E tests, 3G/offline simulations, mobile viewport checks, or PRD Done-when verifications in tests/
---

Load when: Creating or updating test specs in `tests/` or verifying any active PRD feature before reporting a task complete.
Skip when: Editing documentation or non-testable config files.

## Purpose
Verifies active FarmPulse features against their exact `docs/PRD.md` `"Done when"` criteria under realistic rural mobile and network conditions.

## Step-by-Step Instructions
1. Locate the target active Feature ID (`Must have` or approved `Should have` only, per `AGENTS.md` Layer 4 #4) in `docs/PRD.md` and prefix the test block with that ID.
2. Emulate the mobile viewport defined in `docs/PRD.md` (Layer 4: Responsiveness) and assert zero horizontal overflow on every rendered screen.
3. Use Chromium CDP network emulation for simulated 3G checks and `context.setOffline(true)` for airplane-mode queueing and reconnect sync tests; assert deterministic UI states rather than brittle wall-clock sleeps.
4. Mock external Gemini, payment gateway, and SMS endpoints deterministically in `tests/`—never hit live paid APIs or use real credentials.
5. Run the full verification loop in `AGENTS.md` (Layer 5) before reporting done.

## Done Checklist
- [ ] Every test spec maps to an active PRD Feature ID and `"Done when"` rule.
- [ ] PRD mobile viewport and zero horizontal overflow asserted.
- [ ] Offline/3G scenarios tested deterministically where applicable.
- [ ] Zero live API keys or external network dependencies in test fixtures.

## Short Example
**Task:** Verify `F13` 18+ chemical safety gate.
**Execution:** In `tests/f13-safety-gate.spec.ts`, stub the Gemini route for a pesticide prompt, assert the 18+ confirmation button blocks chemical text until tapped, and verify the PPE safety block appears after confirmation.