const axios = require("axios");
const cron = require("node-cron");
require("dotenv").config();

const WEBHOOK_URL = process.env.DISCORD_WEBHOOK_URL;
const CHECK_EVERY_MINUTES = Number(process.env.CHECK_EVERY_MINUTES || 1);
const RUN_THRESHOLD = Number(process.env.RUN_THRESHOLD || 5);

const ESPN_SCOREBOARD_URL =
  process.env.ESPN_SCOREBOARD_URL ||
  "https://site.api.espn.com/apis/site/v2/sports/baseball/college-baseball/scoreboard";

const alerted = new Set();

if (!WEBHOOK_URL) {
  console.error("Missing DISCORD_WEBHOOK_URL in .env");
  process.exit(1);
}

function isLiveCompetition(competition) {
  const state = competition.status?.type?.state?.toLowerCase() || "";
  const name = competition.status?.type?.name?.toLowerCase() || "";
  const detail = competition.status?.type?.detail?.toLowerCase() || "";
  const shortDetail = competition.status?.type?.shortDetail?.toLowerCase() || "";

  const statusText = `${state} ${name} ${detail} ${shortDetail}`;

  if (
    statusText.includes("pre") ||
    statusText.includes("scheduled") ||
    statusText.includes("final") ||
    statusText.includes("post")
  ) {
    return false;
  }

  return state === "in" || statusText.includes("in progress");
}

function normalizeGame(event) {
  const competition = event.competitions?.[0];
  const competitors = competition?.competitors || [];

  const home = competitors.find((c) => c.homeAway === "home");
  const away = competitors.find((c) => c.homeAway === "away");

  const homeTeam = home?.team?.shortDisplayName || home?.team?.displayName || "Home";
  const awayTeam = away?.team?.shortDisplayName || away?.team?.displayName || "Away";

  const homeScore = Number(home?.score || 0);
  const awayScore = Number(away?.score || 0);

  return {
    id: event.id,
    name: event.name,
    homeTeam,
    awayTeam,
    homeScore,
    awayScore,
    status:
      competition?.status?.type?.detail ||
      competition?.status?.type?.shortDetail ||
      competition?.status?.type?.description ||
      "Status unavailable",
    isLive: isLiveCompetition(competition),
  };
}

async function sendDiscord(message) {
  await axios.post(WEBHOOK_URL, { content: message });
}

async function checkScores() {
  console.log(`[${new Date().toLocaleTimeString()}] Checking ESPN scoreboard`);

  const response = await axios.get(ESPN_SCOREBOARD_URL, { timeout: 15000 });
  const events = response.data.events || [];

  const games = events.map(normalizeGame);
  const liveGames = games.filter((game) => game.isLive);

  console.log(`Found ${games.length} games`);
  console.log(`Detected ${liveGames.length} live games`);

  for (const game of liveGames) {
    const diff = Math.abs(game.homeScore - game.awayScore);

    console.log(
      `LIVE: ${game.awayTeam} ${game.awayScore} - ${game.homeTeam} ${game.homeScore} | Diff: ${diff} | ${game.status}`
    );

    if (diff < RUN_THRESHOLD) continue;

    const leadingTeam =
      game.homeScore > game.awayScore ? game.homeTeam : game.awayTeam;

    const alertKey = `${game.id}-${RUN_THRESHOLD}`;

    if (alerted.has(alertKey)) continue;

    const message =
      `🚨 NCAA Baseball Live Alert\n` +
      `**${leadingTeam}** is winning by **${diff} runs**\n` +
      `${game.awayTeam} ${game.awayScore} - ${game.homeTeam} ${game.homeScore}\n` +
      `Status: ${game.status}`;

    await sendDiscord(message);
    alerted.add(alertKey);

    console.log(`Alert sent: ${leadingTeam} leads by ${diff}`);
  }
}

async function safeCheckScores() {
  try {
    await checkScores();
  } catch (error) {
    console.error("Score check failed:", error.response?.status || "", error.message);
  }
}

safeCheckScores();

cron.schedule(`*/${CHECK_EVERY_MINUTES} * * * *`, safeCheckScores);

console.log(
  `ESPN NCAA baseball live alert running. Checking every ${CHECK_EVERY_MINUTES} minute(s). Threshold: ${RUN_THRESHOLD} runs.`
);