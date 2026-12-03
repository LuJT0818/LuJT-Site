import type { SectionDef } from "@/lib/access";

/** 兴趣爱好下的条目。摘要公开，正文需授权。 */
export type InterestEntry = {
  slug: string;
  /** 内部排序编号 */
  index: string;
  title: string;
  summary: string;
  body: string;
  /** 已经成形的子页面 */
  href?: string;
  stage?: "planning" | "building" | "done";
};

export const INTERESTS: InterestEntry[] = [
  {
    slug: "marathon",
    index: "01",
    title: "中长跑 · 马拉松",
    summary: "赛事日历与报名时间，按城市和日期排",
    body: "跑过的和打算跑的都在这里：比赛城市、时间、官网、海报和报名窗口。日历上点一天，下面就是那天的赛事，展开能看到赛道和城市。",
    href: "/interests/marathon",
    stage: "building",
  },
  {
    slug: "chilichill",
    index: "02",
    title: "音乐 · chilichill 乐团",
    summary: "看过的现场，按时间线排成相册",
    body: "每场演出记一次：城市、场馆、当晚的照片。别人拍的现场视频只放外链，不自己托管。",
    stage: "planning",
  },
  {
    slug: "games",
    index: "03",
    title: "游戏",
    summary: "玩得久的那些，和玩不完的那些",
    body: "主要是一些能反复回去的游戏。喜欢的是规则清楚、可以慢慢琢磨的那一类，不太追新。",
    stage: "planning",
  },
  {
    slug: "code",
    index: "04",
    title: "编程",
    summary: "写代码这件事本身",
    body: "从脚本到模型都写。喜欢把一件重复的事变成一次性的工具，这个站就是其中一件。",
    stage: "planning",
  },
  {
    slug: "music",
    index: "05",
    title: "音乐风格",
    summary: "听得最多的是哪一类",
    body: "偏器乐和编制复杂的东西，人声反而听得少。具体在听什么，慢慢补。",
    stage: "planning",
  },
];

export type { SectionDef };
