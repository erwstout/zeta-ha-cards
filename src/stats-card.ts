import { css, html, type TemplateResult } from "lit";
import { type CardConfig, type ConfigForm, type GridOptions, type HomeAssistant, openDetails, registerCard } from "./home-assistant";
import { isAway, sensorIds } from "./sensors";
import { entityFields, entityHelper, entityLabel, ZetaCard, type ZetaCardConfig } from "./zeta-card";

const TYPE = "zeta-stats-card";

const stats = { backlog: "in your backlog", finished: "finished this year", week: "played this week" } as const;
type Stat = keyof typeof stats;
const allStats = Object.keys(stats) as [Stat, ...Stat[]];
const isStat = (value: unknown): value is Stat => typeof value === "string" && Object.hasOwn(stats, value);

interface Config extends ZetaCardConfig {
  /** What to show. The first one is shown large. Left out or empty: all three. */
  stats?: Stat[];
}

/** Your backlog in numbers. Each one opens its history. */
export class StatsCard extends ZetaCard<Config> {
  protected sensors(): readonly [Stat, ...Stat[]] {
    const [first, ...rest] = this.config?.stats ?? [];
    return first ? [first, ...rest] : allStats;
  }

  /** One that's missing is a dash. */
  protected mainSensors() {
    return this.sensors();
  }

  static getStubConfig() {
    return {};
  }

  static getConfigForm(): ConfigForm {
    return {
      schema: [
        {
          name: "stats",
          selector: { select: { multiple: true, mode: "list", options: allStats.map((value) => ({ value, label: entityLabel({ name: value }) })) } },
        },
        entityFields(allStats),
      ],
      computeLabel: (field) => (field.name === "stats" ? "Show" : entityLabel(field)),
      computeHelper: (field) => (field.name === "stats" ? "The first one you pick is shown large. None picked: all three." : entityHelper(field)),
    };
  }

  override setConfig(config: Config): void {
    const picked: unknown = config.stats ?? [];
    if (!Array.isArray(picked) || !picked.every(isStat)) throw new Error(`"stats" must be a list of: ${allStats.join(", ")}`);
    super.setConfig(config);
  }

  getCardSize(): number {
    return this.sensors().length > 1 ? 3 : 2;
  }

  getGridOptions(): GridOptions {
    return { columns: this.sensors().length > 1 ? 12 : 6, min_columns: 6 };
  }

  protected renderCard(_hass: HomeAssistant) {
    const [first, ...rest] = this.sensors();
    return html`<ha-card>
      <div class="stats ${rest.length ? "" : "one"}">
        ${this.renderStat(first, "big")} ${rest.length ? html`<div class="rest">${rest.map((stat) => this.renderStat(stat))}</div>` : null}
      </div>
    </ha-card>`;
  }

  private renderStat(stat: Stat, size: "big" | "" = ""): TemplateResult {
    const { value, unit } = this.value(stat);
    // About how many digits wide it is. The large number's unit is half their size.
    const digits = value.length + (unit ? (unit.length + 1) / (size === "big" ? 2 : 1) : 0);
    return html`<button class=${size} @click=${() => openDetails(this, this.entityId(stat))}>
      <span class="number" style="--digits: ${digits}">${value}${unit ? html`<span class="unit"> ${unit}</span>` : null}</span> <span class="what">${stats[stat]}</span>
    </button>`;
  }

  private value(stat: Stat): { value: string; unit: string } {
    const entity = this.entity(stat);
    const value = entity && !isAway(entity) ? Number(entity.state) : Number.NaN;
    if (Number.isNaN(value)) return { value: "–", unit: "" };
    // People can have Home Assistant show the hours in another unit.
    const unit: unknown = stat === "week" ? entity?.attributes.unit_of_measurement : null;
    return { value: this.formatNumber(value), unit: typeof unit === "string" ? unit : "" };
  }

  static override styles = [
    ZetaCard.styles,
    css`
      :host {
        container-type: inline-size;
      }
      .stats {
        display: grid;
        grid-template-columns: minmax(max-content, 2fr) minmax(0, 3fr);
        align-items: center;
        gap: 18px;
        box-sizing: border-box;
        height: 100%;
        padding: 16px 18px;
      }
      .one {
        grid-template-columns: 1fr;
        padding: 14px 16px;
      }
      .rest {
        display: grid;
        gap: 12px;
        padding-inline-start: 18px;
        border-inline-start: 1px solid var(--divider-color);
      }
      button {
        display: block;
        border-radius: 6px;
      }
      span {
        display: block;
      }
      .number {
        font: 800 28px / 32px var(--display);
        white-space: nowrap;
      }
      .big .number {
        /* As large as fits: a digit is about 0.6 of the font size wide. */
        --largest: 76px;
        --room: 38cqw;
        color: var(--accent);
        font-size: min(var(--largest), var(--room) / (var(--digits) * 0.6));
        line-height: 0.9;
        letter-spacing: -0.03em;
      }
      .one .big .number {
        --largest: 52px;
        --room: calc(100cqw - 34px);
        line-height: 0.96;
      }
      .number .unit {
        display: inline;
      }
      .big .unit {
        font-size: 0.5em;
        line-height: 0;
        letter-spacing: 0;
      }
      .what {
        color: var(--muted);
        line-height: 18px;
      }
      .big .what {
        margin-top: 4px;
      }

      /* Half a phone wide: one under the other. */
      @container (width < 300px) {
        .stats:not(.one) {
          grid-template-columns: 1fr;
          gap: 12px;
          padding: 14px 16px;
        }
        .stats:not(.one) .number {
          --room: calc(100cqw - 34px);
        }
        .rest .number {
          font-size: min(28px, var(--room) / (var(--digits) * 0.6));
        }
        .rest {
          padding: 12px 0 0;
          border-inline-start: 0;
          border-top: 1px solid var(--divider-color);
        }
      }
    `,
  ];
}

const config: CardConfig = { type: `custom:${TYPE}` };
registerCard(StatsCard, {
  type: TYPE,
  name: "ZETA: Backlog stats",
  description: "Games in your backlog, finished this year, and hours played this week.",
  preview: true,
  documentationURL: "https://github.com/erwstout/zeta-ha-cards#backlog-stats",
  getEntitySuggestion: (_hass, id) => (allStats.some((stat) => sensorIds[stat] === id) ? { config } : null),
});
