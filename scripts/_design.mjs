import { readFile, writeFile } from "node:fs/promises";

const file = "app/(panel)/dashboard/page.tsx";
let t = await readFile(file, "utf8");

// Header block: drop the absolute glow layers, keep a plain bar.
t = t.replace(
  `        <div className="pointer-events-none absolute inset-0 hero-glow opacity-80" />
        <div className="pointer-events-none absolute -right-16 -top-20 size-[280px] rounded-full bg-emerald/[0.10] blur-[70px]" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">`,
  `        <div className="flex flex-wrap items-center justify-between gap-4">`,
);

t = t.replace(
  '<Button asChild variant="primary" size="sm" className="h-9 rounded-full px-4">',
  '<Button asChild variant="primary" size="sm" className="h-8 px-3.5">',
);

t = t.replace(
  '<div className="mb-1.5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald">',
  '<div className="mb-1 flex items-center gap-2 font-mono text-[9.5px] uppercase tracking-[0.16em] text-faint">',
);

// KPI cards: tighter, mono numbers.
t = t.replace(
  `<Card key={kpi.label} className="relative overflow-hidden p-5">
            <span className={cn("absolute inset-x-0 top-0 h-[2px]", kpi.tone)} />
            <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-faint">
              {kpi.label}
            </div>
            <div className="mt-3 truncate text-[32px] font-bold leading-none tracking-[-0.02em]">
              {kpi.value}
            </div>
            <div className="mt-3 text-[10.5px] text-muted">{kpi.foot}</div>
          </Card>`,
  `<Card key={kpi.label} className="px-4 py-3">
            <div className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-faint">
              <span className={cn("size-1.5 rounded-full", kpi.tone)} /> {kpi.label}
            </div>
            <div className="mt-2 truncate font-mono text-[24px] font-semibold leading-none tabular-nums">
              {kpi.value}
            </div>
            <div className="mt-2 text-[10px] text-faint">{kpi.foot}</div>
          </Card>`,
);

await writeFile(file, t);
console.log("ok");
