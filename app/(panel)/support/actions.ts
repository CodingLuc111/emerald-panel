"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";

const replies: { match: RegExp; reply: string }[] = [
  {
    match: /build|compile|exe|dll|jar/i,
    reply:
      "Builds run on the panel worker with the Go and JDK toolchains. If a job fails, the exact compiler output is on the build card — usually a missing icon format or an invalid version string (must be numeric dots).",
  },
  {
    match: /campaign|landing|slug|domain/i,
    reply:
      "Campaign slugs must be lowercase letters, numbers or dashes. The landing page unlocks automatically when its build reaches READY. Views and downloads are counted per campaign and never compressed.",
  },
  {
    match: /oauth|discord|bot|boost/i,
    reply:
      "For OAuth pull, save a valid bot token, add the redirect URI under OAuth2 → Redirects and invite the bot with Administrator. The token field is validated against /users/@me, so a typo is rejected immediately.",
  },
  {
    match: /webhook|telegram|notif/i,
    reply:
      "Save the destination first, then press Test. Discord failures usually mean a deleted webhook; Telegram failures usually mean the bot was never started or the chat ID belongs to another bot.",
  },
  {
    match: /remote|file|shell|screen/i,
    reply:
      "Remote works only while a stub holds the WebSocket. Commands are whitelisted and time out after 30 seconds. If a window shows a timeout, check that the client still has a green dot before retrying.",
  },
];

export async function sendSupportMessage(body: string) {
  const user = await requireUser();
  const text = body.trim().slice(0, 4000);
  if (!text) return { ok: false, error: "Message is empty." };
  const message = await db.supportMessage.create({
    data: { ownerId: user.id, role: "user", body: text },
  });
  await audit(user.id, "support.message");
  const auto = replies.find((r) => r.match.test(text))?.reply ??
    "Thanks — your message is in the queue. A human replies within a few hours. Meanwhile the docs in each settings page explain the fastest path.";
  setTimeout(() => {}, 0);
  await db.supportMessage.create({
    data: {
      ownerId: user.id,
      role: "support",
      body: auto,
    },
  });
  revalidatePath("/support");
  return { ok: true, id: message.id };
}
