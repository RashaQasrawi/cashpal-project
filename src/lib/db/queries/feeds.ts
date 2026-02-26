import { db } from "../index.js";
import { feeds } from "../schema.js";

export async function createFeed(name: string, url: string, userId: string) {
  const [feed] = await db
    .insert(feeds)
    .values({
      name,
      url,
      userId,
    })
    .returning();

  return feed;
}
import { db } from "../index.js";
import { feeds, users } from "../schema.js";
import { eq } from "drizzle-orm";

export async function getFeedsWithUsers() {
  return await db
    .select({
      id: feeds.id,
      name: feeds.name,
      url: feeds.url,
      userName: users.name,
    })
    .from(feeds)
    .innerJoin(users, eq(feeds.userId, users.id));
}

export async function getFeedByURL(url: string) {
  const result = await db
    .select()
    .from(feeds)
    .where(eq(feeds.url, url));

  return result[0];
}
