import { setUser, readConfig } from "./config.js";
import { db } from "./lib/db/index.js";
import { createUser, getUserByName, resetUsers, getUsers } from "./lib/db/queries/users.js";
import { fetchFeed } from "./lib/rss.js";
import { createFeed } from "./lib/db/queries/feeds.js";
import { feeds } from "./lib/db/schema.js";
import { getFeedsWithUsers } from "./lib/db/queries/feeds.js";
import { createFeedFollow } from "./lib/db/queries/feedFollows.js";
import { getFeedByURL } from "./lib/db/queries/feeds.js";
import { getFeedFollowsForUser } from "./lib/db/queries/feedFollows.js";
import { middlewareLoggedIn, UserCommandHandler } from "./lib/middleware/loggedIn.js";
import { deleteFeedFollow } from "./lib/db/queries/feedFollows.js";

/*Types */
type CommandHandler = (cmdName: string, ...args: string[]) => Promise<void>;
type CommandsRegistry = { [key: string]: CommandHandler };

/*Command Registration Functions */
function registerCommand(registry: CommandsRegistry, cmdName: string, handler: CommandHandler) {
  registry[cmdName] = handler;
}

async function runCommand(registry: CommandsRegistry, cmdName: string, ...args: string[]) {
  const handler = registry[cmdName];
  if (!handler) throw new Error(`Unknown command: ${cmdName}`);
  await handler(cmdName, ...args);
}

/* Login Handler */
async function handlerLogin(cmdName: string, ...args: string[]) {
  if (args.length === 0) throw new Error("Username is required");

  const username = args[0];
  const user = await getUserByName(username);
  if (!user) throw new Error(`User "${username}" does not exist. Please register first.`);

  setUser(username);
  console.log(`User logged in as ${username}`);
}

/* Register Handler */
async function handlerRegister(cmdName: string, ...args: string[]) {
  if (args.length === 0) throw new Error("Username is required");

  const username = args[0];
  const existingUser = await getUserByName(username);
  if (existingUser) throw new Error(`User "${username}" already exists.`);

  const newUser = await createUser(username);
  await setUser(username);

  console.log(`User created:`, newUser);
  console.log(`Current user set to ${username}`);
}

/* Reset Handler */
async function handlerReset(cmdName: string, ...args: string[]) {
  try {
    await resetUsers();
    console.log("Database reset successfully.");
  } catch (error) {
    throw new Error("Failed to reset database.");
  }
}

/* Users Handler */
async function handlerUsers(cmdName: string, ...args: string[]) {
  const allUsers = await getUsers();
  const config = await readConfig();

  for (const user of allUsers) {
    if (user.name === config.currentUserName) console.log(`* ${user.name} (current)`);
    else console.log(`* ${user.name}`);
  }
}

/* Aggregate RSS Handler */
async function handlerAgg(cmdName: string, ...args: string[]) {
  try {
    const feed = await fetchFeed("https://www.wagslane.dev/index.xml");
    console.log(JSON.stringify(feed, null, 2));
  } catch {
    throw new Error("Failed to fetch and parse RSS feed");
  }
}

/* Utility to print feed */
import type { Feed, User } from "./lib/db/schema.js";
function printFeed(feed: Feed, user: User) {
  console.log("Feed added:");
  console.log(`ID: ${feed.id}`);
  console.log(`Name: ${feed.name}`);
  console.log(`URL: ${feed.url}`);
  console.log(`User: ${user.name}`);
}

/* Handlers that require logged-in user */
const handlerAddFeed: UserCommandHandler = async (cmdName, user, ...args) => {
  if (args.length < 2) throw new Error("Name and URL are required");
  const [name, url] = args;
  const feed = await createFeed(name, url, user.id);
  await createFeedFollow(user.id, feed.id);
  printFeed(feed, user);
};

const handlerFollow: UserCommandHandler = async (cmdName, user, ...args) => {
  if (args.length < 1) throw new Error("URL required");
  const url = args[0];
  const feed = await getFeedByURL(url);
  if (!feed) throw new Error("Feed not found");

  const follow = await createFeedFollow(user.id, feed.id);
  console.log(`${user.name} is now following ${feed.name}`);
};

const handlerFollowing: UserCommandHandler = async (cmdName, user, ...args) => {
  const follows = await getFeedFollowsForUser(user.id);
  for (const follow of follows) console.log(follow.feedName);
};

