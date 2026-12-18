---
name: gemini-agronomy-ai
description: Use when building or editing Gemini API prompts, agronomy RAG retrieval, voice transcription/playback, crop photo inspection, or AI safety gates in src/lib/ai/ and src/app/api/ai/
---

Load when: Modifying Gemini API calls, prompt templates, agronomy corpus retrieval, audio/vision pipelines, or AI safety gates.
Skip when: Editing offline browser storage, marketplace checkout, or static UI layouts.

## Purpose
Wires FarmPulse's multimodal Gemini pipeline to deliver grounded, plot-aware agronomy advice while enforcing youth safety, life-safety refusals, and audio privacy.

## Step-by-Step Instructions
1. Read `docs/PRD.md` (Layer 3: AI Behavior Rules & `F1–F4`, `F11–F13`); pause for user approval per `AGENTS.md` Layer 4 #2 before modifying `F13` safety or voice-deletion logic.
2. Route routine text chat and chat-to-log extraction to Gemini Flash-tier models; reserve multimodal vision calls for crop photos and multi-symptom turns.
3. Inject active plot history, location, cached weather, and retrieved agronomy snippets into server-only system context—never expose the admin price-anomaly table to the AI.
4. Enforce the 18+ chemical gate, banned-chemical refusal, medical-emergency refusal, and structured UI confirmation cards for log/listing writes per `docs/PRD.md` Layer 3.
5. Persist a `deleteAt` timestamp on raw incoming voice-note audio records upon transcription and purge expired blobs via a scheduled cleanup job (never an in-memory timer).

## Done Checklist
- [ ] Prompt templates remain server-only and isolated from user text/OCR.
- [ ] Model routing separates routine text from vision/diagnostic turns.
- [ ] 18+ gate, PPE block, banned-chemical/medical refusals, and escalation fallback are wired.
- [ ] Raw audio `deleteAt` timestamp and scheduled cleanup job match `docs/PRD.md` Layer 4.

## Short Example
**Task:** Handle a blurry leaf photo upload (`F3`).
**Execution:** Run a clarity/crop-presence check in `src/lib/ai/`, return a structured retake prompt without deducting the user's daily photo quota, and skip diagnosis until a sharp daylight image arrives.