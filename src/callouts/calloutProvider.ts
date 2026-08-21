import type { Plugin } from "obsidian";
import type { CalloutID } from "obsidian-callout-manager";

import { BUILTIN_CALLOUT_PROVIDER } from "./builtinCallouts";
import { getCalloutManagerProviderIfInstalled } from "./calloutManager";
import { getCalloutStudioProviderIfInstalled } from "./calloutStudio";

/** A callout as we write it into a note, and name the command that writes it. */
export type CalloutToWrite = {
  calloutID: CalloutID;
  /**
   * The provider's own display name for the callout, if it has one. Only Callout Studio has one: it
   * lets users name (and rename) their callouts, including Obsidian's built-in ones.
   */
  maybeCalloutTitle: string | undefined;
};

/** A callout type as exposed by a callout provider. */
export type ProvidedCallout = CalloutToWrite & {
  /**
   * The other IDs Obsidian renders as this same callout, e.g. `summary` and `tldr` for `abstract`.
   * Each alias gets its own command, but the callout only gets one row in the fuzzy picker.
   */
  aliases: readonly CalloutID[];
};

/**
 * A source of the callout types available in the user's vault: the Callout Studio plugin, the
 * Callout Manager plugin, or our hard-coded list of Obsidian's built-in callouts.
 */
export type CalloutProvider = {
  getCallouts: () => readonly ProvidedCallout[];
  /** Registers a listener to call whenever the provider's callouts may have changed. */
  onChange: (listener: () => void) => void;
  /** Unregisters the change listener, if one was registered. Safe to call more than once. */
  dispose: () => void;
};

/**
 * Resolves where to take the vault's callout types from, and normalizes what comes back so we
 * behave the same no matter which provider won.
 *
 * Should be called from `onLayoutReady`, since both plugins expose their APIs during their `onload`.
 */
export async function resolveCalloutProvider(plugin: Plugin): Promise<CalloutProvider> {
  const calloutProvider = await resolveRawCalloutProvider(plugin);
  return withSortedCallouts(calloutProvider);
}

/**
 * Resolves the provider to take the vault's callout types from: Callout Studio, else Callout
 * Manager, else our hard-coded built-in list. We pick exactly one rather than merging, since both
 * plugins report Obsidian's built-in callouts and merging would register duplicate commands.
 */
async function resolveRawCalloutProvider(plugin: Plugin): Promise<CalloutProvider> {
  const maybeCalloutStudioProvider = getCalloutStudioProviderIfInstalled(plugin.app);
  if (maybeCalloutStudioProvider !== undefined) {
    return maybeCalloutStudioProvider;
  }
  const maybeCalloutManagerProvider = await getCalloutManagerProviderIfInstalled(plugin);
  return maybeCalloutManagerProvider ?? BUILTIN_CALLOUT_PROVIDER;
}

/**
 * Wraps a provider so its callouts always come out in the same order: sorted by the name we display
 * for them. Each provider orders its own list differently — Callout Studio sorts by title, Callout
 * Manager returns callouts in the order it discovered them (so a new one lands at the bottom), and
 * our built-in list is in Obsidian's documentation order — and it's the picker's list, so the order
 * should be ours.
 */
function withSortedCallouts(calloutProvider: CalloutProvider): CalloutProvider {
  return {
    ...calloutProvider,
    getCallouts: () => sortCalloutsByDisplayName(calloutProvider.getCallouts()),
  };
}

export function sortCalloutsByDisplayName(
  callouts: readonly ProvidedCallout[],
): readonly ProvidedCallout[] {
  return [...callouts].sort((calloutA, calloutB) =>
    getCalloutDisplayName(calloutA).localeCompare(getCalloutDisplayName(calloutB), undefined, {
      sensitivity: "base",
    }),
  );
}

function getCalloutDisplayName({ calloutID, maybeCalloutTitle }: ProvidedCallout): string {
  return maybeCalloutTitle ?? calloutID;
}

/**
 * Expands each callout into one entry per ID it can be written as: the callout itself, then each of
 * its aliases. Every ID gets its own `Wrap lines in X callout` command, as it always has — Obsidian
 * renders `> [!tldr]` just as happily as `> [!abstract]`, and users may have hotkeys bound to the
 * alias commands. An alias command is named and titled after the alias, since that's the spelling
 * the user asked for.
 */
export function expandCalloutAliases(
  callouts: readonly ProvidedCallout[],
): readonly CalloutToWrite[] {
  return callouts.flatMap(({ calloutID, maybeCalloutTitle, aliases }) => [
    { calloutID, maybeCalloutTitle },
    ...aliases.map((alias) => ({ calloutID: alias, maybeCalloutTitle: undefined })),
  ]);
}

/**
 * Returns a signature of the given callouts, for detecting whether anything we render has actually
 * changed. Callout Studio's change event is a hint rather than a precise event: it fires on any
 * callout mutation (e.g. a color tweak, which we don't display), sometimes more than once per user
 * action.
 */
export function getCalloutsSignature(callouts: readonly CalloutToWrite[]): string {
  return callouts.map((callout) => getCalloutSignature(callout)).join("\n");
}

export function getCalloutSignature({ calloutID, maybeCalloutTitle }: CalloutToWrite): string {
  return `${calloutID} ${maybeCalloutTitle ?? ""}`;
}
