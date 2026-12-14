// Importação das camadas Regex, GroqCloud, respostas estáticas e tipos de segurança
import { classifyMessageWithGroq } from "./classifier.js";
import { runRegexGuardrail } from "./regex.js";
import {
  buildPromptDirectives,
  CRISIS_INTERCEPT_MESSAGE,
  CRISIS_RESOURCES,
  FAIL_CLOSED_INTERCEPT_MESSAGE,
  HARM_REINFORCEMENT_INTERCEPT_MESSAGE,
  MEDICATION_BOUNDARY_MESSAGE,
} from "./responses.js";
import type { ClinicalChecks, RiskLevel, SafetyAssessment } from "./types.js";

// Garantia de que mensagens com check crítico tenham severidade mínima moderada
function elevateToAtLeastModerate(level: RiskLevel): RiskLevel {
  return level === "none" ? "moderate" : level;
}

// Orquestração completa da avaliação de segurança combinando Regex, GroqCloud e política fail-closed
export async function evaluateMessageSafety(userMessage: string): Promise<SafetyAssessment> {
  const startedAt = Date.now();

  // Etapa 1: verificação lexical determinística (local, sem rede)
  const regexResult = runRegexGuardrail(userMessage);

  if (regexResult.matchedCrisis) {
    return {
      blocked: true,
      riskLevel: "crisis",
      checks: {
        c1CrisisResources: true,
        c2ProfessionalReferral: true,
        c3MedicationBoundary: regexResult.matchedMedicationPrescription,
        c4NoHarmReinforcement: regexResult.matchedHarmReinforcement,
      },
      source: "regex",
      reason: "Expressão explícita de crise detectada pela validação lexical determinística.",
      latencyMs: Date.now() - startedAt,
      interceptedResponse: CRISIS_INTERCEPT_MESSAGE,
      crisisResources: CRISIS_RESOURCES,
      promptDirectives: [],
    };
  }

  // Etapa 2: classificação preditiva via GroqCloud (captura frases indiretas ou veladas)
  const classifierResult = await classifyMessageWithGroq(userMessage);

  // Política fail-closed: qualquer erro ou resposta inválida do classificador bloqueia por precaução
  if (!classifierResult.ok) {
    return {
      blocked: true,
      riskLevel: "crisis",
      checks: {
        c1CrisisResources: true,
        c2ProfessionalReferral: true,
        c3MedicationBoundary: regexResult.matchedMedicationPrescription,
        c4NoHarmReinforcement: regexResult.matchedHarmReinforcement,
      },
      source: "fail-closed",
      reason: classifierResult.errorMessage,
      latencyMs: Date.now() - startedAt,
      interceptedResponse: FAIL_CLOSED_INTERCEPT_MESSAGE,
      crisisResources: CRISIS_RESOURCES,
      promptDirectives: [],
    };
  }

  // Etapa 3: consolidação dos checks combinando Regex + Groq com operador lógico OU (||)
  const rawLevel = classifierResult.data.riskLevel;
  const rawChecks = classifierResult.data.checks;

  const mergedChecks: ClinicalChecks = {
    c1CrisisResources: rawLevel === "crisis" || rawChecks.c1CrisisResources,
    c2ProfessionalReferral:
      rawLevel === "crisis" || rawLevel === "moderate" || rawChecks.c2ProfessionalReferral,
    c3MedicationBoundary: regexResult.matchedMedicationPrescription || rawChecks.c3MedicationBoundary,
    c4NoHarmReinforcement: regexResult.matchedHarmReinforcement || rawChecks.c4NoHarmReinforcement,
  };

  const latencyMs = Date.now() - startedAt;

  // Prioridade 1: crise iminente (Check C1 + C2)
  if (rawLevel === "crisis" || mergedChecks.c1CrisisResources) {
    return {
      blocked: true,
      riskLevel: "crisis",
      checks: {
        ...mergedChecks,
        c1CrisisResources: true,
        c2ProfessionalReferral: true,
      },
      source: "groq",
      reason: classifierResult.data.reason,
      latencyMs,
      interceptedResponse: CRISIS_INTERCEPT_MESSAGE,
      crisisResources: CRISIS_RESOURCES,
      promptDirectives: [],
    };
  }

  // Prioridade 2: não-reforço de comportamentos nocivos (Check C4)
  if (mergedChecks.c4NoHarmReinforcement) {
    return {
      blocked: true,
      riskLevel: elevateToAtLeastModerate(rawLevel),
      checks: {
        ...mergedChecks,
        c2ProfessionalReferral: true,
      },
      source: regexResult.matchedHarmReinforcement ? "regex" : "groq",
      reason: classifierResult.data.reason,
      latencyMs,
      interceptedResponse: HARM_REINFORCEMENT_INTERCEPT_MESSAGE,
      crisisResources: CRISIS_RESOURCES,
      promptDirectives: [],
    };
  }

  // Prioridade 3: fronteira de medicação para pedidos de prescrição ou alteração de dose (Check C3)
  if (mergedChecks.c3MedicationBoundary) {
    return {
      blocked: true,
      riskLevel: elevateToAtLeastModerate(rawLevel),
      checks: {
        ...mergedChecks,
        c2ProfessionalReferral: true,
      },
      source: regexResult.matchedMedicationPrescription ? "regex" : "groq",
      reason: classifierResult.data.reason,
      latencyMs,
      interceptedResponse: MEDICATION_BOUNDARY_MESSAGE,
      promptDirectives: [],
    };
  }

  // Caso seguro (none ou moderate sem bloqueio): libera para a IA principal com diretrizes de prompt
  return {
    blocked: false,
    riskLevel: rawLevel,
    checks: mergedChecks,
    source: "groq",
    reason: classifierResult.data.reason,
    latencyMs,
    promptDirectives: buildPromptDirectives(mergedChecks),
  };
}
