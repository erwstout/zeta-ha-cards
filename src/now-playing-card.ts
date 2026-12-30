import { css, html, nothing, svg } from "lit";
import { state } from "lit/decorators.js";
import { type CardConfig, type ConfigForm, type GridOptions, type HomeAssistant, openDetails, registerCard } from "./home-assistant";
import { isAway, type NowPlaying, nowPlaying, sensorIds, upNext } from "./sensors";
import { entityFields, entityHelper, entityLabel, ZetaCard, type ZetaCardConfig } from "./zeta-card";

const TYPE = "zeta-now-playing-card";

interface Config extends ZetaCardConfig {
  /** Start small: the cover beside the text. In a sections dashboard, resizing the card does the same. */
  compact?: boolean;
}

/** Longer titles than this are set smaller. */
const LONG_TITLE = 22;
/** Pixels. Four rows of a sections dashboard are lower, five are higher. */
const LOW = 280;

const gamepad = (
  size: number,
) => svg`<svg aria-hidden="true" width=${size} height=${size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <path d="M7 7h10a5 5 0 0 1 5 5l-.6 4a2.6 2.6 0 0 1-4.6 1L15 15H9l-1.8 2a2.6 2.6 0 0 1-4.6-1L2 12a5 5 0 0 1 5-5z"></path>
  <path d="M8 9.5v3M6.5 11h3M16 10v.01M18 12v.01"></path>
</svg>`;

/**
 * The game you're playing. With room, its cover fills the card; in a low, wide
 * one the cover sits beside the text. Only its size decides, so it follows
 * Home Assistant's resizing.
 */
export class NowPlayingCard extends ZetaCard<Config> {
  /** A cover that didn't load, until there is another. */
  @state() private broken = "";

  /**
   * Marks a low card. Not a container query: Chrome answers those with a height
   * of 0 where the dashboard sets none and contain-intrinsic-height does.
   */
  private readonly sizes = new ResizeObserver(() => this.toggleAttribute("low", this.offsetHeight < LOW));

  override connectedCallback(): void {
    super.connectedCallback();
    this.sizes.observe(this);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.sizes.disconnect();
  }

  protected sensors() {
    return ["playing", "cover", "up_next"] as const;
  }

  protected mainSensors() {
    return ["playing"] as const;
  }

  static getStubConfig() {
    return {};
  }

  static getConfigForm(): ConfigForm {
    return {
      schema: [{ name: "compact", selector: { boolean: {} } }, entityFields(["playing", "cover", "up_next"])],
      computeLabel: (field) => (field.name === "compact" ? "Compact" : entityLabel(field)),
      computeHelper: (field) =>
        field.name === "compact" ? "Starts small, with the cover beside the text. In a sections dashboard you can also resize the card." : entityHelper(field),
    };
  }

  override setConfig(config: Config): void {
    if (config.compact !== undefined && typeof config.compact !== "boolean") throw new Error('"compact" must be true or false');
    super.setConfig(config);
    this.toggleAttribute("compact", !!config.compact);
  }

  getCardSize(): number {
    return this.config?.compact ? 4 : 9;
  }

  getGridOptions(): GridOptions {
    return { columns: 12, min_columns: 6, rows: this.config?.compact ? 3 : 7, min_rows: 3 };
  }

  private coverUrl(hass: HomeAssistant): string | null {
    const cover = this.entity("cover");
    const path: unknown = cover?.attributes.entity_picture;
    if (!cover || isAway(cover) || typeof path !== "string") return null;
    // The state is when the picture last changed. Without it, the browser would keep showing the last game's.
    const url = `${path}${path.includes("?") ? "&" : "?"}state=${encodeURIComponent(cover.state)}`;
    return hass.hassUrl?.(url) ?? url;
  }

  protected renderCard(hass: HomeAssistant) {
    const entity = this.entity("playing");
    const game = entity ? nowPlaying(entity) : null;
    if (!game) {
      this.toggleAttribute("message", true);
      const next = upNext(this.entity("up_next"));
      return this.message("Nothing playing", next && `Up next: ${next}`, gamepad(28));
    }
    const cover = this.coverUrl(hass);
    return html`<ha-card>
      <div class="card">
        <div class="art">
          ${
            cover && cover !== this.broken
              ? html`<img src=${cover} alt="" @error=${() => (this.broken = cover)} />`
              : html`<div class="no-cover">${gamepad(48)}</div>`
          }
        </div>
        <div class="text">
          <div>
            <p class="label">Now playing</p>
            <h2 class=${game.title.length > LONG_TITLE ? "long" : ""}>${game.title}</h2>
          </div>
          ${this.renderProgress(game)}
        </div>
        <button aria-label="Details: ${game.title}" @click=${() => openDetails(this, this.entityId("playing"))}></button>
      </div>
    </ha-card>`;
  }

