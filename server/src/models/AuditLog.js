import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema(
  {
    instituteId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    actorId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: "User" },
    actorName: { type: String, required: true },
    actorRole: { type: String, required: true },
    action: {
      type: String,
      enum: ["PAYMENT_RECORDED", "PAYMENT_VOIDED", "SCHEDULE_CREATED"],
      required: true,
      index: true
    },
    entityType: { type: String, required: true },
    entityId: { type: mongoose.Schema.Types.ObjectId, required: true },
    summary: { type: String, required: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    reason: { type: String, trim: true }
  },
  {
    timestamps: { createdAt: true, updatedAt: false }
  }
);

auditLogSchema.path("createdAt").immutable(true);
auditLogSchema.index({ instituteId:  1, createdAt: -1 });

export const AuditLog = mongoose.model("AuditLog", auditLogSchema);
