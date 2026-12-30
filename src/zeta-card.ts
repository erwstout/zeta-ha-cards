import { type CSSResultGroup, css, html, LitElement, type PropertyValues, type TemplateResult, unsafeCSS } from "lit";
import { property, state } from "lit/decorators.js";
import { DISPLAY_FONT } from "./font";
import type { Card, CardConfig, FormField, HomeAssistant } from "./home-assistant";
import { type EntityConfig, isAway, type SensorKey, sensorIds } from "./sensors";

const sensorNames: Record<SensorKey, string> = {
  playing: "Now playing",
  cover: "Now playing cover",
  up_next: "Up next",
  backlog: "Backlog",
  finished: "Finished this year",
  week: "Played this week",
};

export interface ZetaCardConfig extends CardConfig {
  entities?: EntityConfig;
}

/** What ZETA's cards share: finding the sensors, and saying so when they are missing or ZETA is off. */
export abstract class ZetaCard<Config extends ZetaCardConfig> extends LitElement implements Card {
  @property({ attribute: false }) hass?: HomeAssistant;
  @state() protected config?: Config;

  /** The sensors on the card. The first one stands for ZETA: without it there is nothing to show. */
  protected abstract sensors(): readonly [SensorKey, ...SensorKey[]];
  protected abstract renderCard(hass: HomeAssistant): TemplateResult;

  setConfig(config: Config): void {
    const { entities } = config;
    if (entities !== undefined && (entities === null || typeof entities !== "object" || Array.isArray(entities))) {
      throw new Error(`"entities" must list sensors by name, such as "playing: ${sensorIds.playing}"`);
    }
    for (const [key, id] of Object.entries(entities ?? {})) {
      if (!Object.hasOwn(sensorIds, key)) throw new Error(`"${key}" isn't one of ZETA's sensors: ${Object.keys(sensorIds).join(", ")}`);
      if (id && typeof id !== "string") throw new Error(`"entities: ${key}" must be an entity id`);
    }
    this.config = config;
  }

  protected entityId(key: SensorKey): string {
    // The editor leaves an emptied field as "".
    return this.config?.entities?.[key] || sensorIds[key];
  }

  protected entity(key: SensorKey) {
    return this.hass?.states[this.entityId(key)];
  }

  protected formatNumber(value: number): string {
    return value.toLocaleString(this.hass?.locale?.language, { maximumFractionDigits: 1 });
  }

  /** Home Assistant sets `hass` on every change in the house: only draw again for ZETA's. */
  protected override shouldUpdate(changed: PropertyValues<this>): boolean {
    const before = changed.get("hass");
    if (changed.size > 1 || !before || !this.hass) return true;
    const now = this.hass;
    return (
      before.themes?.darkMode !== now.themes?.darkMode ||
      before.locale?.language !== now.locale?.language ||
      this.sensors().some((key) => before.states[this.entityId(key)] !== now.states[this.entityId(key)])
    );
  }

  protected override willUpdate(): void {
    this.toggleAttribute("light", this.hass?.themes?.darkMode === false);
  }

  protected override render() {
    if (!this.hass || !this.config) return html``;
    const [main] = this.sensors();
    const entity = this.entity(main);
    const problem = !entity
      ? this.message("Can’t find ZETA", `Turn on Sensors in ZETA’s Settings. If you renamed ${this.entityId(main)}, pick it in this card’s settings.`)
      : isAway(entity)
        ? this.message("Can’t reach ZETA", "Check that ZETA is running and its sensors are on.")
        : null;
    this.toggleAttribute("message", !!problem);
    return problem ?? this.renderCard(this.hass);
  }

  /** A card with only words: a title and a line under it. */
  protected message(title: string, text: string | null, icon?: TemplateResult): TemplateResult {
    return html`<ha-card class="message">
      ${icon ? html`<div class="disc">${icon}</div>` : null}
      <div>
        <h2>${title}</h2>
        ${text ? html`<p>${text}</p>` : null}
      </div>
    </ha-card>`;
  }

  static override styles: CSSResultGroup = css`
    :host {
      --display: ${unsafeCSS(JSON.stringify(DISPLAY_FONT))}, var(--ha-font-family-body, Roboto), sans-serif;
      --accent: #c8f560;
      --muted: var(--secondary-text-color);
      --track: color-mix(in srgb, var(--primary-text-color) 20%, transparent);
      display: block;
      height: 100%;
    }
    :host([light]) {
      --accent: #465c0c;
    }
    ha-card {
      box-sizing: border-box;
      height: 100%;
      overflow: hidden;
      color: var(--primary-text-color);
      font-size: 14px;
      line-height: 20px;
    }
    h2,
    p {
      margin: 0;
      overflow-wrap: anywhere;
    }
    h2 {
      font: 800 24px / 28px var(--display);
    }
    button {
      margin: 0;
      padding: 0;
      border: 0;
      background: none;
      color: inherit;
      font: inherit;
      text-align: start;
      cursor: pointer;
    }
    button:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }
    .message {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 18px;
    }
    .message p {
      margin-top: 4px;
      color: var(--muted);
    }
    .disc {
      display: grid;
      flex: none;
      place-items: center;
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: var(--track);
      color: var(--muted);
    }

    /* Half a phone wide. Each card's host is the container. */
    @container (width < 300px) {
      .message {
        flex-direction: column;
        align-items: flex-start;
        justify-content: center;
        gap: 8px;
        padding: 12px;
      }
      .message h2 {
        font-size: 20px;
        line-height: 24px;
      }
    }
  `;
}

/** The visual editor's fields for picking renamed sensors, closed at first: most people never need them. */
export function entityFields(keys: readonly SensorKey[]): FormField {
  return {
    name: "entities",
    type: "expandable",
    title: "Renamed sensors",
    schema: keys.map((key) => ({ name: key, selector: { entity: { filter: { domain: sensorIds[key].split(".")[0] } } } })),
  };
}

export const entityLabel = ({ name }: FormField) => (Object.hasOwn(sensorNames, name) ? sensorNames[name as SensorKey] : undefined);
export const entityHelper = ({ name }: FormField) => (Object.hasOwn(sensorIds, name) ? `Only if it isn’t ${sensorIds[name as SensorKey]}` : undefined);
