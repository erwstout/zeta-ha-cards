import type { HassEntity } from "home-assistant-js-websocket";

/** The entity ids Home Assistant gives ZETA's sensors. People can rename them, so each card's config can name others. */
export const sensorIds = {
  playing: "sensor.zeta_now_playing",
  cover: "image.zeta_now_playing_cover",
  up_next: "sensor.zeta_up_next",
  backlog: "sensor.zeta_backlog",
  finished: "sensor.zeta_finished_this_year",
  week: "sensor.zeta_played_this_week",
} as const;
export type SensorKey = keyof typeof sensorIds;

/** Other entity ids, by sensor. */
export type EntityConfig = Partial<Record<SensorKey, string>>;

/** ZETA is off, or Home Assistant just started and hasn't heard from it yet. */
export const isAway = (entity: HassEntity) => entity.state === "unavailable" || entity.state === "unknown";

/** Attributes come from outside: only what has the right type is used. */
const number = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : null);
const strings = (value: unknown) => (Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : null);

export interface NowPlaying {
  title: string;
  platforms: string[];
  hours: number | null;
  /** Percent of the time to beat. Null when ZETA doesn't know that time. */
  progress: number | null;
}

/** The game on the Now playing sensor. Null when there is none: ZETA then says "Nothing", with no details. */
export function nowPlaying({ state, attributes }: HassEntity): NowPlaying | null {
  const platforms = strings(attributes.platforms);
  if (!platforms) return null;
  return { title: state, platforms, hours: number(attributes.hours_played), progress: number(attributes.progress) };
}

/** The first game in the queue, or null when it is empty. */
export const upNext = (entity: HassEntity | undefined) => strings(entity?.attributes.games)?.[0] ?? null;
