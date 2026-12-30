import Link from "next/link";
import { Check, Sparkles, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { BRAND } from "@/lib/brand";

export const metadata = { title: "Pricing" };

const TIERS = [
  {
    name: "Free",
    price: "0 €",
    note: "dauerhaft",
    highlight: false,
    features: [
      "Installer + Tuning-Panel",
      "5 Cookies pro Client",
      "Remote: Dateien, Shell, Screen",
      "1 Build gleichzeitig",
    ],
    cta: "Konto anlegen",
    href: "/register",
  },
  {
    name: "Pro",
    price: "9 €",
    note: "einmalig",
    highlight: true,
    features: [
      "Alles aus Free",
      "Komplettes Cookie-Archiv",
      "Passwörter, Karten, Autofills",
      "Unbegrenzte Builds & Kampagnen",
      "Discord-Tokens + Checker",
    ],
    cta: "Pro freischalten",
    href: "/register",
  },
  {
    name: "Lifetime",
    price: "49 €",
    note: "einmalig, alles",
    highlight: false,
    features: [
      "Alles aus Pro",
      "Wallet-Vaults & Seeds",
      "Discord-Tool (Join, Boost, DM)",
      "Eigene Landing-Domains",
      "Priorität bei Fragen",
    ],
    cta: "Lifetime holen",
    href: "/register",
  },
];

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
      <div className="text-center">
        <Badge variant="emerald" className="gap-1">
          <Sparkles className="size-2.5" /> {BRAND}
        </Badge>
        <h1 className="mt-4 text-[34px] font-bold tracking-[-0.04em] sm:text-[44px]">
          Einmal zahlen, dauerhaft grabbern.
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-[12.5px] leading-6 text-muted">
          Der Installer ist immer gratis. Pläne schalten das volle Archiv frei — keine Abos, keine
          Limits pro Monat.
        </p>
      </div>

      <div className="mt-9 grid gap-3 sm:grid-cols-3">
        {TIERS.map((tier) => (
          <Card
            key={tier.name}
            className={tier.highlight ? "relative border-emerald/40 p-5" : "p-5"}
          >
            {tier.highlight ? (
              <span className="absolute -top-2.5 left-4 rounded-full bg-emerald px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#04120C]">
                Beliebt
              </span>
            ) : null}
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-faint">
              {tier.name}
            </div>
            <div className="mt-2 flex items-end gap-1.5">
              <span className="text-[30px] font-bold leading-none">{tier.price}</span>
              <span className="pb-0.5 text-[10px] text-faint">{tier.note}</span>
            </div>
            <ul className="mt-4 space-y-1.5">
              {tier.features.map((feature) => (
                <li key={feature} className="flex items-start gap-2 text-[10.5px] leading-4 text-muted">
                  <Check className="mt-0.5 size-3 shrink-0 text-emerald" /> {feature}
                </li>
              ))}
            </ul>
            <Button
              asChild
              variant={tier.highlight ? "primary" : "secondary"}
              size="sm"
              className="mt-5 w-full"
            >
              <Link href={tier.href}>
                <Zap className="size-3.5" /> {tier.cta}
              </Link>
            </Button>
          </Card>
        ))}
      </div>

      <p className="mt-6 text-center text-[10px] text-faint">
        Freischaltung erfolgt manuell nach Zahlungseingang — einfach im Panel unter Account
        anfragen.{" "}
        <Link href="/" className="text-emerald hover:underline">
          zurück zur Startseite
        </Link>
      </p>
    </div>
  );
}
