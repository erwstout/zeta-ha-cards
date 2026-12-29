import { html, LitElement } from "lit";
import { property } from "lit/decorators.js";
import { expect, test } from "vitest";
import { type CardConfig, type HomeAssistant, registerCard } from "./home-assistant";

class TestCard extends LitElement {
  @property({ attribute: false }) hass?: HomeAssistant;
  setConfig(_config: CardConfig) {}
  render() {
    return html`<p>${this.hass?.states["sensor.test"]?.state}</p>`;
  }
}

test("registers a card once, and it follows Home Assistant's state", async () => {
  const listing = { type: "zeta-test-card", name: "Test" };
  registerCard(TestCard, listing);
  registerCard(TestCard, listing);
  expect(window.customCards).toEqual([listing]);

  const card = document.createElement("zeta-test-card") as TestCard;
  document.body.append(card);
  for (const state of ["12", "13"]) {
    const entity = { entity_id: "sensor.test", state, attributes: {}, last_changed: "", last_updated: "", context: { id: "", user_id: null, parent_id: null } };
    card.hass = { states: { "sensor.test": entity } };
    await card.updateComplete;
    expect(card.shadowRoot?.querySelector("p")?.textContent).toBe(state);
  }
});
