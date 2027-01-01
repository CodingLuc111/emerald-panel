"use server";

import { AuthError } from "next-auth";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { signIn, signOut } from "@/auth";
import { db } from "@/lib/db";
import { provisionUser } from "@/lib/provision";
import { audit, clientIp, lookupGeo } from "@/lib/audit";

export type AuthState = { error?: string };

const loginSchema = z.object({
  identifier: z.string().min(1, "Enter username or email."),
  password: z.string().min(1, "Password is required."),
    next: z.string().optional(),
  ip: z.string().optional(),
  ua: z.string().optional(),
});

function safeNext(value: string | undefined) {
  if (!value || !value.startsWith("/")) return "/dashboard";
  return value;
}

export async function loginAction(_: AuthState, formData: FormData): Promise<AuthState> {
  const h = await headers();
  const parsed = loginSchema.safeParse({
    identifier: formData.get("identifier") ?? formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") || undefined,
    ip: clientIp(h),
    ua: h.get("user-agent") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check your credentials." };
  }

  // Sign in with email or username; the credential provider wants the email.
  const raw = parsed.data.identifier.trim().toLowerCase();
  const byEmail = await db.user.findUnique({
    where: { email: raw },
    select: { email: true, suspended: true },
  });
  const match =
    byEmail ??
    (await db.user.findFirst({
      where: { username: { equals: raw, mode: "insensitive" } },
      select: { email: true, suspended: true },
      orderBy: { createdAt: "asc" },
    }));
  const email = match?.email ?? raw;
  const existing = match;
  if (existing?.suspended) {
    return { error: "Account gesperrt — der Betreiber muss dich erst wieder freigeben." };
  }

  try {
    await signIn("credentials", {
      email,
      password: parsed.data.password,
      ip: parsed.data.ip,
      ua: parsed.data.ua,
      redirectTo: safeNext(parsed.data.next),
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Incorrect email or password. Try again." };
    }
    throw error;
  }
  return {};
}

const registerSchema = z
  .object({
    username: z
      .string()
      .min(3, "Username must be at least 3 characters.")
      .max(24, "Username must be 24 characters or fewer.")
      .regex(/^[a-zA-Z0-9_.-]+$/, "Use letters, numbers, dots, dashes or underscores."),
    email: z.string().email("Enter a valid email address."),
    password: z.string().min(8, "Use at least 8 characters."),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, {
    message: "Passwords do not match.",
    path: ["confirm"],
  });

export async function registerAction(_: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = registerSchema.safeParse({
    username: formData.get("username"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  }
  const email = parsed.data.email.toLowerCase();
  const existing = await db.user.findUnique({ where: { email } });
  if (existing) return { error: "An account with this email already exists." };

  const firstUser = (await db.user.count()) === 0;
  if (!firstUser) {
    const cfg = await db.siteConfig.findUnique({ where: { key: "signupOpen" } });
    if (cfg?.value === "false") {
      return { error: "Sign-ups are currently closed by the operator." };
    }
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const h = await headers();
  const ip = clientIp(h);
  const user = await db.user.create({
    data: {
      email,
      username: parsed.data.username,
      passwordHash,
      // First account owns the instance: admin, full data. Everyone else is a masked preview.
      role: firstUser ? "ADMIN" : "USER",
      visibility: firstUser ? "FULL" : "MASKED",
      plan: firstUser ? "Lifetime" : "Free",
    },
  });
  await provisionUser(user.id);
  await audit(user.id, "account.register", { email });
  const event = await db.loginEvent.create({
    data: {
      userId: user.id,
      email,
      ip,
      userAgent: h.get("user-agent"),
      success: true,
    },
  });
  void lookupGeo(ip).then((geo) =>
    db.loginEvent.update({ where: { id: event.id }, data: { geo } }).catch(() => {}),
  );

  try {
    await signIn("credentials", {
      email,
      password: parsed.data.password,
      redirectTo: "/dashboard",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      redirect("/login?registered=1");
    }
    throw error;
  }
  return {};
}

export async function logoutAction() {
  await signOut({ redirectTo: "/login" });
}
