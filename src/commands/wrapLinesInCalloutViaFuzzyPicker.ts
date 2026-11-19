import type { ProvidedCallout } from "../callouts/calloutProvider";
import type { PluginSettingsManager } from "../pluginSettingsManager";
import type { App, Command, Editor } from "obsidian";

import { wrapLinesInCallout } from "../lib/wrapLinesInCallout/wrapLinesInCallout";
import { WrapLinesInCalloutFuzzyPicker } from "../lib/wrapLinesInCalloutFuzzyPicker/wrapLinesInCalloutFuzzyPicker";

/**
 * Makes a `Wrap lines in callout...` command that opens a fuzzy picker to select the callout type
 * (ID) to wrap the current line or selected lines in.
 */
export function makeWrapLinesInCalloutViaFuzzyPickerCommand(
  app: App,
  getAllCallouts: () => readonly ProvidedCallout[],
  pluginSettingsManager: PluginSettingsManager,
): Command {
  return {
    id: "wrap-lines-in-callout-via-fuzzy-picker",
    name: `Wrap lines in callout...`,
    editorCallback: (editor) =>
      openWrapLinesInCalloutFuzzyPicker({ app, editor, getAllCallouts, pluginSettingsManager }),
  };
}

function openWrapLinesInCalloutFuzzyPicker({
  app,
  editor,
  getAllCallouts,
  pluginSettingsManager,
}: {
  app: App;
  editor: Editor;
  getAllCallouts: () => readonly ProvidedCallout[];
  pluginSettingsManager: PluginSettingsManager;
}): void {
  const fuzzyPicker = new WrapLinesInCalloutFuzzyPicker({
    app,
    callouts: getAllCallouts(),
    onChooseCallout: (callout): void => wrapLinesInCallout(editor, callout, pluginSettingsManager),
  });
  fuzzyPicker.open();
}
