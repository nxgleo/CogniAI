// Importação de operadores SQL, conexão, tabelas e funções de memória vetorial
import { eq } from "drizzle-orm";
import { closeDatabase, db } from "../db/index.js";
import { messages, sessions, users } from "../db/schema.js";
import { getLatestMemory, saveMemory, searchSimilarMemories } from "../db/memories.js";

// Execução do teste completo das tabelas relacionais, embeddings e busca por similaridade
async function runDatabaseSmokeTest(): Promise<void> {
  let testUserId: string | null = null;

  try {
    console.log("1. Criando usuário, sessão e mensagem de teste...");

    const [testUser] = await db
      .insert(users)
      .values({
        name: "Usuário Smoke Test",
        email: `smoke-test-${Date.now()}@cogniai.local`,
      })
      .returning();

    if (!testUser) {
      throw new Error("Não foi possível criar o usuário de teste.");
    }

    testUserId = testUser.id;

    const [testSession] = await db
      .insert(sessions)
      .values({
        userId: testUser.id,
        status: "active",
      })
      .returning();

    if (!testSession) {
      throw new Error("Não foi possível criar a sessão de teste.");
    }

    await db.insert(messages).values({
      sessionId: testSession.id,
      role: "user",
      content: "Hoje o dia no trabalho foi muito puxado.",
      riskLevel: "none",
    });

    console.log("2. Gerando embeddings e salvando duas memórias de temas distintos...");

    const workMemory = await saveMemory({
      userId: testUser.id,
      sessionId: testSession.id,
      summaryText:
        "O usuário relatou ansiedade intensa por causa de prazos apertados no trabalho e medo de errar na entrega do projeto.",
      structuredData: {
        dominantEmotion: "ansiedade",
        triggers: ["prazos apertados", "medo de errar"],
        cbtStrategiesUsed: ["registro de pensamentos automáticos"],
        pendingTopics: ["organização da rotina semanal"],
      },
    });

    await saveMemory({
      userId: testUser.id,
      sessionId: testSession.id,
      summaryText:
        "O usuário comentou que dormiu melhor nesta semana depois de reduzir café à noite e manter horário fixo para acordar.",
      structuredData: {
        dominantEmotion: "alívio",
        triggers: [],
        cbtStrategiesUsed: ["higiene do sono"],
        pendingTopics: [],
      },
    });

    console.log("3. Executando busca semântica por similaridade vetorial...");

    const queryText = "Estou sobrecarregado com demandas no escritório e receio de falhar";
    const results = await searchSimilarMemories({
      userId: testUser.id,
      queryText,
      limit: 2,
      minSimilarity: 0.3,
    });

    for (const [index, item] of results.entries()) {
      const score = Number(item.similarity).toFixed(4);
      console.log(`   #${index + 1} [similaridade=${score}] ${item.summaryText}`);
    }

    const topMatch = results[0];
    if (!topMatch || topMatch.id !== workMemory.id) {
      throw new Error("A memória mais relevante não ficou em primeiro lugar na busca vetorial.");
    }

    console.log("4. Verificando recuperação da memória mais recente...");
    const latest = await getLatestMemory(testUser.id);
    if (!latest) {
      throw new Error("getLatestMemory retornou null inesperadamente.");
    }

    console.log("[SUCESSO] Fase 2 validada: tabelas relacionais, embeddings e busca vetorial funcionando.");
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[ERRO] Smoke test do banco falhou: ${message}`);
    process.exitCode = 1;
  } finally {
    if (testUserId) {
      console.log("5. Limpando dados temporários do teste (ON DELETE CASCADE)...");
      await db.delete(users).where(eq(users.id, testUserId));
    }

    await closeDatabase();
  }
}

// Execução do script
runDatabaseSmokeTest();
