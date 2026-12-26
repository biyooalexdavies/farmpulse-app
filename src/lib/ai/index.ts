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
  type GeminiInlineImage,
  type GeminiTextRequest,
  type GeminiTextResult,
} from "@/lib/ai/client";
export {
  AGRONOMY_CORPUS_SIZE,
  retrieveAgronomyGrounding,
  type AgronomyTopic,
  type RetrieveGroundingInput,
  type RetrieveGroundingResult,
} from "@/lib/ai/agronomy-corpus";
export {
  buildExtensionEscalationCard,
  type LookupExtensionOfficeInput,
} from "@/lib/ai/extension-directory";
export {
  MAX_CLARIFYING_TURNS_BEFORE_ESCALATION,
  detectPhotoClarityRefusal,
  detectSevereOutbreak,
  resolveEscalationCard,
  type ResolveEscalationInput,
} from "@/lib/ai/escalation";
export {
  deriveThreadTitle,
  countRecentClarifyingTurns,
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
export {
  ALLOWED_IMAGE_MIMES,
  DEFAULT_IMAGE_ANALYSIS_PROMPT,
  MAX_IMAGE_BYTES,
  MAX_IMAGE_WIDTH_PX,
  escalationCardSchema,
  groundingSourceSchema,
  parseAiChatInput,
  type AiChatImageInput,
  type AiChatInput,
  type EscalationCard,
  type GroundingSource,
} from "@/lib/ai/validation";
export {
  ALLOWED_AUDIO_MIMES,
  MAX_AUDIO_BYTES,
  MAX_AUDIO_DURATION_SECONDS,
  MIN_AUDIO_BYTES,
  parseTranscribeInput,
  transcribeAudioWithGemini,
  type TranscribeAudioInput,
  type TranscribeAudioResult,
} from "@/lib/ai/transcribe";
export {
  VOICE_RETENTION_MS,
  persistVoiceRecording,
  purgeExpiredVoiceRecordings,
  type PersistVoiceInput,
  type PersistVoiceResult,
} from "@/lib/ai/voice-storage";
export {
  MAX_TTS_TEXT_LENGTH,
  parseTtsInput,
  synthesizeReplySpeech,
  wrapPcm16AsWav,
  type TtsRequestInput,
  type TtsSynthesisResult,
} from "@/lib/ai/tts";
