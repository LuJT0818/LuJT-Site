/**
 * 示例数据。注意：这里的事件、时间线、想法都是占位内容，正式使用前请替换成你自己的。
 * 口令哈希格式与 lib/password.ts 保持一致（scrypt$salt$hash）。
 */
import { PrismaClient } from "@prisma/client";
import { randomBytes, scrypt as scryptCb } from "node:crypto";
import { readFileSync } from "node:fs";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb);

// 手动读 .env，避免为了一个脚本多装一个 dotenv
const envUrl = new URL("../.env", import.meta.url);
for (const line of readFileSync(envUrl, "utf8").split("\n")) {
  const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"\n]*)"?\s*$/);
  if (match && !process.env[match[1]]) process.env[match[1]] = match[2];
}

const prisma = new PrismaClient();

async function hash(password) {
  const salt = randomBytes(16);
  const derived = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${derived.toString("hex")}`;
}

const ownerEmail = (process.env.OWNER_EMAIL || "owner@local").toLowerCase();
const ownerPassword = process.env.OWNER_PASSWORD || "change-me-please";

async function main() {
  const owner = await prisma.user.upsert({
    where: { email: ownerEmail },
    update: { role: "OWNER" },
    create: {
      email: ownerEmail,
      name: "站主",
      role: "OWNER",
      passwordHash: await hash(ownerPassword),
    },
  });

  const guest = await prisma.user.upsert({
    where: { email: "guest@local" },
    update: {},
    create: {
      email: "guest@local",
      name: "朋友",
      role: "GUEST",
      passwordHash: await hash("guest-password"),
    },
  });

  // 只给"朋友"开放兴趣爱好这一栏，用来演示栏目级授权
  await prisma.grant.upsert({
    where: { userId_section: { userId: guest.id, section: "interests" } },
    update: {},
    create: { userId: guest.id, section: "interests", note: "示例授权" },
  });

  if ((await prisma.thought.count()) === 0) {
    await prisma.thought.createMany({
      data: [
        {
          kind: "SPARK",
          title: "地铁上的一句",
          body: "如果把每天说过的话按信息量排个序，最没用的那些大概占了八成，可正是它们让一天显得不那么空。",
        },
        {
          kind: "SPARK",
          title: "跑步的时候",
          body: "跑步的时候脑子最安静。可能因为身体把带宽都占满了，剩下那点算力只够数呼吸。",
        },
        {
          kind: "WORLDVIEW",
          title: "什么叫值得做",
          body: "我对值得做的事的判断越来越简单：做完之后，我是否更愿意再重复一次。如果不愿意，那大概只是应该做，而不是值得做。",
        },
        {
          kind: "WORLDVIEW",
          title: "没反馈的时候",
          body: "人和人的差别，很多时候不在能力，而在没有反馈的时候还愿不愿意继续做同一件事。这一点我花了很久才承认。",
        },
      ],
    });
  }

  if ((await prisma.timelineItem.count()) === 0) {
    await prisma.timelineItem.createMany({
      data: [
        {
          date: new Date("2018-09-16"),
          title: "第一次跑完半程马拉松",
          body: "赛前只跑过十公里，最后三公里是走完的。但那天之后就一直跑下来了。",
        },
        {
          date: new Date("2021-06-05"),
          title: "写下第一份真正在用的脚本",
          body: "为了少点几百次鼠标写的小工具，后来发现写工具这件事本身比省下的时间更有意思。",
        },
        {
          date: new Date("2024-11-02"),
          title: "第一次看 chilichill 的现场",
          body: "站在第三排，返场加了两首。散场以后在外面站了很久才走。",
        },
      ],
    });
  }

  if ((await prisma.event.count()) === 0) {
    await prisma.event.createMany({
      data: [
        {
          name: "无锡马拉松",
          city: "无锡",
          eventDate: new Date("2026-03-22"),
          signupStart: new Date("2025-12-10"),
          signupEnd: new Date("2026-01-05"),
          officialUrl: "https://example.com/wuxi",
          intro: "沿太湖跑，赛道平，适合出成绩。前半程风大，注意跟住集团。",
          cityIntro: "太湖边上的城市，赛前一天可以去鼋头渚走走。三月气温偏低，起跑时大约十度。",
        },
        {
          name: "武汉马拉松",
          city: "武汉",
          eventDate: new Date("2026-04-12"),
          signupStart: new Date("2026-01-15"),
          signupEnd: new Date("2026-02-20"),
          officialUrl: "https://example.com/wuhan",
          intro: "过江、过桥、过湖，赛道起伏比较大，后半程要留力。",
          cityIntro: "四月樱花基本过了，但江边的风正好。补给点密度高，不用自己背太多。",
        },
        {
          name: "上海马拉松",
          city: "上海",
          eventDate: new Date("2026-11-08"),
          signupStart: new Date("2026-07-01"),
          signupEnd: new Date("2026-08-15"),
          officialUrl: "https://example.com/shanghai",
          intro: "从外滩出发，路线熟悉，观众多，最后几公里很吵但很有用。",
          cityIntro: "十一月是上海最舒服的时候。赛道基本没有大坡，唯一要小心的是起跑区的拥挤。",
        },
      ],
    });
  }

  if ((await prisma.performance.count()) === 0) {
    await prisma.performance.create({
      data: {
        band: "chilichill",
        date: new Date("2026-05-17"),
        city: "上海",
        venue: "待定",
        notes: "示例记录，照片等上传功能做好后补。",
      },
    });
  }

  console.log("已就绪：");
  console.log(`  站主  ${owner.email}  /  ${ownerPassword}`);
  console.log("  访客  guest@local  /  guest-password  （只授权了「兴趣爱好」）");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
