export const dynamic = "force-dynamic";

/** Auth pages float on plain black — the card is the whole scene. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-black">{children}</div>;
}
