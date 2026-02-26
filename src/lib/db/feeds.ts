// src/lib/db/feeds.ts
import { db } from "./index.js";
import { feeds } from "./schema.js";
import { sql } from "drizzle-orm";

export async function markFeedFetched(feedId: string) {
  await db.update(feeds)
    .set({
      last_fetched_at: new Date(),
      updated_at: new Date()
    })
    .where(feeds.id.eq(feedId));
}

export async function getNextFeedToFetch() {
  // نجيب feed اللي آخر fetch له أقدم أو لم يُجلب من قبل
  const [feed] = await db.select().from(feeds)
    .orderBy(sql`last_fetched_at ASC NULLS FIRST`)
    .limit(1);
  return feed;
}
