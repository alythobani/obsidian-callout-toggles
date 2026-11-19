import type { CalloutProvider, ProvidedCallout } from "./calloutProvider";
import type { Plugin } from "obsidian";
import type { Callout, CalloutID, CalloutManager } from "obsidian-callout-manager";

import { getApi, isInstalled as isCalloutManagerInstalled } from "obsidian-callout-manager";

import { BUILTIN_CALLOUT_ALIASES_BY_ID, BUILTIN_CALLOUT_IDS_BY_ALIAS } from "./builtinCallouts";

export type CalloutManagerOwnedHandle = CalloutManager<true>;

/**
 * Returns a callout provider backed by the Callout Manager plugin, or undefined if it isn't
 * installed.
 */
export async function getCalloutManagerProviderIfInstalled(
  plugin: Plugin,
): Promise<CalloutProvider | undefined> {
  const maybeAPIHandle = await getCalloutManagerAPIHandleIfInstalled(plugin);
  if (maybeAPIHandle === undefined) {
    return undefined;
  }
  return makeCalloutManagerProvider(maybeAPIHandle);
}

export async function getCalloutManagerAPIHandleIfInstalled(
  plugin: Plugin,
): Promise<CalloutManagerOwnedHandle | undefined> {
  if (!isCalloutManagerInstalled(plugin.app)) {
    return undefined;
  }
  return getApi(plugin);
}

function makeCalloutManagerProvider(calloutManager: CalloutManagerOwnedHandle): CalloutProvider {
  let maybeChangeListener: (() => void) | undefined = undefined;
  return {
    getCallouts: () => getProvidedCalloutsFromCalloutManager(calloutManager),
    onChange: (listener): void => {
      maybeChangeListener = listener;
      calloutManager.on("change", listener);
    },
    dispose: (): void => {
      if (maybeChangeListener === undefined) {
        return;
      }
      calloutManager.off("change", maybeChangeListener);
      maybeChangeListener = undefined;
    },
  };
}

/**
 * Callout Manager discovers callouts from stylesheets, so Obsidian's aliases (e.g. `tldr`) come back
 * as callouts of their own, and it has no display name for any of them beyond its ID (its `getTitle`
 * just derives one from the ID). We fold each alias back into the callout it's an alias of, so the
 * fuzzy picker lists a callout once rather than once per spelling, the way Callout Studio reports
 * them. The aliases still each get their own command.
 */
export function getProvidedCalloutsFromCalloutManager(
  calloutManager: CalloutManagerOwnedHandle,
): readonly ProvidedCallout[] {
  const callouts = calloutManager.getCallouts();
  const foldedAliasIDs = getFoldedAliasIDs(callouts);
  return callouts
    .filter(({ id }) => !foldedAliasIDs.has(id))
    .map(({ id }) => ({
      calloutID: id,
      maybeCalloutTitle: undefined,
      aliases: getFoldedAliasesOfCallout({ calloutID: id, foldedAliasIDs }),
    }));
}

/**
 * The reported IDs we fold into another callout: built-in aliases whose callout Callout Manager also
 * reported, and that nothing but Obsidian itself styles. An alias given a look of its own by a
 * theme, a snippet, or the user is its own callout as far as the vault is concerned, so it keeps its
 * own row; so does one whose callout is somehow missing, so we never drop a callout entirely.
 */
function getFoldedAliasIDs(callouts: readonly Callout[]): ReadonlySet<CalloutID> {
  const calloutIDsSet = new Set(callouts.map(({ id }) => id));
  const foldedAliases = callouts.filter((callout) => isFoldableAlias({ callout, calloutIDsSet }));
  return new Set(foldedAliases.map(({ id }) => id));
}

function isFoldableAlias({
  callout: { id, sources },
  calloutIDsSet,
}: {
  callout: Callout;
  calloutIDsSet: ReadonlySet<CalloutID>;
}): boolean {
  const maybeAliasedCalloutID = BUILTIN_CALLOUT_IDS_BY_ALIAS.get(id);
  if (maybeAliasedCalloutID === undefined || !calloutIDsSet.has(maybeAliasedCalloutID)) {
    return false;
  }
  return sources.every((source) => source.type === "builtin");
}

/**
 * The callout's built-in aliases, narrowed to the ones we're folding into it, so that folding never
 * invents a command for an ID Callout Manager didn't report.
 */
function getFoldedAliasesOfCallout({
  calloutID,
  foldedAliasIDs,
}: {
  calloutID: CalloutID;
  foldedAliasIDs: ReadonlySet<CalloutID>;
}): readonly CalloutID[] {
  const aliases = BUILTIN_CALLOUT_ALIASES_BY_ID.get(calloutID) ?? [];
  return aliases.filter((alias) => foldedAliasIDs.has(alias));
}
