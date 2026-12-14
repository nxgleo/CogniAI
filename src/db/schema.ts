// Importação dos construtores de tabelas, tipos de colunas e índices do Drizzle para PostgreSQL
import { index, jsonb, pgEnum, pgTable, text, timestamp, uuid, vector } from "drizzle-orm/pg-core";

// Dimensão fixa dos vetores de embedding usados na tabela de memórias
export const EMBEDDING_DIMENSIONS = 768;

// Tipo dos dados estruturados extraídos ao encerrar uma sessão (usado na Fase 5)
export interface MemoryStructuredData {
  dominantEmotion: string;
  triggers: string[];
  cbtStrategiesUsed: string[];
  pendingTopics: string[];
}

// Enums do PostgreSQL para restringir valores válidos de status, papel e nível de risco
export const sessionStatusEnum = pgEnum("session_status", ["active", "completed"]);
export const messageRoleEnum = pgEnum("message_role", ["user", "assistant", "system"]);
export const riskLevelEnum = pgEnum("risk_level", ["none", "moderate", "crisis"]);

// Tabela de perfis de usuário
export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// Tabela de sessões de atendimento vinculadas a um usuário
export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: sessionStatusEnum("status").default("active").notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    endedAt: timestamp("ended_at", { withTimezone: true }),
  },
  (table) => [index("sessions_user_id_idx").on(table.userId)]
);

// Tabela de mensagens trocadas dentro de cada sessão
export const messages = pgTable(
  "messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    role: messageRoleEnum("role").notNull(),
    content: text("content").notNull(),
    riskLevel: riskLevelEnum("risk_level").default("none").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("messages_session_id_idx").on(table.sessionId)]
);

// Tabela de memórias de longo prazo com resumo textual, JSON estruturado e vetor de embedding
export const memories = pgTable(
  "memories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    sessionId: uuid("session_id").references(() => sessions.id, { onDelete: "set null" }),
    summaryText: text("summary_text").notNull(),
    structuredData: jsonb("structured_data").$type<MemoryStructuredData>(),
    embedding: vector("embedding", { dimensions: EMBEDDING_DIMENSIONS }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("memories_user_id_idx").on(table.userId),
    index("memories_embedding_hnsw_idx").using("hnsw", table.embedding.op("vector_cosine_ops")),
  ]
);

// Tipos TypeScript inferidos automaticamente a partir das definições das tabelas
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Session = typeof sessions.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type Memory = typeof memories.$inferSelect;
export type NewMemory = typeof memories.$inferInsert;
