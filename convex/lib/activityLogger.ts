import { DatabaseWriter } from "../_generated/server";

export async function logActivity(
  db: DatabaseWriter,
  activity: {
    type: string;
    description: string;
    actorId: string;
    actorName?: string;
    projectId?: string;
    entityId?: string;
    metadata?: any;
    visibleToClient?: boolean;
  }
) {
  try {
    await db.insert("activities", {
      type: activity.type,
      description: activity.description,
      actorId: activity.actorId,
      actorName: activity.actorName,
      projectId: activity.projectId as any,
      entityId: activity.entityId,
      metadata: activity.metadata,
      visibleToClient: activity.visibleToClient ?? true,
      timestamp: Date.now(),
    });
  } catch (error) {
    // Log error but don't break the mutation
    console.error("Failed to log activity:", error);
  }
}