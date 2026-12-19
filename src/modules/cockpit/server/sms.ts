import "server-only";
import { getEnv } from "./env";

/**
 * Sends one SMS. Ethiopian networks need a registered alphanumeric sender ID, and messages are one-way.
 * With no gateway configured (local development) the message is printed instead of sent.
 */
export async function sendSms(to: string, text: string): Promise<void> {
  const env = getEnv();
  if (!env.COCKPIT_SMS_API_URL || !env.COCKPIT_SMS_API_KEY) {
    console.info(`[cockpit sms:dev] to ${to}: ${text}`);
    return;
  }
  const res = await fetch(env.COCKPIT_SMS_API_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.COCKPIT_SMS_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ to, message: text, sender: env.COCKPIT_SMS_SENDER_ID }),
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error(`SMS gateway answered ${res.status}`);
}
