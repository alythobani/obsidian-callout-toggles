import type { ProvidedCallout } from "../../callouts/calloutProvider";
import type { App, FuzzyMatch } from "obsidian";

import { FuzzySuggestModal } from "obsidian";

import { renderCalloutSuggestionPreview } from "./renderCalloutSuggestionPreview";

const FUZZY_PICKER_PLACEHOLDER = "Choose a callout type";

export class WrapLinesInCalloutFuzzyPicker extends FuzzySuggestModal<ProvidedCallout> {
  constructor({
    app,
    callouts,
    onChooseCallout,
  }: {
    app: App;
    callouts: readonly ProvidedCallout[];
    onChooseCallout: (callout: ProvidedCallout) => void;
  }) {
    super(app);
    this.callouts = callouts;
    this.onChooseCallout = onChooseCallout;
    this.setPlaceholder(FUZZY_PICKER_PLACEHOLDER);
  }

  private callouts: readonly ProvidedCallout[];
  private onChooseCallout: (callout: ProvidedCallout) => void;

  getItems(): ProvidedCallout[] {
    return [...this.callouts];
  }

  /**
   * The text we match the user's query against. Aliases are in there so that typing e.g. `tldr`
   * still finds the `abstract` callout, even though aliases don't get rows of their own.
   */
  getItemText({ calloutID, maybeCalloutTitle, aliases }: ProvidedCallout): string {
    const searchableTerms = [maybeCalloutTitle, calloutID, ...aliases];
    return searchableTerms.filter((term) => term !== undefined).join(" ");
  }

  onChooseItem(callout: ProvidedCallout): void {
    this.onChooseCallout(callout);
  }

  renderSuggestion({ item: callout }: FuzzyMatch<ProvidedCallout>, el: HTMLElement): void {
    renderCalloutSuggestionPreview({ callout, suggestionElement: el });
  }
}
