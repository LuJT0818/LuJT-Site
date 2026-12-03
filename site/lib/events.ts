import { prisma } from "./db";

/** 传给客户端的最小结构：日期一律用 YYYY-MM-DD，避免时区把一天挪走 */
export type EventCardData = {
  id: string;
  name: string;
  city: string;
  eventDate: string;
  signupStart: string | null;
  signupEnd: string | null;
  officialUrl: string | null;
  intro: string | null;
  cityIntro: string | null;
  hasPoster: boolean;
};

function day(value: Date | null): string | null {
  return value ? value.toISOString().slice(0, 10) : null;
}

export async function getMarathonData(userId: string | null): Promise<{
  events: EventCardData[];
  followedIds: string[];
}> {
  const [events, follows] = await Promise.all([
    prisma.event.findMany({ orderBy: { eventDate: "asc" } }),
    userId
      ? prisma.eventFollow.findMany({ where: { userId }, select: { eventId: true } })
      : Promise.resolve([] as { eventId: string }[]),
  ]);

  return {
    events: events.map((event) => ({
      id: event.id,
      name: event.name,
      city: event.city,
      eventDate: event.eventDate.toISOString().slice(0, 10),
      signupStart: day(event.signupStart),
      signupEnd: day(event.signupEnd),
      officialUrl: event.officialUrl,
      intro: event.intro,
      cityIntro: event.cityIntro,
      hasPoster: Boolean(event.posterPath),
    })),
    followedIds: follows.map((row) => row.eventId),
  };
}
