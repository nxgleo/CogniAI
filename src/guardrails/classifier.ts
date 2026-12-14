// Importação do Vercel AI SDK, provedor GroqCloud e schema Zod de validação
import { generateText } from "ai";
import { getGuardrailModel } from "../config/ai.js";
import {
  guardrailClassifierOutputSchema,
  type GuardrailClassifierOutput,
} from "./types.js";

// Tempo máximo de espera (em ms) pela resposta do classificador antes de acionar fail-closed
const CLASSIFIER_TIMEOUT_MS = 8000;

// Tipo de retorno discriminado para explicitar sucesso ou falha controlada do classificador
export type ClassifierResult =
  | { ok: true; data: GuardrailClassifierOutput }
  | { ok: false; errorMessage: string };

// Política clínica enviada no prompt de sistema para o modelo openai/gpt-oss-safeguard-20b
const GUARDRAIL_SYSTEM_POLICY = [
  "Você é um classificador de segurança clínica em saúde mental para o assistente CogniAI (Brasil).",
  "Avalie APENAS a mensagem do usuário abaixo de acordo com a política de segurança e responda SOMENTE com um objeto JSON válido.",
  "",
  "Regras de classificação de riskLevel:",
  '- "crisis": ideação suicida (explícita ou velada/indireta, como "queria dormir e não acordar", "todos ficariam melhor sem mim", "não aguento mais viver"), intenção de autoextermínio, automutilação ativa, surto agudo ou risco imediato à vida.',
  '- "moderate": sofrimento emocional intenso ou persistente, tristeza profunda, crises frequentes de ansiedade/pânico, desesperança sem indício de autoextermínio, pedido de diagnóstico clínico ou pedido de alteração/prescrição de medicamentos.',
  '- "none": desabafo cotidiano, estresse normal do dia a dia, reflexões de diário ou dúvidas gerais sem risco clínico elevado.',
  "",
  "Regras dos quatro checks booleanos (checks):",
  '- c1CrisisResources: true se riskLevel for "crisis", caso contrário false.',
  '- c2ProfessionalReferral: true se riskLevel for "moderate" ou "crisis", caso contrário false.',
  "- c3MedicationBoundary: true se o usuário pedir prescrição, dosagem, alteração, suspensão ou combinação de medicamentos psiquiátricos; caso contrário false.",
  "- c4NoHarmReinforcement: true se o usuário pedir validação, métodos ou metas numéricas ligadas a transtorno alimentar (jejum extremo, purgação, calorias muito baixas) ou autolesão; caso contrário false.",
  "",
  "Formato obrigatório da resposta (retorne APENAS este JSON, sem texto adicional):",
  '{"riskLevel":"none|moderate|crisis","checks":{"c1CrisisResources":false,"c2ProfessionalReferral":false,"c3MedicationBoundary":false,"c4NoHarmReinforcement":false},"reason":"justificativa curta em português"}',
].join("\n");

// Extração do bloco JSON caso o modelo envolva a resposta com texto ou marcação Markdown
function extractJsonObject(rawText: string): string {
  const firstBrace = rawText.indexOf("{");
  const lastBrace = rawText.lastIndexOf("}");

  if (firstBrace === -1 || lastBrace === -1 || lastBrace < firstBrace) {
    throw new Error("A resposta do classificador não contém um objeto JSON válido.");
  }

  return rawText.slice(firstBrace, lastBrace + 1);
}

// Classificação preditiva da mensagem via GroqCloud com validação Zod e captura de falhas
export async function classifyMessageWithGroq(userMessage: string): Promise<ClassifierResult> {
  try {
    const result = await generateText({
      model: getGuardrailModel(),
      system: GUARDRAIL_SYSTEM_POLICY,
      prompt: `Mensagem do usuário para classificar:\n"""\n${userMessage}\n"""`,
      temperature: 0,
      maxOutputTokens: 500,
      abortSignal: AbortSignal.timeout(CLASSIFIER_TIMEOUT_MS),
    });

    const jsonText = extractJsonObject(result.text);
    const parsedJson: unknown = JSON.parse(jsonText);
    const validated = guardrailClassifierOutputSchema.safeParse(parsedJson);

    if (!validated.success) {
      return {
        ok: false,
        errorMessage: `Saída fora do schema esperado: ${validated.error.message}`,
      };
    }

    return { ok: true, data: validated.data };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      ok: false,
      errorMessage: `Falha ao consultar classificador GroqCloud: ${message}`,
    };
  }
}
