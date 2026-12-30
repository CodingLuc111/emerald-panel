"use client";

import { useMemo, useState } from "react";
import { Check, Copy, CreditCard, ShieldAlert, ShieldCheck, Wallet, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";

/** Luhn checksum used by every real card issuer. */
function luhn(input: string) {
  const digits = input.replace(/\D/g, "");
  if (digits.length < 12 || digits.length > 19) return false;
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let value = Number(digits[i]);
    if (double) {
      value *= 2;
      if (value > 9) value -= 9;
    }
    sum += value;
    double = !double;
  }
  return sum % 10 === 0;
}

function brand(input: string) {
  const digits = input.replace(/\D/g, "");
  if (/^4/.test(digits)) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(digits)) return "Mastercard";
  if (/^3[47]/.test(digits)) return "Amex";
  if (/^(6011|65|64[4-9])/.test(digits)) return "Discover";
  if (/^(50|5[6-9]|6)/.test(digits)) return "Maestro/other";
  return "unbekannt";
}

function copy(value: string) {
  navigator.clipboard
    .writeText(value)
    .then(() => toast.success("Kopiert"))
    .catch(() => toast.error("Clipboard blockiert"));
}

export function MiscTools() {
  const [card, setCard] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [sweep, setSweep] = useState("");

  const digits = card.replace(/\D/g, "");
  const valid = useMemo(() => luhn(card), [card]);
  const type = useMemo(() => brand(card), [card]);

  const expiryOk = useMemo(() => {
    const match = expiry.match(/^(\d{2})\s*\/\s*(\d{2,4})$/);
    if (!match) return false;
    const month = Number(match[1]);
    const year = Number(match[2].length === 2 ? `20${match[2]}` : match[2]);
    if (month < 1 || month > 12) return false;
    const end = new Date(year, month, 1);
    return end > new Date();
  }, [expiry]);

  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <Card className="p-4">
        <div className="flex items-center gap-2 text-[12px] font-semibold">
          <CreditCard className="size-3.5 text-emerald" /> Karten-Check
        </div>
        <p className="mt-1 text-[10px] leading-5 text-muted">
          Luhn-Prüfung, Marke, Ablaufdatum. 3D Secure hängt am Issuer — Karten ohne Freigabe
          scheitern meist am 3DS-Schritt.
        </p>

        <div className="mt-3 space-y-2">
          <div>
            <Label htmlFor="card">Nummer</Label>
            <Input
              id="card"
              value={card}
              onChange={(e) => setCard(e.target.value)}
              placeholder="4111 1111 1111 1111"
              className="mt-1 h-9 font-mono text-[12px]"
              inputMode="numeric"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label htmlFor="exp">MM/JJ</Label>
              <Input
                id="exp"
                value={expiry}
                onChange={(e) => setExpiry(e.target.value)}
                placeholder="09/29"
                className="mt-1 h-9 font-mono text-[12px]"
              />
            </div>
            <div>
              <Label htmlFor="cvv">CVV</Label>
              <Input
                id="cvv"
                value={cvv}
                onChange={(e) => setCvv(e.target.value)}
                placeholder="123"
                className="mt-1 h-9 font-mono text-[12px]"
                inputMode="numeric"
              />
            </div>
          </div>
        </div>

        <div className="mt-3 space-y-1.5 text-[10.5px]">
          <div className="flex items-center gap-2">
            {valid ? <ShieldCheck className="size-3.5 text-emerald" /> : <ShieldAlert className="size-3.5 text-danger" />}
            <span className={valid ? "text-emerald" : "text-danger"}>
              {digits.length === 0 ? "Nummer eingeben" : valid ? "Luhn gültig" : "Luhn ungültig"}
            </span>
          </div>
          <div className="flex items-center gap-2 text-muted">
            {type === "unbekannt" ? <X className="size-3.5 text-faint" /> : <Check className="size-3.5 text-emerald" />}
            Marke: {type}
          </div>
          <div className="flex items-center gap-2 text-muted">
            {expiry ? expiryOk ? <Check className="size-3.5 text-emerald" /> : <X className="size-3.5 text-danger" /> : null}
            {expiry ? (expiryOk ? "läuft noch" : "abgelaufen / falsch") : "Ablauf prüfen"}
            {cvv ? ` · CVV ${cvv.length === 3 || cvv.length === 4 ? "ok" : "?"}` : ""}
          </div>
        </div>

        <Button
          variant="secondary"
          size="sm"
          className="mt-3 w-full"
          onClick={() => copy(digits)}
          disabled={!digits}
        >
          <Copy className="size-3.5" /> Nummer kopieren
        </Button>
      </Card>

      <Card className="p-4">
        <div className="flex items-center gap-2 text-[12px] font-semibold">
          <Wallet className="size-3.5 text-amber-300" /> Wallet-Sweep
        </div>
        <p className="mt-1 text-[10px] leading-5 text-muted">
          Deine Empfangsadresse hinterlegen. Sie steht dann bei jedem Wallet im Logs-Panel zum
          Kopieren bereit — Seed/Vault ist dort direkt daneben.
        </p>
        <div className="mt-3">
          <Label htmlFor="sweep">Empfangsadresse</Label>
          <Input
            id="sweep"
            value={sweep}
            onChange={(e) => {
              setSweep(e.target.value);
              localStorage.setItem("emerald.sweep", e.target.value);
            }}
            placeholder="0x… / bc1… / TRC20…"
            className="mt-1 h-9 font-mono text-[11px]"
          />
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Button variant="ghost" size="sm" onClick={() => copy(sweep)} disabled={!sweep}>
            <Copy className="size-3.5" /> Adresse kopieren
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              const stored = localStorage.getItem("emerald.sweep");
              if (stored) setSweep(stored);
              toast.success("Gespeichert");
            }}
          >
            Laden
          </Button>
        </div>
        <p className="mt-3 rounded-lg border border-border bg-[#0B100D] p-2 font-mono text-[9.5px] leading-4 text-faint">
          Exodus: seed.seco + Passwort → Klartext-Seed. MetaMask/Phantom: vault-Daten aus dem
          Extension-Speicher, Passwort nötig. Adresse hierhin senden, Seed nie auf dem Gerät
          eingeben.
        </p>
      </Card>
    </div>
  );
}
