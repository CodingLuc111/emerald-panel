import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      username: string;
      version: number;
      jti: string;
    } & DefaultSession["user"];
  }

  interface User {
    username?: string;
    version?: number;
    ip?: string;
    ua?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    uid?: string;
    username?: string;
    version?: number;
    jti?: string;
  }
}

