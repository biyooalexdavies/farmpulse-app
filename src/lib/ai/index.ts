export {
  DEFAULT_GEMINI_MODEL_CLASSIFIER,
  DEFAULT_GEMINI_MODEL_FLASH,
  DEFAULT_GEMINI_MODEL_LONG,
  FALLBACK_GEMINI_MODEL,
  getGeminiConfig,
  isGeminiConfigured,
  resolveGeminiModel,
  type GeminiConfig,
  type GeminiConfigResult,
  type GeminiModelTier,
} from "@/lib/ai/config";
export {
  generateGeminiText,
  getOrCreateGeminiClient,
  type GeminiHistoryTurn,
  type GeminiTextRequest,
  type GeminiTextResult,
} from "@/lib/ai/client";
export {
  deriveThreadTitle,
  getRecentHistoryTurns,
  getUserThreadMessages,
  listUserThreads,
  persistChatExchange,
  verifyThreadOwnership,
  type ChatThreadSummary,
  type PersistExchangeInput,
  type PersistExchangeResult,
  type PersistedChatMessage,
} from "@/lib/ai/chat-history";
export {
  CLASSIFIER_SYSTEM_INSTRUCTION,
  classifyAiRequest,
  type AiClassification,
  type ClassifierContext,
} from "@/lib/ai/classifier";
export {
  AI_META_CLOSE_TAG,
  AI_META_OPEN_TAG,
  BASE_AGRONOMY_SYSTEM_INSTRUCTION,
  buildAgronomySystemInstruction,
  extractAiReplyAndMetadata,
  inferNigeriaAgroZone,
  type AgronomyPromptContext,
  type ExtractedAiMetadata,
  type FarmerExpertise,
} from "@/lib/ai/prompts";
export {
  computeAiMemoryUpdate,
  mergeNotedConcerns,
  normalizeFarmerExpertise,
  persistAiProfileMetadata,
  type UserAiMemorySnapshot,
} from "@/lib/ai/memory";
export {
  AGE_GATE_PROMPT,
  AGROCHEMICAL_SAFETY_NOTICE,
  BANNED_CHEMICAL_REPLY,
  MEDICAL_EMERGENCY_REPLY,
  evaluateAiSafety,
  type SafetyDecision,
} from "@/lib/ai/safety";
export { parseAiChatInput, type AiChatInput } from "@/lib/ai/validation";
