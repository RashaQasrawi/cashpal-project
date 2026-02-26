import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema.js";
import { readConfig } from "../../config.js";

const config = readConfig();

// نمرر ssl: { rejectUnauthorized: false } لتعطيل التحقق من الشهادة
const conn = postgres(config.dbUrl, { ssl: { rejectUnauthorized: false } });

export const db = drizzle(conn, { schema });
