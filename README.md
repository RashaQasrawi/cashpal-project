# Gator CLI

Gator is a command-line RSS feed aggregator. It allows users to register, login, follow feeds, fetch posts, and browse them right in the terminal.  

## Requirements

- Node.js v18+ (or compatible)
- PostgreSQL database
- NPM or Yarn
- Internet connection (to fetch RSS feeds)

## Setup

1. Clone the repository
```bash
git clone https://github.com/<your-username>/<repo-name>.git
cd <repo-name>


##Commands
1.Description: Create a new user in the system.
Example:

npm run start register kahya

2.Description: Create a new user in the system.
Example:

npm run start register kahya

3.Description: Log in as an existing user.
Example:

npm run start login kahya

4. follow <url>

Description: Follow an existing feed.
Example:

npm run start follow "https://techcrunch.com/feed/"

5. unfollow <url>

Description: Stop following a feed you currently follow.
Example:

npm run start unfollow "https://news.ycombinator.com/rss"


6. feeds

Description: List all feeds with the user who added them.
Example:

npm run start feeds

7. following

Description: List feeds you are currently following.
Example:

npm run start following
8. agg <duration>

Description: Continuously fetch new posts from all feeds every specified duration.
Example:

npm run start agg 1m

1s = every second, 1m = every minute, 1h = every hour

The program will run continuously until you stop it with Ctrl+C.

9. browse [limit]

Description: Show the latest posts from feeds you follow.
Example:

npm run start browse 3
