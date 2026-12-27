import Link from "next/link";
import { AuthHeader } from "@/lib/provision";
import { RegisterForm } from "@/components/auth/register-form";
import { isFirstRun } from "@/lib/auth-helpers";

export const metadata = { title: "Create account" };
export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const firstRun = await isFirstRun();
  return (
    <>
      <AuthHeader
        title={firstRun ? "Claim your panel" : "Create your account"}
        description={
          <>
            {firstRun ? "First account becomes the instance owner. " : "Free preview account, live in seconds. "}
            Already registered?{" "}
            <Link href="/login" className="link">
              Sign in
            </Link>
          </>
        }
      />
      <RegisterForm firstRun={firstRun} />
    </>
  );
}
