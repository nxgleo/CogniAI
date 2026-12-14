// Importação dos operadores SQL do Drizzle, conexão com o banco, schema e serviço de embeddings
import { and, asc, cosineDistance, desc, eq, gt, sql } from "drizzle-orm";
import { db } from "./index.js";
import { memories, type Memory, type MemoryStructuredData } from "./schema.js";
import { generateEmbedding } from "../services/embeddings.js";

// Dados de entrada para salvar uma nova memória vetorial
export interface SaveMemoryInput {
  userId: string;
  sessionId?: string | null;
  summaryText: string;
  structuredData?: MemoryStructuredData | null;
}

// Parâmetros de consulta para busca semântica de memórias
export interface SearchMemoriesParams {
  userId: string;
  queryText: string;
  limit?: number;
  minSimilarity?: number;
}

// Formato de retorno de uma memória encontrada por similaridade
export interface SimilarMemoryResult {
  id: string;
  sessionId: string | null;
  summaryText: string;
  structuredData: MemoryStructuredData | null;
  createdAt: Date;
  similarity: number;
}

// Geração do embedding e gravação de uma memória vinculada ao usuário
export async function saveMemory(input: SaveMemoryInput): Promise<Memory> {
  const embedding = await generateEmbedding(input.summaryText);

  const [saved] = await db
    .insert(memories)
    .values({
      userId: input.userId,
      sessionId: input.sessionId ?? null,
      summaryText: input.summaryText,
      structuredData: input.structuredData ?? null,
      embedding,
    })
    .returning();

  if (!saved) {
    throw new Error("Falha ao salvar memória no banco de dados.");
  }

  return saved;
}

// Busca das memórias mais similares à mensagem atual, filtradas por usuário e ordenadas por distância de cosseno
export async function searchSimilarMemories(
  params: SearchMemoriesParams
): Promise<SimilarMemoryResult[]> {
  const { userId, queryText, limit = 5, minSimilarity = 0.5 } = params;
  const queryEmbedding = await generateEmbedding(queryText);

  const distance = cosineDistance(memories.embedding, queryEmbedding);
  const similarity = sql<number>`1 - (${distance})`;

  return db
    .select({
      id: memories.id,
      sessionId: memories.sessionId,
      summaryText: memories.summaryText,
      structuredData: memories.structuredData,
      createdAt: memories.createdAt,
      similarity,
    })
    .from(memories)
    .where(and(eq(memories.userId, userId), gt(similarity, minSimilarity)))
    .orderBy(asc(distance))
    .limit(limit);
}

// Recuperação da memória mais recente de um usuário (usada para contexto inicial da sessão)
export async function getLatestMemory(userId: string): Promise<Memory | null> {
  const rows = await db
    .select()
    .from(memories)
    .where(eq(memories.userId, userId))
    .orderBy(desc(memories.createdAt))
    .limit(1);

  return rows[0] ?? null;
}
