// The parts of Home Assistant's card API that the cards use:
// https://developers.home-assistant.io/docs/frontend/custom-ui/custom-card/
import type { HassEntities } from "home-assistant-js-websocket";

export interface HomeAssistant {
  states: HassEntities;
}

export interface CardConfig {
  type: string;
}

/** What Home Assistant calls on a card. It sets `hass` again on every state change. */
export interface Card extends HTMLElement {
  hass?: HomeAssistant;
  /** Throws when the config is wrong: Home Assistant shows the message in place of the card. */
  setConfig(config: CardConfig): void;
}

/** A card's entry in Home Assistant's "Add card" list. */
export interface CardListing {
  type: string;
  name: string;
  description?: string;
  preview?: boolean;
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
