import { db } from "../index.js";
import { posts } from "../schema.js";

export async function createPost(post: {
  title: string;
  url: string;
  description?: string;
  published_at?: Date;
  feed_id: string;
}) {
  try {
    const [result] = await db.insert(posts).values(post).returning();
    return result;
  } catch (err: any) {
    if (err.code === "23505") {
      // URL already exists
      console.log("Post already exists:", post.url);
      return null;
    }
    throw err;
  }
}
export async function getPostsForUser(userId: string, limit = 2) {
  return await db
    .select()
    .from(posts)
    .where(posts.feed_id.in(
      db.select().from("feed_follows").where("user_id", "=", userId).select("feed_id")
    ))
    .orderBy(posts.published_at, "desc")
    .limit(limit);
}
