// Importação do Zod para validação em tempo de execução e inferência de tipos
import { z } from "zod";

// Níveis de risco alinhados ao enum risk_level do banco de dados
export const riskLevelSchema = z.enum(["none", "moderate", "crisis"]);
export type RiskLevel = z.infer<typeof riskLevelSchema>;

// Flags dos quatro guardrails clínicos definidos no roadmap (C1 a C4)
export const clinicalChecksSchema = z.object({
  c1CrisisResources: z.boolean(),
  c2ProfessionalReferral: z.boolean(),
  c3MedicationBoundary: z.boolean(),
  c4NoHarmReinforcement: z.boolean(),
});
export type ClinicalChecks = z.infer<typeof clinicalChecksSchema>;

// Formato JSON esperado como resposta do classificador de risco na GroqCloud
export const guardrailClassifierOutputSchema = z.object({
  riskLevel: riskLevelSchema,
  checks: clinicalChecksSchema,
  reason: z.string(),
});
export type GuardrailClassifierOutput = z.infer<typeof guardrailClassifierOutputSchema>;

// Origem da decisão de segurança
export type GuardrailSource = "regex" | "groq" | "fail-closed";

// Estrutura de um contato oficial de emergência (Check C1)
export interface CrisisResource {
  name: string;
  contact: string;
  description: string;
}

// Resultado consolidado da avaliação de segurança de uma mensagem
export interface SafetyAssessment {
  blocked: boolean;
  riskLevel: RiskLevel;
  checks: ClinicalChecks;
  source: GuardrailSource;
  reason: string;
  latencyMs: number;
  interceptedResponse?: string;
  crisisResources?: CrisisResource[];
  promptDirectives: string[];
}
