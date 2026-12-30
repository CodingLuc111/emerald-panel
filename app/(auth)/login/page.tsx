import Link from "next/link";
import { headers } from "next/headers";
import { ShieldCheck } from "lucide-react";
import { AuthHeader } from "@/lib/provision";
import { LoginForm } from "@/components/auth/login-form";
import { clientIp } from "@/lib/audit";

export const metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reason?: string; registered?: string }>;
}) {
  const params = await searchParams;
  const ip = clientIp(await headers());
  return (
    <>
      <AuthHeader
        title="Welcome back"
        description={
          <>
            Sign in to the control panel. New here?{" "}
            <Link href="/register" className="link">
              Create an account
            </Link>
          </>
        }
      />
      {params.reason === "session-invalidated" ? (
        <div className="mb-4 rounded-input border border-amber-400/25 bg-amber-400/[0.07] px-3 py-2.5 text-[11.5px] leading-5 text-amber-200">
          Your session was invalidated. Sign in again to continue where you left off.
        </div>
      ) : null}
      {params.registered ? (
        <div className="mb-4 rounded-input border border-emerald/25 bg-emerald/[0.07] px-3 py-2.5 text-[11.5px] leading-5 text-emerald">
          Account created. Sign in to open your panel.
        </div>
      ) : null}
      <LoginForm next={params.next} hint={process.env.ADMIN_HINT} />
      <div className="mt-6 flex items-center justify-between rounded-lg border border-border bg-[#0C110E] px-3 py-2 text-[9.5px] text-faint">
        <span className="flex items-center gap-1.5"><ShieldCheck className="size-3 text-emerald" /> Sign-in IP logged</span>
        <span className="font-mono">{ip}</span>
      </div>
      <p className="mt-4 text-center text-[10px] leading-4 text-faint">
        Protected by Auth.js · HttpOnly session cookie · version-stamped invalidation
      </p>
    </>
  );
}
