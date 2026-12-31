import "server-only";

/** Team calls are provided by Cloudflare RealtimeKit (free tier). */
export function callsConfigured() {
  return Boolean(process.env.REALTIMEKIT_APP_ID && process.env.REALTIMEKIT_API_KEY);
}
