import type { HassEntity } from "home-assistant-js-websocket";
import { afterEach, describe, expect, test } from "vitest";
import type { CardConfig, HomeAssistant } from "./home-assistant";
import { NowPlayingCard } from "./now-playing-card";
import { sensorIds } from "./sensors";
import { StatsCard } from "./stats-card";

const entity = (state: string, attributes: HassEntity["attributes"] = {}): HassEntity => ({
  entity_id: "",
  state,
  attributes,
  last_changed: "",
  last_updated: "",
  context: { id: "", user_id: null, parent_id: null },
});

const cover = (state = "2026-12-30T19:00:00") => entity(state, { entity_picture: "/api/image_proxy/image.zeta_now_playing_cover?token=abc" });

/** What ZETA's sensors say, as Home Assistant has it. */
const states = {
  [sensorIds.playing]: entity("0 A.D.", { platforms: ["PC"], hours_played: 22.4, progress: 62, also_playing: [] }),
  [sensorIds.cover]: cover(),
  [sensorIds.up_next]: entity("Endless Sky", { games: ["Endless Sky"] }),
  [sensorIds.backlog]: entity("1042", { unit_of_measurement: "games" }),
  [sensorIds.finished]: entity("11", { unit_of_measurement: "games" }),
  [sensorIds.week]: entity("6.5", { unit_of_measurement: "h" }),
};
const hassWith = (changes: Record<string, HassEntity> = {}, more: Partial<HomeAssistant> = {}): HomeAssistant => ({
  states: { ...states, ...changes },
  locale: { language: "en" },
  ...more,
});

type AnyCard = NowPlayingCard | StatsCard;
async function show(card: AnyCard, hass = hassWith(), config: object = {}) {
  card.setConfig({ type: "custom:test", ...config } as CardConfig);
  card.hass = hass;
  document.body.append(card);
  await card.updateComplete;
  return card;
}
const text = (card: AnyCard) => card.shadowRoot?.querySelector("ha-card")?.textContent?.replace(/\s+/g, " ").trim();
const find = (card: AnyCard, selector: string) => card.shadowRoot?.querySelector<HTMLElement>(selector);
const detailsAsked = (card: AnyCard) => {
  const asked: string[] = [];
  card.addEventListener("hass-more-info", (e) => asked.push((e as CustomEvent<{ entityId: string }>).detail.entityId));
  return asked;
};

afterEach(() => document.body.replaceChildren());

test("both cards are offered under Add card, and for ZETA's sensors only", () => {
  const listings = window.customCards ?? [];
  expect(listings.map((c) => c.type)).toEqual(["zeta-now-playing-card", "zeta-stats-card"]);
  const offered = (id: string) => listings.flatMap((c) => c.getEntitySuggestion?.(hassWith(), id)?.config.type ?? []);
  expect(offered(sensorIds.playing)).toEqual(["custom:zeta-now-playing-card"]);
  expect(offered(sensorIds.week)).toEqual(["custom:zeta-stats-card"]);
  expect(offered("sensor.other")).toEqual([]);
});

describe.each([
  ["Now playing", () => new NowPlayingCard(), sensorIds.playing],
  ["Stats", () => new StatsCard(), sensorIds.backlog],
])("%s", (_name, make, main) => {
  test("says when ZETA is off, or was never there", async () => {
    for (const state of ["unavailable", "unknown"]) {
      expect(text(await show(make(), hassWith({ [main]: entity(state) })))).toContain("Can’t reach ZETA");
    }
    expect(text(await show(make(), { states: {} }))).toContain("Can’t find ZETA");
  });

  test("draws again only for its own sensors and the user's settings", async () => {
    const card = await show(make());
    const drawn = () => card.updateComplete.then(() => card.shadowRoot?.querySelector("ha-card")?.textContent);
    const before = await drawn();
    card.hass = hassWith({ "light.kitchen": entity("on") });
    expect(await drawn()).toBe(before);
    card.hass = hassWith({ [main]: entity("unavailable") });
    expect(await drawn()).not.toBe(before);
    card.hass = hassWith({}, { themes: { darkMode: false } });
    await drawn();
    expect(card.hasAttribute("light")).toBe(true);
    card.hass = hassWith({}, { themes: { darkMode: true } });
    await drawn();
    expect(card.hasAttribute("light")).toBe(false);
  });

  test("finds renamed sensors, and refuses a config it can't read", async () => {
    const [key] = Object.entries(sensorIds).find(([, id]) => id === main)!;
    const renamed: HomeAssistant["states"] = { ...hassWith().states, "sensor.mine": states[main]! };
    delete renamed[main];
    expect(text(await show(make(), { states: renamed }))).toContain("Can’t find ZETA");
    expect(text(await show(make(), { states: renamed }, { entities: { [key]: "sensor.mine" } }))).not.toContain("Can’t find ZETA");
    // The editor leaves an emptied field as "".
    expect(text(await show(make(), hassWith(), { entities: { [key]: "" } }))).not.toContain("Can’t find ZETA");
    for (const entities of [null, "sensor.mine", ["sensor.mine"], { nope: "sensor.mine" }, { [key]: 5 }]) {
      expect(() => make().setConfig({ type: "custom:test", entities } as unknown as CardConfig)).toThrow();
    }
  });
});

