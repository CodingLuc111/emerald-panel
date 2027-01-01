import { RegisterForm } from "@/components/auth/login-form";
import { BRAND } from "@/lib/brand";
import { isFirstRun } from "@/lib/auth-helpers";

export const metadata = { title: `${BRAND} - Register` };
export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const firstRun = await isFirstRun();
  return (
    <div className="flex min-h-screen items-center justify-center bg-black px-5 py-14">
      <RegisterForm firstRun={firstRun} />
    </div>
  );
}
