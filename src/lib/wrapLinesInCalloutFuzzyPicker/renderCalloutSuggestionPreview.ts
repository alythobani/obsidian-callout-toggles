import type { ProvidedCallout } from "../../callouts/calloutProvider";

import { setIcon } from "obsidian";

import { toTitleCase } from "../../utils/stringUtils";

export function renderCalloutSuggestionPreview({
  callout,
  suggestionElement,
}: {
  callout: ProvidedCallout;
  suggestionElement: HTMLElement;
}): void {
  suggestionElement.addClass("callout-toggles-fuzzy-picker-suggestion");
  const calloutDiv = suggestionElement.createDiv({ cls: "callout" });
  calloutDiv.setAttribute("data-callout", callout.calloutID);
  addTitleDivToCalloutDiv({ calloutDiv, callout });
}

function addTitleDivToCalloutDiv({
  calloutDiv,
  callout: { calloutID, maybeCalloutTitle },
}: {
  calloutDiv: HTMLDivElement;
  callout: ProvidedCallout;
}): void {
  const calloutTitleEl = calloutDiv.createDiv({ cls: "callout-title" });
  addIconDivToTitleDiv({ calloutTitleEl, calloutDiv });
  const title = maybeCalloutTitle ?? toTitleCase(calloutID);
  calloutTitleEl.createDiv({ cls: "callout-title-inner", text: title });
}

function addIconDivToTitleDiv({
  calloutTitleEl,
  calloutDiv,
}: {
  calloutTitleEl: HTMLDivElement;
  calloutDiv: HTMLDivElement;
}): void {
  const iconEl = calloutTitleEl.createDiv({ cls: "callout-icon" });
  const iconId = getComputedStyle(calloutDiv).getPropertyValue("--callout-icon").trim();
  if (iconId === "") {
    return;
  }
  setIcon(iconEl, iconId);
}
