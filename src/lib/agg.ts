// src/lib/agg.ts
import { getNextFeedToFetch, markFeedFetched } from "./db/feeds.js";
import { fetchFeed } from "./rssFetcher.js"; // افتراضي موجود عندك
import { handleError } from "./utils.js"; // افتراضي موجود عندك

export async function scrapeFeeds() {
  const feed = await getNextFeedToFetch();
  if (!feed) {
    console.log("No feeds to fetch.");
    return;
  }

  await markFeedFetched(feed.id);
  console.log(`Fetching feed: ${feed.name} (${feed.url})`);

  const items = await fetchFeed(feed.url);
  for (const item of items) {
    console.log(`- ${item.title}`);
  }
}
