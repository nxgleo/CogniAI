// Importação de dependências, configurações e middleware de segurança
import express, { type Request, type Response } from "express";
import { env } from "./config/env.js";
import type { SafetyAssessment } from "./guardrails/types.js";
import { safetyGuardrailMiddleware } from "./middleware/safetyGuardrail.js";

// Inicialização da aplicação Express
const app = express();

// Middleware de leitura de corpo JSON nas requisições
app.use(express.json());

// Rota de verificação de status do servidor (Health Check)
app.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({
    status: "ok",
    service: "cogniai-api",
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
  });
});

// Rota principal de chat protegida pelo middleware de segurança antes do processamento
app.post("/api/chat", safetyGuardrailMiddleware, (_req: Request, res: Response) => {
  const assessment = res.locals.safetyAssessment as SafetyAssessment;

  res.status(200).json({
    intercepted: false,
    riskLevel: assessment.riskLevel,
    source: assessment.source,
    checks: assessment.checks,
    promptDirectives: assessment.promptDirectives,
    latencyMs: assessment.latencyMs,
    reply:
      "Mensagem liberada pela camada de segurança. A integração com o Gemini em streaming será conectada na Fase 4.",
  });
});

// Inicialização do servidor HTTP na porta configurada
app.listen(env.port, () => {
  console.log(`Servidor CogniAI rodando em http://localhost:${env.port} (${env.nodeEnv})`);
});
