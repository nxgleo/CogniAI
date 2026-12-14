// Importação dos conectores de IA e configurações
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { env } from "./env.js";

// Validação de existência de chave de API obrigatória
function requireApiKey(keyValue: string, envVarName: string): string {
  if (!keyValue.trim()) {
    throw new Error(
      `Chave de API ausente: configure a variável ${envVarName} no arquivo .env.`
    );
  }

  return keyValue;
}

// Criação da instância do modelo principal (Google Gemini)
export function getChatModel() {
  const google = createGoogleGenerativeAI({
    apiKey: requireApiKey(env.googleApiKey, "GOOGLE_GENERATIVE_AI_API_KEY"),
  });

  return google(env.geminiModel);
}

// Criação da instância do modelo de embeddings (Google Gemini)
export function getEmbeddingModel() {
  const google = createGoogleGenerativeAI({
    apiKey: requireApiKey(env.googleApiKey, "GOOGLE_GENERATIVE_AI_API_KEY"),
  });

  return google.embeddingModel(env.geminiEmbeddingModel);
}

// Criação da instância do modelo de segurança (GroqCloud)
export function getGuardrailModel() {
  const groq = createOpenAICompatible({
    name: "groq",
    baseURL: "https://api.groq.com/openai/v1",
    apiKey: requireApiKey(env.groqApiKey, "GROQ_API_KEY"),
  });

  return groq.chatModel(env.groqGuardrailModel);
}
