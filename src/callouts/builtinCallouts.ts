/**
 * This file contains the built-in callouts that are available to be used in Obsidian.
 *
 * See Obsidian docs:
 * https://help.obsidian.md/Editing+and+formatting/Callouts#Supported%20types
 */

import type { CalloutProvider, ProvidedCallout } from "./calloutProvider";
import type { CalloutID } from "obsidian-callout-manager";

type BuiltinCallout = {
  id: CalloutID;
  aliases: readonly CalloutID[];
};

/**
 * Updated as of 2026-06-27 based on https://obsidian.md/help/callouts#Supported+types
 */
const builtinCallouts: readonly BuiltinCallout[] = [
  { id: "note", aliases: [] },
  { id: "abstract", aliases: ["summary", "tldr"] },
  { id: "info", aliases: [] },
  { id: "todo", aliases: [] },
  { id: "tip", aliases: ["hint", "important"] },
  { id: "success", aliases: ["check", "done"] },
  { id: "question", aliases: ["help", "faq"] },
  { id: "warning", aliases: ["caution", "attention"] },
  { id: "failure", aliases: ["fail", "missing"] },
  { id: "danger", aliases: ["error"] },
  { id: "bug", aliases: [] },
  { id: "example", aliases: [] },
  { id: "quote", aliases: ["cite"] },
];

/**
 * The aliases of each built-in callout, keyed by its ID, e.g. `abstract` → `["summary", "tldr"]`.
 */
export const BUILTIN_CALLOUT_ALIASES_BY_ID: ReadonlyMap<CalloutID, readonly CalloutID[]> = new Map(
  builtinCallouts.map(({ id, aliases }) => [id, aliases]),
);

/**
 * The ID each built-in alias is an alias of, e.g. `tldr` → `abstract`. Lets us fold aliases back
 * into their callout when a provider reports them as callouts of their own (Callout Manager does).
 */
export const BUILTIN_CALLOUT_IDS_BY_ALIAS: ReadonlyMap<CalloutID, CalloutID> = new Map(
  builtinCallouts.flatMap(({ id, aliases }): [CalloutID, CalloutID][] =>
    aliases.map((alias) => [alias, id]),
  ),
);

const BUILTIN_PROVIDED_CALLOUTS: readonly ProvidedCallout[] = builtinCallouts.map(
  ({ id, aliases }) => ({ calloutID: id, maybeCalloutTitle: undefined, aliases }),
);

/**
 * The fallback callout provider, used when neither Callout Studio nor Callout Manager is installed.
 * Obsidian's built-in callouts never change, so there's nothing to listen for or clean up.
 */
export const BUILTIN_CALLOUT_PROVIDER: CalloutProvider = {
  getCallouts: () => BUILTIN_PROVIDED_CALLOUTS,
  onChange: () => undefined,
  dispose: () => undefined,
};
