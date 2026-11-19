import type { CalloutToWrite } from "../../callouts/calloutProvider";
import type { PluginSettingsManager } from "../../pluginSettingsManager";
import type { Editor } from "obsidian";

import { wrapCurrentLineInCallout } from "./wrapCurrentLineInCallout";
import { wrapSelectedLinesInCallout } from "./wrapSelectedLinesInCallout";

/**
 * Wraps the current line, or selected lines if there are any, in a callout of the given type (ID).
 */
export function wrapLinesInCallout(
  editor: Editor,
  callout: CalloutToWrite,
  pluginSettingsManager: PluginSettingsManager,
): void {
  if (editor.somethingSelected()) {
    wrapSelectedLinesInCallout(editor, callout, pluginSettingsManager);
    return;
  }
  wrapCurrentLineInCallout({ editor, callout, pluginSettingsManager });
}
