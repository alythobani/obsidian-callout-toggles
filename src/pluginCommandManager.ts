import type { CalloutProvider, CalloutToWrite, ProvidedCallout } from "./callouts/calloutProvider";
import type { PluginSettingsManager } from "./pluginSettingsManager";
import type { Command, Plugin } from "obsidian";
import type { CalloutID } from "obsidian-callout-manager";

import { BUILTIN_CALLOUT_PROVIDER } from "./callouts/builtinCallouts";
import {
  expandCalloutAliases,
  getCalloutSignature,
  getCalloutsSignature,
  resolveCalloutProvider,
} from "./callouts/calloutProvider";
import { makeRemoveCalloutFromSelectedLinesCommand } from "./commands/removeCallout";
import { makeWrapLinesInCalloutViaFuzzyPickerCommand } from "./commands/wrapLinesInCalloutViaFuzzyPicker";
import {
  getFullWrapLinesInXCalloutCommandID,
  makeWrapLinesInXCalloutCommand,
} from "./commands/wrapLinesInXCallout";
import { filterOutElements } from "./utils/arrayUtils";

export class PluginCommandManager {
  calloutProvider: CalloutProvider = BUILTIN_CALLOUT_PROVIDER;
  addedCommandSignaturesByCalloutID = new Map<CalloutID, string>();
  lastCalloutsSignature: string | undefined = undefined;
  onCalloutsChange = this.resyncCalloutCommands.bind(this);

  constructor(
    private plugin: Plugin,
    private pluginSettingsManager: PluginSettingsManager,
  ) {}

  public onPluginUnload(): void {
    this.calloutProvider.dispose();
  }

  public async setupCommands(): Promise<void> {
    await this.setupCalloutProvider();
    this.addAllCommands();
  }

  private async setupCalloutProvider(): Promise<void> {
    this.calloutProvider = await resolveCalloutProvider(this.plugin);
    this.calloutProvider.onChange(this.onCalloutsChange);
  }

  /** Bails out when nothing we render has moved, since a change event isn't a precise signal. */
  private resyncCalloutCommands(): void {
    const calloutsToCommand = this.getCalloutsToCommand();
    const calloutsSignature = getCalloutsSignature(calloutsToCommand);
    if (calloutsSignature === this.lastCalloutsSignature) {
      return;
    }
    this.lastCalloutsSignature = calloutsSignature;
    this.removeOutdatedWrapLinesInXCalloutCommands(calloutsToCommand);
    this.addChangedCalloutCommands(calloutsToCommand);
  }

  /**
   * Returns every callout we give a `Wrap lines in X callout` command: each available callout, plus
   * each of its aliases, since `> [!tldr]` is as writable as `> [!abstract]`.
   */
  private getCalloutsToCommand(): readonly CalloutToWrite[] {
    return expandCalloutAliases(this.getAllCallouts());
  }

  /**
   * Returns all available Obsidian callouts, from whichever provider won: Callout Studio, Callout
   * Manager, or our hard-coded list of built-in callouts. One entry per callout, with its aliases
   * attached rather than listed separately, which is what the fuzzy picker shows.
   */
  private getAllCallouts(): readonly ProvidedCallout[] {
    return this.calloutProvider.getCallouts();
  }

  private removeOutdatedWrapLinesInXCalloutCommands(newCallouts: readonly CalloutToWrite[]): void {
    const existingCommandCalloutIDs = Array.from(this.addedCommandSignaturesByCalloutID.keys());
    const newCalloutIDsSet = new Set(newCallouts.map(({ calloutID }) => calloutID));
    const outdatedCalloutIDs = filterOutElements(existingCommandCalloutIDs, newCalloutIDsSet);
    outdatedCalloutIDs.forEach((calloutID) => this.removeWrapLinesInXCalloutCommand(calloutID));
  }

  private removeWrapLinesInXCalloutCommand(calloutID: CalloutID): void {
    const pluginID = this.plugin.manifest.id;
    const fullCommandID = getFullWrapLinesInXCalloutCommandID({ pluginID, calloutID });
    this.removeCommand({ fullCommandID });
    this.addedCommandSignaturesByCalloutID.delete(calloutID);
  }

  /**
   * Adds a command for each new callout, and re-adds one for each callout whose display name
   * changed. Re-adding a command with the same ID replaces it in place, so hotkeys are preserved.
   */
  private addChangedCalloutCommands(newCallouts: readonly CalloutToWrite[]): void {
    const changedCallouts = newCallouts.filter(
      (callout) =>
        this.addedCommandSignaturesByCalloutID.get(callout.calloutID) !==
        getCalloutSignature(callout),
    );
    changedCallouts.forEach((callout) => this.addWrapLinesInXCalloutCommand(callout));
  }

  private addAllCommands(): void {
    this.addWrapLinesInCalloutViaFuzzyPickerCommand();
    this.addAllWrapLinesInXCalloutCommands();
    this.addRemoveCalloutFromSelectedLinesCommand();
  }

  private addWrapLinesInCalloutViaFuzzyPickerCommand(): void {
    const wrapLinesInCalloutViaFuzzyPickerCommand = makeWrapLinesInCalloutViaFuzzyPickerCommand(
      this.plugin.app,
      this.getAllCallouts.bind(this),
      this.pluginSettingsManager,
    );
    this.addCommand(wrapLinesInCalloutViaFuzzyPickerCommand);
  }

  private addAllWrapLinesInXCalloutCommands(): void {
    const calloutsToCommand = this.getCalloutsToCommand();
    this.lastCalloutsSignature = getCalloutsSignature(calloutsToCommand);
    calloutsToCommand.forEach((callout) => this.addWrapLinesInXCalloutCommand(callout));
  }

  private addWrapLinesInXCalloutCommand(callout: CalloutToWrite): void {
    const wrapLinesInXCalloutCommand = makeWrapLinesInXCalloutCommand(
      callout,
      this.pluginSettingsManager,
    );
    this.addCommand(wrapLinesInXCalloutCommand);
    this.addedCommandSignaturesByCalloutID.set(callout.calloutID, getCalloutSignature(callout));
  }

  private addCommand(command: Command): void {
    this.plugin.addCommand(command);
  }

  private addRemoveCalloutFromSelectedLinesCommand(): void {
    const removeCalloutFromSelectedLinesCommand = makeRemoveCalloutFromSelectedLinesCommand(
      this.pluginSettingsManager,
    );
    this.addCommand(removeCalloutFromSelectedLinesCommand);
  }

  private removeCommand({ fullCommandID }: { fullCommandID: string }): void {
    this.plugin.app.commands.removeCommand(fullCommandID);
  }
}
