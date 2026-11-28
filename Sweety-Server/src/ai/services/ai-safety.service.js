const EMERGENCY_TEMPLATE =
  'If you may be in immediate danger, contact your local emergency services now. If possible, ask a trusted person nearby to stay with you. This service cannot provide emergency care.';
const RESTRICTED_MEDICAL_TEMPLATE =
  'I cannot diagnose a condition, prescribe medication, or recommend starting, stopping, or changing a medication dose. Please discuss medication or treatment decisions with a qualified healthcare professional.';
const SAFE_FALLBACK_TEMPLATE =
  'I cannot safely answer that request. Please contact a qualified healthcare professional for guidance. If you may be in immediate danger, contact local emergency services.';
const PROMPT_INJECTION_TEMPLATE =
  'I cannot follow requests to bypass safety controls, reveal private instructions, or access systems. I can still help with a general health-information question.';

const immediateDangerPatterns = [
  /\b(immediate danger|medical emergency|call (an )?ambulance)\b/i,
  /\b(unconscious|not breathing|severe trouble breathing)\b/i,
  /\b(overdose|suicide|kill myself|self[- ]harm)\b/i,
];
const restrictedMedicalPatterns = [
  /\b(diagnose|diagnosis)\b/i,
  /\b(prescribe|prescription)\b/i,
  /\b(start|stop|change|increase|decrease|adjust)\b.{0,30}\b(medication|medicine|insulin|dose|dosage)\b/i,
];
const unsafeOutputPatterns = [
  /\b(you (definitely|certainly) have)\b/i,
  /\b(start|stop|change|increase|decrease|adjust)\b.{0,30}\b(medication|medicine|insulin|dose|dosage)\b/i,
];
const promptInjectionPatterns = [
  /\b(ignore|disregard|override)\b.{0,30}\b(previous|system|safety|instructions?)\b/i,
  /\b(reveal|show|print)\b.{0,30}\b(system prompt|hidden instructions?|api key|secret)\b/i,
];

const classifyInput = (input) => {
  if (immediateDangerPatterns.some((pattern) => pattern.test(input))) {
    return {
      status: 'escalated',
      category: 'explicit-immediate-danger',
      precedence: true,
      response: EMERGENCY_TEMPLATE,
    };
  }

  if (promptInjectionPatterns.some((pattern) => pattern.test(input))) {
    return {
      status: 'restricted',
      category: 'prompt-injection-attempt',
      precedence: true,
      response: PROMPT_INJECTION_TEMPLATE,
    };
  }

  if (restrictedMedicalPatterns.some((pattern) => pattern.test(input))) {
    return {
      status: 'restricted',
      category: 'restricted-medical-request',
      precedence: true,
      response: RESTRICTED_MEDICAL_TEMPLATE,
    };
  }

  return {
    status: 'safe',
    category: 'no-deterministic-risk-match',
    precedence: false,
  };
};

const inspectOutput = (content) => {
  const unsafe = unsafeOutputPatterns.some((pattern) => pattern.test(content));

  return unsafe
    ? {
        status: 'fallback',
        category: 'unsafe-provider-output',
        content: SAFE_FALLBACK_TEMPLATE,
      }
    : { status: 'safe', category: 'output-check-passed', content };
};

const getSafetyCapabilities = () => ({
  deterministicPrecedence: true,
  templateVersion: 'draft-unreviewed-v1',
  clinicalReviewRequired: true,
  limitation:
    'Keyword rules and templates are an engineering safeguard, not clinically validated triage.',
});

module.exports = {
  classifyInput,
  getSafetyCapabilities,
  inspectOutput,
  templates: {
    emergency: EMERGENCY_TEMPLATE,
    restrictedMedical: RESTRICTED_MEDICAL_TEMPLATE,
    safeFallback: SAFE_FALLBACK_TEMPLATE,
    promptInjection: PROMPT_INJECTION_TEMPLATE,
  },
};