/* Feeds listing */
async function handlerFeeds(cmdName: string, ...args: string[]) {
  const feeds = await getFeedsWithUsers();
  for (const feed of feeds) {
    console.log(`Name: ${feed.name}`);
    console.log(`URL: ${feed.url}`);
    console.log(`User: ${feed.userName}`);
    console.log("");
  }
}

/* Unfollow Handler */
const handlerUnfollow: UserCommandHandler = async (cmdName, user, ...args) => {
  if (args.length < 1) throw new Error("URL required");

  const url = args[0];
  const feed = await getFeedByURL(url);
  if (!feed) throw new Error("Feed not found");

  // التأكد من IDs
  console.log("Deleting follow for:", user.id, feed.id);

  await deleteFeedFollow(user.id, feed.id);

  // تأكد إنه الحذف تم
  const remaining = await getFeedFollowsForUser(user.id);
  console.log("Remaining follows:", remaining.map(f => f.feedName));

  console.log(`${user.name} has unfollowed ${feed.name}`);
};
const handlerAggLoop: UserCommandHandler = async (cmdName, user, ...args) => {
  if (args.length < 1) throw new Error("time_between_reqs required");

  const durationStr = args[0];
  const regex = /^(\d+)(ms|s|m|h)$/;
  const match = durationStr.match(regex);
  if (!match) throw new Error("Invalid duration string");

  const [, num, unit] = match;
  const multipliers = { ms: 1, s: 1000, m: 60_000, h: 3_600_000 };
  const timeBetweenRequests = Number(num) * multipliers[unit as keyof typeof multipliers];

  console.log(`Collecting feeds every ${num}${unit}`);

  // تشغيل scrapeFeeds فورًا
  scrapeFeeds().catch(handleError);

  const interval = setInterval(() => {
    scrapeFeeds().catch(handleError);
  }, timeBetweenRequests);

  // التعامل مع Ctrl+C
  await new Promise<void>((resolve) => {
    process.on("SIGINT", () => {
      console.log("Shutting down feed aggregator...");
      clearInterval(interval);
      resolve();
    });
  });
};

const handlerBrowse: UserCommandHandler = async (cmdName, user, ...args) => {
  const limit = args[0] ? parseInt(args[0], 10) : 2;
  const posts = await getPostsForUser(user.id, limit);

  if (posts.length === 0) {
    console.log("No posts available");
    return;
  }

  for (const post of posts) {
    console.log(`- ${post.title} (${post.url})`);
    if (post.description) console.log(`  ${post.description}`);
    console.log(`  Published: ${post.published_at}`);
    console.log("-----------");
  }
};


async function handleError(err: any) {
  console.error("Error while scraping feeds:", err);
}

async function scrapeFeeds() {
  
  const feed = await getNextFeedToFetch();
  if (!feed) {
    console.log("No feeds to fetch");
    return;
  }

  await markFeedFetched(feed.id);

  const items = await fetchRss(feed.url); // fetchRss ترجع array من posts

  for (const item of items) {
    await createPost({
      title: item.title,
      url: item.url,
      description: item.description,
      published_at: new Date(item.published),
      feed_id: feed.id,
    });
    console.log(`Saved post: ${item.title}`);
  }
}





// تسجيل الأمر
/*Commands Registry */
const commandsRegistry: CommandsRegistry = {};
registerCommand(commandsRegistry, "login", handlerLogin);
registerCommand(commandsRegistry, "register", handlerRegister);
registerCommand(commandsRegistry, "reset", handlerReset);
registerCommand(commandsRegistry, "users", handlerUsers);
registerCommand(commandsRegistry, "agg", handlerAgg);
registerCommand(commandsRegistry, "addfeed", middlewareLoggedIn(handlerAddFeed));
registerCommand(commandsRegistry, "feeds", handlerFeeds);
registerCommand(commandsRegistry, "follow", middlewareLoggedIn(handlerFollow));
registerCommand(commandsRegistry, "following", middlewareLoggedIn(handlerFollowing));
registerCommand(commandsRegistry, "unfollow", middlewareLoggedIn(handlerUnfollow));
registerCommand(commandsRegistry, "agg", handlerAgg);
registerCommand(commandsRegistry, "browse", middlewareLoggedIn(handlerBrowse));


/* Main */
async function main() {
  try {
    const args = process.argv.slice(2);
    if (args.length < 1) throw new Error("No command provided");
    const [cmdName, ...cmdArgs] = args;
    await runCommand(commandsRegistry, cmdName, ...cmdArgs);
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

await main();
