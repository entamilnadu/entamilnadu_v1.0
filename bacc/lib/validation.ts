import { z } from "zod";

export const collegeApplicationSchema = z.object({
  college_name: z.string().trim().min(3).max(180),
  district: z.string().trim().min(2).max(100),
  website: z.string().trim().url().max(300).optional().or(z.literal("")),
  contact_name: z.string().trim().min(2).max(120),
  contact_email: z.string().trim().email().max(254),
  contact_phone: z.string().trim().max(30).optional().or(z.literal("")),
  contribution_type: z.enum(["gpu_server","cpu_server","research","software","network_storage","other"]),
  notes: z.string().trim().max(3000).optional().default("")
}).strict();

export const enrollmentSchema = z.object({
  token: z.string().min(24).max(200),
  node_name: z.string().trim().min(2).max(100).regex(/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/),
  hardware: z.object({
    cpu_cores: z.number().int().min(1).max(4096),
    ram_bytes: z.number().int().positive(),
    disk_bytes: z.number().int().nonnegative(),
    gpus: z.array(z.object({ name: z.string().max(160), memory_mb: z.number().int().nonnegative() }).strict()).max(32)
  }).strict(),
  capabilities: z.object({ inference: z.boolean(), embeddings: z.boolean(), training: z.boolean() }).strict(),
  agent_version: z.string().max(40).default("0.1.0")
}).strict();

export const heartbeatSchema = z.object({
  health: z.enum(["healthy","degraded","error"]),
  agent_version: z.string().max(40).optional(),
  resources: z.object({
    cpu_percent: z.number().min(0).max(100).optional(),
    memory_percent: z.number().min(0).max(100).optional(),
    gpu_utilization_percent: z.number().min(0).max(100).optional(),
    gpu_memory_used_mb: z.number().nonnegative().optional()
  }).strict().default({})
}).strict();

export const nodeConfigSchema = z.object({
  runtime: z.enum(["vllm","sglang"]),
  models: z.array(z.object({
    model_id: z.string().trim().min(1).max(180),
    served_model_name: z.string().trim().min(1).max(100),
    image: z.string().trim().min(1).max(300),
    max_concurrent_requests: z.number().int().min(1).max(128)
  }).strict()).max(20),
  policies: z.object({
    allow_public_inference: z.boolean(),
    allow_training: z.boolean(),
    max_gpu_utilization_percent: z.number().int().min(10).max(100)
  }).strict()
}).strict();
