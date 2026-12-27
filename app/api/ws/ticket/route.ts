import { apiUser, unauthorized } from "@/lib/api";
import { createWsTicket } from "@/lib/ws-ticket";

export async function POST() {
  const user = await apiUser();
  if (!user) return unauthorized();
  return Response.json({
    ticket: createWsTicket(user.id),
    url: process.env.NEXT_PUBLIC_WS_URL || `ws://localhost:${process.env.WS_PORT ?? 3001}`,
  });
}
