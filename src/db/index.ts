// Importação do driver PostgreSQL, Drizzle ORM, configurações e schema das tabelas
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { env } from "../config/env.js";
import * as schema from "./schema.js";

// Validação da string de conexão com o banco de dados
function requireDatabaseUrl(): string {
  if (!env.databaseUrl.trim()) {
    throw new Error("String de conexão ausente: configure DATABASE_URL no arquivo .env.");
  }

  return env.databaseUrl;
}

// Criação do cliente PostgreSQL compatível com o pooler do Supabase
export const queryClient = postgres(requireDatabaseUrl(), {
  prepare: false,
});

// Criação da instância do Drizzle ORM com o schema das tabelas registrado
export const db = drizzle(queryClient, { schema });

// Encerramento limpo das conexões abertas com o banco
export async function closeDatabase(): Promise<void> {
  await queryClient.end();
}
