import { pgTable, serial, text, integer, real, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";

export const agents = pgTable("agents", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  role: text("role").notNull(),
  status: text("status").notNull().default("active"), // active, thinking, idle, paused
  model: text("model").notNull(),
  tasksCompleted: integer("tasks_completed").notNull().default(0),
  successRate: real("success_rate").notNull().default(98),
  load: integer("load").notNull().default(20),
  description: text("description").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow(),
});

export const aiModels = pgTable("ai_models", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  provider: text("provider").notNull(),
  category: text("category").notNull(), // coding, reasoning, research, conversation, local
  latencyMs: integer("latency_ms").notNull().default(400),
  costPer1k: real("cost_per_1k").notNull().default(0.01),
  status: text("status").notNull().default("online"),
  isLocal: boolean("is_local").notNull().default(false),
  strength: integer("strength").notNull().default(90),
});

export const memories = pgTable("memories", {
  id: serial("id").primaryKey(),
  type: text("type").notNull(), // working, episodic, semantic, procedural, project, agent
  title: text("title").notNull(),
  content: text("content").notNull(),
  importance: integer("importance").notNull().default(75),
  storageKb: integer("storage_kb").notNull().default(12),
  createdAt: timestamp("created_at").defaultNow(),
});

export const tasks = pgTable("tasks", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  agentName: text("agent_name").notNull(),
  status: text("status").notNull().default("running"),
  progress: integer("progress").notNull().default(0),
  priority: text("priority").notNull().default("medium"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const proposals = pgTable("proposals", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  risk: text("risk").notNull().default("low"),
  gain: text("gain").notNull().default("+4%"),
  status: text("status").notNull().default("pending"), // pending, approved, rejected
  createdAt: timestamp("created_at").defaultNow(),
});

export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  action: text("action").notNull(),
  actor: text("actor").notNull(),
  target: text("target").notNull(),
  permission: text("permission").notNull(),
  result: text("result").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const knowledgeItems = pgTable("knowledge_items", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  sourceType: text("source_type").notNull(),
  chunks: integer("chunks").notNull().default(100),
  sizeMb: real("size_mb").notNull().default(1.2),
  status: text("status").notNull().default("indexed"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const routingRules = pgTable("routing_rules", {
  id: serial("id").primaryKey(),
  taskType: text("task_type").notNull(),
  modelName: text("model_name").notNull(),
  fallback: text("fallback").notNull(),
  enabled: boolean("enabled").notNull().default(true),
});

export const executions = pgTable("executions", {
  id: serial("id").primaryKey(),
  type: text("type").notNull(),
  title: text("title").notNull(),
  actor: text("actor").notNull().default("User"),
  status: text("status").notNull().default("running"), // running, passed, failed, blocked
  durationMs: integer("duration_ms").notNull().default(0),
  output: text("output").notNull().default(""),
  logs: jsonb("logs").notNull().default([]),
  artifacts: jsonb("artifacts").notNull().default([]),
  createdAt: timestamp("created_at").defaultNow(),
});
