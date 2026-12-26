import { prisma } from "../lib/prisma.js";

export async function auditLog(opts: {
  actorId?: string;
  action: string;
  entityType: string;
  entityId?: string;
  meta?: Record<string, unknown>;
}) {
  await prisma.auditLog.create({
    data: {
      actorId: opts.actorId,
      action: opts.action,
      entityType: opts.entityType,
      entityId: opts.entityId,
      meta: opts.meta ? JSON.stringify(opts.meta) : undefined,
    },
  });
}