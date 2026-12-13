// Importação da função de geração de texto, configurações e provedores de IA
import { generateText, type LanguageModel } from "ai";
import { env } from "../config/env.js";
import { getChatModel, getGuardrailModel } from "../config/ai.js";

// Teste de conexão e medição de tempo de resposta para um provedor de IA
async function testModelConnection(
  providerName: string,
  createModel: () => LanguageModel
): Promise<boolean> {
  const startedAt = Date.now();

  try {
    const model = createModel();
    const result = await generateText({
      model,
      prompt: "Responda apenas com a palavra: OK",
      maxOutputTokens: 200,
    });

    const elapsedMs = Date.now() - startedAt;
    console.log(`[SUCESSO] ${providerName} respondeu "${result.text.trim()}" em ${elapsedMs}ms`);
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[ERRO] ${providerName} falhou: ${message}`);
    return false;
  }
}

// Orquestração do smoke test da Fase 1 para ambos os provedores
async function runSmokeTest(): Promise<void> {
  console.log("Iniciando teste de conexão com os provedores de IA...");

  const geminiOk = await testModelConnection(`Google Gemini (${env.geminiModel})`, getChatModel);
  const groqOk = await testModelConnection(
    `GroqCloud (${env.groqGuardrailModel})`,
    getGuardrailModel
  );

  if (geminiOk && groqOk) {
    console.log("Smoke test concluído: ambos os provedores responderam com sucesso.");
  } else {
    console.error("Smoke test concluído com falhas. Verifique suas chaves no arquivo .env.");
    process.exitCode = 1;
  }
}

// Execução da função principal do script
runSmokeTest();
