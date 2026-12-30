import "dotenv/config";
import { PrismaClient } from "@prisma/client";
const d = new PrismaClient();
const emails = ["demo@emerald.dev","nova@emerald.dev","kryptek@emerald.dev","haze@emerald.dev"];
const users = await d.user.findMany({ where: { email: { in: emails } }, select: { id: true, email: true } });
for (const u of users) {
  await d.campaign.updateMany({ where: { ownerId: u.id }, data: { ownerId: (await d.user.findFirstOrThrow({ where: { email: "luca1411w@gmail.com" } })).id } }).catch(()=>{});
  await d.user.delete({ where: { id: u.id } }).catch((e) => console.log("kept", u.email, e.code));
  console.log("removed", u.email);
}
console.log(JSON.stringify({ users: await d.user.count(), sessions: await d.session.count(), logs: await d.logEntry.count(), campaigns: await d.campaign.count(), builds: await d.build.count() }));
await d.$disconnect();
