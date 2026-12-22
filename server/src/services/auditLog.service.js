import { AuditLog } from "../models/AuditLog.js";
import { User } from "../models/User.js";

export const writeAuditLog = async ({
  instituteId,
  actorId,
  actorRole,
  action,
  entityType,
  entityId,
  summary,
  metadata = {},
  reason
}) => {
  const actor = await User.findOne({ _id: actorId, instituteId }).select("name role");
  if (!actor) {
    throw new Error("Cannot write audit log: actor was not found in the institute");
  }

  return AuditLog.create({
    instituteId,
    actorId,
    actorName: actor.name,
    actorRole: actorRole || actor.role,
    action,
    entityType,
    entityId,
    summary,
    metadata,
    ...(reason ? { reason } : {})
  });
};
