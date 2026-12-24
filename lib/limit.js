import { db } from "./db";

const DAILY_LIMIT = 20;

// Counts this action and returns false once the user is over the limit
export async function useQuota(userId) {
  const day = new Date().toISOString().slice(0, 10); // resets 8am Singapore time
  const usage = await db.usage.upsert({
    where: { userId_day: { userId, day } },
    create: { userId, day, count: 1 },
    update: { count: { increment: 1 } },
  });
  return usage.count <= DAILY_LIMIT;
}