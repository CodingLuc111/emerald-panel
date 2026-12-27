import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const reason = url.searchParams.get("reason") === "missing" ? "missing" : "session-invalidated";
  const target = new URL(`/login?reason=${reason}`, url.origin);
  const res = NextResponse.redirect(target);
  for (const name of [
    "emerald.session",
    "__Secure-emerald.session",
    "authjs.session-token",
    "__Secure-authjs.session-token",
  ]) {
    res.cookies.set(name, "", { path: "/", maxAge: 0, httpOnly: true, sameSite: "lax" });
  }
  return res;
}
