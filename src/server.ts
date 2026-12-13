// Importação de dependências e configurações
import express, { type Request, type Response } from "express";
import { env } from "./config/env.js";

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

// Inicialização do servidor HTTP na porta configurada
app.listen(env.port, () => {
  console.log(`Servidor CogniAI rodando em http://localhost:${env.port} (${env.nodeEnv})`);
});
