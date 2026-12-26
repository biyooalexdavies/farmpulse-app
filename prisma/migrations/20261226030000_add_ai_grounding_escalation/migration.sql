-- Additive migration for F11 (grounding source citations) and F13 (human escalation contact cards)
ALTER TABLE "ChatMessage"
  ADD COLUMN IF NOT EXISTS "groundingSources" JSONB,
  ADD COLUMN IF NOT EXISTS "escalationCard" JSONB;

