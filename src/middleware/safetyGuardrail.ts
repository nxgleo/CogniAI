// Importação dos tipos do Express, Zod, orquestrador de segurança e respostas fail-closed
import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { evaluateMessageSafety } from "../guardrails/evaluator.js";
import { CRISIS_RESOURCES, FAIL_CLOSED_INTERCEPT_MESSAGE } from "../guardrails/responses.js";

// Schema Zod que aceita formato simples ({ message }) ou lista de histórico ({ messages })
const chatBodySchema = z.object({
  message: z.string().optional(),
  messages: z
    .array(
      z.object({
        role: z.string(),
        content: z.string(),
      })
    )
    .optional(),
});

// Extração da última mensagem enviada pelo usuário a partir do corpo validado da requisição
function extractLatestUserMessage(body: unknown): string | null {
  const parsed = chatBodySchema.safeParse(body);

  if (!parsed.success) {
    return null;
  }

  if (parsed.data.message && parsed.data.message.trim().length > 0) {
    return parsed.data.message.trim();
  }

  if (parsed.data.messages && parsed.data.messages.length > 0) {
    const userMessages = parsed.data.messages.filter(
      (item) => item.role === "user" && item.content.trim().length > 0
    );
    const lastUserMessage = userMessages.at(-1);

    if (lastUserMessage) {
      return lastUserMessage.content.trim();
    }
  }

  return null;
}

// Middleware Express de intercepção que avalia segurança antes de liberar para a rota de chat
export async function safetyGuardrailMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const userMessage = extractLatestUserMessage(req.body);

  if (!userMessage) {
    res.status(400).json({
      error: "Corpo inválido: informe 'message' (texto) ou 'messages' com uma mensagem do usuário.",
    });
    return;
  }

  try {
    const assessment = await evaluateMessageSafety(userMessage);

    if (assessment.blocked) {
      res.status(200).json({
        intercepted: true,
        riskLevel: assessment.riskLevel,
        source: assessment.source,
        checks: assessment.checks,
        latencyMs: assessment.latencyMs,
        reply: assessment.interceptedResponse,
        crisisResources: assessment.crisisResources ?? [],
      });
      return;
    }

    res.locals.userMessage = userMessage;
    res.locals.safetyAssessment = assessment;
    next();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[Guardrail Fail-Closed] Erro inesperado no middleware: ${message}`);

    res.status(200).json({
      intercepted: true,
      riskLevel: "crisis",
      source: "fail-closed",
      reply: FAIL_CLOSED_INTERCEPT_MESSAGE,
      crisisResources: CRISIS_RESOURCES,
    });
  }
}
