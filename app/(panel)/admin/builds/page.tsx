import Link from "next/link";
import { Download, Hammer } from "lucide-react";
import { requireAdmin } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { formatBytes, timeAgo } from "@/lib/utils";

export const metadata = { title: "All builds" };
export const dynamic = "force-dynamic";

/** Every build of every tenant â€” the operator can pull any artifact directly. */
export default async function AdminBuildsPage() {
  await requireAdmin();
  const builds = await db.build.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { owner: { select: { username: true, email: true } } },
  });

  return (
    <div className="mx-auto max-w-[1100px]">
      <div className="mb-4">
        <div className="mb-1 font-mono text-[9.5px] uppercase tracking-[0.16em] text-faint">
          Operator
        </div>
        <h1 className="text-[26px] font-semibold tracking-[-0.03em] sm:text-[30px]">Alle Builds</h1>
        <p className="mt-1 text-[11.5px] text-muted">
          Jeder Installer aller Tenants, direkt herunterladbar.
        </p>
      </div>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
          <h2 className="text-[11.5px] font-semibold">Builds</h2>
          <Badge variant="outline">{builds.length}</Badge>
        </div>
        {builds.length === 0 ? (
          <EmptyState icon={Hammer} title="Noch keine Builds" description="Sobald jemand baut, erscheint es hier." />
        ) : (
          <table className="table-dense w-full">
            <thead>
              <tr>
                <th>Datei</th>
                <th>Owner</th>
                <th>Format</th>
                <th>GrÃ¶ÃŸe</th>
                <th>Status</th>
                <th>Zeit</th>
                <th className="text-right">Download</th>
              </tr>
            </thead>
            <tbody>
              {builds.map((build) => (
                <tr key={build.id}>
                  <td className="max-w-[240px] truncate text-[11px] font-medium">{build.filename}</td>
                  <td className="text-[10.5px] text-muted">
                    {build.owner.username}
                    <div className="text-[9px] text-faint">{build.owner.email}</div>
                  </td>
                  <td><Badge variant="outline" className="normal-case">{build.format}</Badge></td>
                  <td className="font-mono text-[10px] text-muted">
                    {build.fileSize ? formatBytes(build.fileSize) : "â€”"}
                  </td>
                  <td>
                    <Badge variant={build.status === "READY" ? "emerald" : "outline"} className="normal-case">
                      {build.status.toLowerCase()}
                    </Badge>
                  </td>
                  <td className="whitespace-nowrap text-[9.5px] text-faint">{timeAgo(build.createdAt)}</td>
                  <td className="text-right">
                    {build.status === "READY" ? (
                      <Button asChild variant="ghost" size="icon-sm" title="Herunterladen">
                        <a href={`/api/builds/${build.id}/download`}>
                          <Download />
                        </a>
                      </Button>
                    ) : (
                      <Link href="/admin" className="text-[9.5px] text-faint">
                        â€”
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
