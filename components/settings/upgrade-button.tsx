"use client";

import { useTransition } from "react";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { requestUpgradeAction } from "@/app/(panel)/settings/account/upgrade";

export function UpgradeButton({ masked }: { masked: boolean }) {
  const [pending, start] = useTransition();
  if (!masked) return null;
  return (
    <Button
      variant="primary"
      size="sm"
      className="mt-3 w-full"
      loading={pending}
      onClick={() =>
        start(async () => {
          await requestUpgradeAction();
          toast.success("Upgrade requested — an admin reviews it shortly");
        })
      }
    >
      <Sparkles /> Request operator access
    </Button>
  );
}
