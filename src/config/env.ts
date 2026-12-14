// Carregamento das variáveis de ambiente do arquivo .env
import "dotenv/config";

// Definição do tipo das configurações da aplicação
interface EnvConfig {
  port: number;
  nodeEnv: string;
  googleApiKey: string;
  groqApiKey: string;
  geminiModel: string;
  geminiEmbeddingModel: string;
  groqGuardrailModel: string;
  databaseUrl: string;
}

// Conversão e validação da porta do servidor
function parsePort(rawPort: string | undefined): number {
  const port = Number(rawPort ?? 3000);

  if (!Number.isInteger(port) || port <= 0) {
    throw new Error(`Variável PORT inválida: "${rawPort}". Informe um número inteiro positivo.`);
  }

  return port;
}

// Exportação das configurações centralizadas da aplicação
export const env: EnvConfig = {
  port: parsePort(process.env.PORT),
  nodeEnv: process.env.NODE_ENV ?? "development",
  googleApiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY ?? "",
  groqApiKey: process.env.GROQ_API_KEY ?? "",
  geminiModel: process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite",
  geminiEmbeddingModel: process.env.GEMINI_EMBEDDING_MODEL ?? "gemini-embedding-001",
  groqGuardrailModel: process.env.GROQ_GUARDRAIL_MODEL ?? "openai/gpt-oss-safeguard-20b",
  databaseUrl: process.env.DATABASE_URL ?? "",
};
