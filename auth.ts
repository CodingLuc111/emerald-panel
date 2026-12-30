import type { NextAuthConfig } from "next-auth";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  ip: z.string().optional(),
  ua: z.string().optional(),
});

export const authConfig = {
  trustHost: true,
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 30,
  },
  pages: {
    signIn: "/login",
  },
  cookies: {
    sessionToken: {
      name: process.env.NODE_ENV === "production" ? "__Secure-emerald.session" : "emerald.session",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
      },
    },
  },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(raw) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;
        const user = await db.user.findUnique({
          where: { email: parsed.data.email.toLowerCase() },
        });
        const ip = parsed.data.ip || "127.0.0.1";
        const userAgent = parsed.data.ua || null;
        if (!user) {
          await db.loginEvent.create({
            data: { email: parsed.data.email.toLowerCase(), ip, userAgent, success: false },
          });
          return null;
        }
        if (user.suspended) {
          await db.loginEvent.create({
            data: { userId: user.id, email: user.email, ip, userAgent, success: false },
          });
          return null;
        }
        const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
        if (!valid) {
          await db.loginEvent.create({
            data: { userId: user.id, email: user.email, ip, userAgent, success: false },
          });
          return null;
        }
        const event = await db.loginEvent.create({
          data: { userId: user.id, email: user.email, ip, userAgent, success: true },
        });
        void import("@/lib/audit").then(({ lookupGeo }) =>
          lookupGeo(ip).then((geo) =>
            db.loginEvent.update({ where: { id: event.id }, data: { geo } }).catch(() => {}),
          ),
        );
        return {
          id: user.id,
          email: user.email,
          name: user.username,
          username: user.username,
          version: user.sessionVersion,
          ip,
          ua: userAgent ?? undefined,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.uid = user.id;
        token.username = (user as { username?: string }).username ?? user.name ?? "User";
        token.version = (user as { version?: number }).version ?? 0;
        // One id per browser session, tracked so it can be revoked individually.
        const jti = crypto.randomUUID();
        token.jti = jti;
        const ip = (user as { ip?: string }).ip;
        const ua = (user as { ua?: string }).ua;
        await db.authSession
          .create({ data: { userId: user.id as string, jti, ip: ip || "unknown", userAgent: ua ?? null } })
          .catch(() => {});
      }
      return token;
    },
    async session({ session, token }) {
      session.user.id = (token.uid as string) ?? "";
      session.user.username = (token.username as string) ?? "User";
      session.user.name = (token.username as string) ?? "User";
      session.user.version = (token.version as number) ?? 0;
      session.user.jti = (token.jti as string) ?? "";
      return session;
    },
  },
} satisfies NextAuthConfig;

export const { handlers, auth, signIn, signOut } = NextAuth(authConfig);