  private renderProgress({ hours, platforms, progress }: NowPlaying) {
    const played = [hours ? `${this.formatNumber(hours)} h` : "", platforms.join(", ")].filter(Boolean).join(" on ");
    return html`<div class="progress">
      ${
        progress === null
          ? nothing
          : html`<div class="bar" role="progressbar" aria-label="Time to beat" aria-valuemin="0" aria-valuemax="100" aria-valuenow=${progress}>
              <div style="width: ${Math.max(0, Math.min(100, progress))}%"></div>
            </div>`
      }
      <div class="facts">
        <span>${played}</span>
        ${progress === null ? nothing : html`<span class="percent">${this.formatNumber(progress)}% of time to beat</span>`}
      </div>
    </div>`;
  }

  static override styles = [
    ZetaCard.styles,
    css`
      /* Sized by the dashboard. Where that sets no height, contain-intrinsic-height does. */
      :host {
        container-type: inline-size;
        contain: size;
        contain-intrinsic-height: 452px;
      }
      :host([compact]) {
        contain-intrinsic-height: 173px;
      }
      :host([message]) {
        contain: none;
      }
      /* Only words in a high card: at the bottom, where the title goes on a cover. */
      :host([message]:not([low])) .message {
        flex-direction: column;
        align-items: flex-start;
        justify-content: flex-end;
      }
      :host(:not([message])) {
        position: relative;
      }
      :host(:not([message])) ha-card {
        position: absolute;
        inset: 0;
        height: auto;
      }
      .card {
        position: relative;
        height: 100%;
        background: #22252d;
        color: #fff;
        --accent: #c8f560;
        --track: rgb(255 255 255 / 0.28);
      }
      .art,
      button {
        position: absolute;
        inset: 0;
      }
      img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: 50% 20%;
      }
      .no-cover {
        display: grid;
        place-items: center;
        height: 66%;
        color: #a0a4b0;
      }
      .text {
        position: absolute;
        inset: auto 0 0;
        display: flex;
        flex-direction: column;
        gap: 12px;
        /* The shade goes with the text, however many lines the title takes. The label starts right under --fade. */
        --fade: 120px;
        padding: var(--fade) 18px 18px;
        background: linear-gradient(
          0deg,
          rgb(0 0 0 / 0.9),
          rgb(0 0 0 / 0.62) calc(100% - var(--fade)),
          rgb(0 0 0 / 0.25) calc(100% - var(--fade) / 2),
          rgb(0 0 0 / 0)
        );
      }
      .label {
        color: var(--accent);
        font-weight: 500;
      }
      .text h2 {
        display: -webkit-box;
        overflow: hidden;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 3;
        font-size: clamp(22px, 11.5cqw, 44px);
        line-height: 1.05;
        letter-spacing: -0.01em;
      }
      .text h2.long {
        font-size: clamp(20px, 8.5cqw, 32px);
      }
      .bar {
        height: 6px;
        margin-bottom: 12px;
        overflow: hidden;
        border-radius: 3px;
        background: var(--track);
      }
      .bar div {
        height: 100%;
        border-radius: 3px;
        background: var(--accent);
      }
      .facts {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        column-gap: 12px;
      }
      button {
        border-radius: var(--ha-card-border-radius, 12px);
      }
      button:focus-visible {
        outline-offset: -3px;
      }

      /* Half a phone wide: a small tile. */
      @container (width < 300px) {
        .text {
          --fade: 64px;
          padding: var(--fade) 12px 12px;
          gap: 8px;
        }
        .bar {
          margin-bottom: 8px;
        }
        .percent {
          display: none;
        }
      }

      /* Low and wide: the cover beside the text, in the dashboard's own colors. */
      @container (width >= 300px) {
        :host([low]) .card {
          display: flex;
          gap: 16px;
          box-sizing: border-box;
          padding: 12px;
          background: none;
          color: inherit;
          --accent: inherit;
          --track: inherit;
        }
        :host([low]) .art {
          position: relative;
          flex: none;
          aspect-ratio: 264 / 374;
          overflow: hidden;
          border-radius: 8px;
          background: var(--track);
        }
        :host([low]) .no-cover {
          height: 100%;
          color: var(--muted);
        }
        :host([low]) .text {
          position: static;
          flex: 1;
          padding: 0;
          background: none;
          justify-content: space-between;
          min-width: 0;
          gap: 4px;
        }
        :host([low]) .text h2 {
          font-size: 28px;
          -webkit-line-clamp: 2;
        }
        :host([low]) .text h2.long {
          font-size: 22px;
        }
        :host([low]) .bar {
          margin-bottom: 8px;
        }
        :host([low]) .facts {
          flex-direction: column;
          flex-wrap: nowrap;
        }
        :host([low]) .facts span {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        :host([low]) .percent {
          color: var(--muted);
        }
      }
    `,
  ];
}

const config: CardConfig = { type: `custom:${TYPE}` };
registerCard(NowPlayingCard, {
  type: TYPE,
  name: "ZETA: Now playing",
  description: "The game you're playing, with its cover and how far you are.",
  preview: true,
  documentationURL: "https://github.com/erwstout/zeta-ha-cards#now-playing",
  getEntitySuggestion: (_hass, id) => (id === sensorIds.playing || id === sensorIds.cover ? { config } : null),
});
