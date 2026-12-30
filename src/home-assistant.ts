// The parts of Home Assistant's card API that the cards use:
// https://developers.home-assistant.io/docs/frontend/custom-ui/custom-card/
import type { HassEntities } from "home-assistant-js-websocket";

export interface HomeAssistant {
  states: HassEntities;
  /** The user's choice of dark or light, with "auto" worked out. */
  themes?: { darkMode?: boolean };
  locale?: { language?: string };
  /** Makes a path of Home Assistant's a full address, for dashboards shown elsewhere (Cast). */
  hassUrl?(path: string): string;
}

export interface CardConfig {
  type: string;
}

/** How much room a card takes in a sections dashboard: 12 columns, and rows of 56px with 8px between. */
export interface GridOptions {
  columns?: number;
  min_columns?: number;
  /** Left out: as high as the card's content. */
  rows?: number;
  min_rows?: number;
}

/** What Home Assistant calls on a card. It sets `hass` again on every state change. */
export interface Card extends HTMLElement {
  hass?: HomeAssistant;
  /** Throws when the config is wrong: Home Assistant shows the message in place of the card. */
  setConfig(config: CardConfig): void;
  /** Height in units of 50px, for masonry dashboards. */
  getCardSize?(): number;
  getGridOptions?(): GridOptions;
}

export interface FormField {
  name: string;
  selector?: Record<string, unknown>;
  type?: "expandable";
  title?: string;
  /** Keeps an expandable's fields at the top level of the config. */
  flatten?: boolean;
  schema?: FormField[];
}

/** The visual editor, which Home Assistant draws from a card class's static `getConfigForm()`. */
export interface ConfigForm {
  schema: FormField[];
  computeLabel(field: FormField): string | undefined;
  computeHelper(field: FormField): string | undefined;
}

/** A card's entry in Home Assistant's "Add card" list. */
export interface CardListing {
  type: string;
  name: string;
  description?: string;
  preview?: boolean;
  documentationURL?: string;
  /** Offers the card when someone adds this entity to a dashboard (Home Assistant 2026.6 and later). */
  getEntitySuggestion?(hass: HomeAssistant, entityId: string): { config: CardConfig } | null;
}

declare global {
  interface Window {
    customCards?: CardListing[];
  }
}

/** Defines the card's element and lists it under "Add card". Does nothing if the file was loaded twice. */
export function registerCard(card: new () => Card, listing: CardListing): void {
  if (customElements.get(listing.type)) return;
  customElements.define(listing.type, card);
  window.customCards ??= [];
  window.customCards.push(listing);
}

/** Opens Home Assistant's dialog with an entity's details and history. */
export function openDetails(from: HTMLElement, entityId: string): void {
  from.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }));
}
