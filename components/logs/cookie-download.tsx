"use client";

import { useState } from "react";
import { Check, Clipboard, Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cookiesToNetscape, type CookieLike } from "@/lib/cookie-format";

export function CookieDownload({
  cookies,
  host,
  compact,
}: {
  cookies: CookieLike[];
  host: string;
  compact?: boolean;
}) {
  const [done, setDone] = useState(false);

  function download() {
    const blob = new Blob([cookiesToNetscape(cookies, host)], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${host}-cookies.txt`;
    a.click();
    URL.revokeObjectURL(url);
    setDone(true);
    setTimeout(() => setDone(false), 1600);
    toast.success(`${cookies.length} cookies exported`);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(cookiesToNetscape(cookies, host));
      toast.success("Cookie jar copied");
    } catch {
      toast.error("Clipboard access blocked");
    }
  }

  if (compact) {
    return (
      <div className="flex gap-1">
        <Button variant="ghost" size="icon-sm" onClick={download} aria-label="Download cookie jar" title="Download cookies">
          {done ? <Check className="text-emerald" /> : <Download />}
        </Button>
        <Button variant="ghost" size="icon-sm" onClick={copy} aria-label="Copy cookie jar" title="Copy cookies">
          <Clipboard />
        </Button>
      </div>
    );
  }

  return (
    <div className="flex gap-1.5">
      <Button variant="secondary" size="sm" onClick={download}>
        {done ? <Check className="text-emerald" /> : <Download />} Download cookies
      </Button>
      <Button variant="ghost" size="sm" onClick={copy}>
        <Clipboard /> Copy jar
      </Button>
    </div>
  );
}
