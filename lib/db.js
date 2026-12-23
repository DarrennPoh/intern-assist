import { PrismaClient } from "@prisma/client";

// Reuse one client so hot reloads don't open extra connections
export const db = globalThis.db ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") globalThis.db = db;