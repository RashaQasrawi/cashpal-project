import { db } from "../index.js";
import { users } from "../schema.js";
import { eq } from "drizzle-orm"; // ✅ استيراد eq

export async function createUser(name: string) {
  const [result] = await db.insert(users).values({ name }).returning();
  return result;
}

export async function getUserByName(name: string) {
  const user = await db
    .select()
    .from(users)
    .where(eq(users.name, name)); // ✅ استخدم eq بالشكل الصحيح
  return user[0]; // ارجع أول مستخدم إذا وجد
}
export async function resetUsers() {
  await db.delete(users).execute(); // يمسح كل الصفوف من جدول المستخدمين
}
export async function getUsers() {
  return await db.select().from(users);
}