describe("Now playing", () => {
  test("shows the game, its cover and how far it is, and opens its details", async () => {
    const card = await show(new NowPlayingCard());
    expect(text(card)).toBe("Now playing 0 A.D. 22.4 h on PC 62% of time to beat");
    expect(find(card, "img")?.getAttribute("src")).toBe("/api/image_proxy/image.zeta_now_playing_cover?token=abc&state=2026-12-30T19%3A00%3A00");
    expect(find(card, "[role=progressbar]")?.getAttribute("aria-valuenow")).toBe("62");
    const asked = detailsAsked(card);
    find(card, "button")?.click();
    expect(asked).toEqual([sensorIds.playing]);
  });

  test.each([
    [{ platforms: [] }, "Now playing Hades"],
    [{ platforms: ["PC", "Switch"] }, "Now playing Hades PC, Switch"],
    [{ platforms: [], hours_played: 1234.5 }, "Now playing Hades 1,234.5 h"],
    [{ platforms: ["PC"], hours_played: 0 }, "Now playing Hades PC"],
  ])("leaves out what ZETA doesn't know: %j", async (attributes, expected) => {
    const card = await show(new NowPlayingCard(), hassWith({ [sensorIds.playing]: entity("Hades", attributes) }));
    expect(text(card)).toBe(expected);
    expect(find(card, "[role=progressbar]")).toBeNull();
  });

  test("shows a gamepad without a cover, or when it doesn't load, until the next one", async () => {
    expect(find(await show(new NowPlayingCard(), hassWith({ [sensorIds.cover]: entity("unavailable") })), ".no-cover")).not.toBeNull();
    const card = await show(new NowPlayingCard());
    find(card, "img")?.dispatchEvent(new Event("error"));
    await card.updateComplete;
    expect(find(card, ".no-cover")).not.toBeNull();
    card.hass = hassWith({ [sensorIds.cover]: cover("2026-12-30T20:00:00") });
    await card.updateComplete;
    expect(find(card, "img")).not.toBeNull();
  });

  test("with nothing playing, names the next game if there is one", async () => {
    const nothing = { [sensorIds.playing]: entity("Nothing") };
    expect(text(await show(new NowPlayingCard(), hassWith(nothing)))).toBe("Nothing playing Up next: Endless Sky");
    expect(text(await show(new NowPlayingCard(), hassWith({ ...nothing, [sensorIds.up_next]: entity("Nothing") })))).toBe("Nothing playing");
    // A game can have that name.
    expect(text(await show(new NowPlayingCard(), hassWith({ [sensorIds.playing]: entity("Nothing", { platforms: [] }) })))).toBe("Now playing Nothing");
  });

  test("starts low when compact", () => {
    const card = new NowPlayingCard();
    card.setConfig({ type: "custom:test" });
    expect(card.getGridOptions().rows).toBe(7);
    card.setConfig({ type: "custom:test", compact: true });
    expect(card.getGridOptions().rows).toBe(3);
    expect(() => card.setConfig({ type: "custom:test", compact: "yes" } as unknown as CardConfig)).toThrow("compact");
  });
});

describe("Stats", () => {
  test("shows all three, each opening its own history", async () => {
    const card = await show(new StatsCard());
    expect(text(card)).toBe("1,042 in your backlog 11 finished this year 6.5 h played this week");
    const asked = detailsAsked(card);
    for (const button of card.shadowRoot?.querySelectorAll("button") ?? []) button.click();
    expect(asked).toEqual([sensorIds.backlog, sensorIds.finished, sensorIds.week]);
  });

  test("shows the ones picked, the first one large, and takes half the width for one", async () => {
    const two = await show(new StatsCard(), hassWith(), { stats: ["week", "backlog"] });
    expect(text(two)).toBe("6.5 h played this week 1,042 in your backlog");
    expect(find(two, ".big")?.textContent).toContain("played this week");
    expect(two.getGridOptions().columns).toBe(12);
    const one = await show(new StatsCard(), hassWith(), { stats: ["finished"] });
    expect(text(one)).toBe("11 finished this year");
    expect(one.getGridOptions().columns).toBe(6);
    // The editor leaves an empty list.
    expect(text(await show(new StatsCard(), hassWith(), { stats: [] }))).toContain("in your backlog");
    for (const stats of ["backlog", ["nope"], [1]]) expect(() => new StatsCard().setConfig({ type: "custom:test", stats } as never)).toThrow("stats");
  });

  test("keeps the others when one sensor is gone", async () => {
    expect(text(await show(new StatsCard(), hassWith({ [sensorIds.week]: entity("unavailable") })))).toBe(
      "1,042 in your backlog 11 finished this year – played this week",
    );
  });
});
