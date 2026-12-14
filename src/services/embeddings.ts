// Importação da função embed do Vercel AI SDK, provedor de embedding e dimensão padrão
import { embed } from "ai";
import { getEmbeddingModel } from "../config/ai.js";
import { EMBEDDING_DIMENSIONS } from "../db/schema.js";

// Conversão de texto em vetor numérico de embedding com dimensão padronizada
export async function generateEmbedding(text: string): Promise<number[]> {
  const normalizedText = text.trim();

  if (!normalizedText) {
    throw new Error("Não é possível gerar embedding para um texto vazio.");
  }

  const { embedding } = await embed({
    model: getEmbeddingModel(),
    value: normalizedText,
    dimensions: EMBEDDING_DIMENSIONS,
  });

  if (embedding.length !== EMBEDDING_DIMENSIONS) {
    throw new Error(
      `Dimensão de embedding inesperada: esperado ${EMBEDDING_DIMENSIONS}, recebido ${embedding.length}.`
    );
  }

  return embedding;
}
