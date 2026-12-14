// Carregamento do arquivo .env para o CLI do Drizzle ler DATABASE_URL
import "dotenv/config";
import { defineConfig } from "drizzle-kit";

// Validação da string de conexão antes de executar comandos de migração
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("Variável DATABASE_URL ausente no arquivo .env.");
}

// Configuração do Drizzle Kit para PostgreSQL no Supabase
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: databaseUrl,
  },
});
