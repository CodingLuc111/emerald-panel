import { apiUser, unauthorized } from "@/lib/api";
import { createWsTicket } from "@/lib/ws-ticket";
import { operatorId } from "@/lib/operator";

/**
 * Panel socket ticket.
 *
 * Agents always authenticate with the operator token, so their sockets are owned by the operator.
 * The ticket therefore carries the operator id — every viewer (operator or free account) attaches
 * to the same live client list and can drive the same remote sessions.
 */
export async function POST() {
  const user = await apiUser();
  if (!user) return unauthorized();
  const ownerId = await operatorId();
  return Response.json({
    ticket: createWsTicket(ownerId),
    url: process.env.NEXT_PUBLIC_WS_URL || `ws://localhost:${process.env.WS_PORT ?? 3001}`,
  });
}
