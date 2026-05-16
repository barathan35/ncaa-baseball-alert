# NCAA Baseball 10-Run Alert Tool

This tool checks live NCAA Division I baseball scores and sends a Discord notification when a team is winning by 10+ runs.

## 1. Install Node.js

Download Node.js LTS from nodejs.org.

Check install:

```bash
node -v
npm -v
```

## 2. Install project packages

```bash
npm install
```

## 3. Create your Discord webhook

1. Create a private Discord server or private channel.
2. Go to channel settings.
3. Integrations → Webhooks.
4. Create webhook.
5. Copy the webhook URL.

## 4. Set up `.env`

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Paste your webhook URL into:

```env
DISCORD_WEBHOOK_URL=...
```

## 5. Run it

```bash
npm start
```

## Optional team filter

To only watch certain teams:

```env
WATCH_TEAMS=LSU,Tennessee,Vanderbilt
```

Leave it blank to monitor all games.

## Notes

The free public NCAA API is useful for testing. For long-term reliability, consider hosting your own instance or using a paid sports data API.
