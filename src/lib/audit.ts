import { db } from "./db";
import type { Prisma } from "@prisma/client";
export const audit = (actorId: string | null, action: string, entityType: string, entityId?: string, metadata?: Prisma.InputJsonValue) =>
  db.auditLog.create({ data: { actorId, action, entityType, entityId, metadata } });
