import {z} from "zod";
const version=z.object({text:z.string().max(200000),name:z.string().min(1).max(120),at:z.string().max(100)});
export const artifactSchema=z.object({id:z.string().uuid(),name:z.string().trim().min(1).max(120),text:z.string().max(200000),versions:z.array(version).max(10),expectedUpdatedAt:z.string().max(80).nullable().optional()}).refine(v=>new TextEncoder().encode(JSON.stringify(v.versions)).length<=1900000);
