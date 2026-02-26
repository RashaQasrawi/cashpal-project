import { getUserByName } from "../db/queries/users.js";
import { readConfig } from "../../config.js"; // تصعد folder اثنين
import type { User } from "../db/schema.js";
import type { UserCommandHandler } from "../types"; // لو عندك type خارجي

export const middlewareLoggedIn = (handler: UserCommandHandler) => {
  return async (cmdName: string, ...args: string[]) => {
    const config = readConfig();
    if (!config.currentUserName) {
      throw new Error("No current user logged in");
    }

    const user = await getUserByName(config.currentUserName);
    if (!user) {
      throw new Error(`Current user "${config.currentUserName}" not found`);
    }

    await handler(cmdName, user, ...args); // نمرر user فعليًا
  };
};
