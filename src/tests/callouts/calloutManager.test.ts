import type { CalloutManagerOwnedHandle } from "../../callouts/calloutManager";
import type { ProvidedCallout } from "../../callouts/calloutProvider";
import type { Callout, CalloutSource } from "obsidian-callout-manager";

import { describe, expect, it, test } from "vitest";

import { getProvidedCalloutsFromCalloutManager } from "../../callouts/calloutManager";
import { expandCalloutAliases } from "../../callouts/calloutProvider";

type FakeCalloutManagerCallout = { id: string; sources?: readonly CalloutSource[] };

const BUILTIN_SOURCES: readonly CalloutSource[] = [{ type: "builtin" }];

/** Stands in for the API handle, whose `getCallouts` is all this provider reads. */
function makeFakeCalloutManager(
  callouts: readonly FakeCalloutManagerCallout[],
): CalloutManagerOwnedHandle {
  const fullCallouts = callouts.map(({ id, sources = BUILTIN_SOURCES }) => ({ id, sources }));
  return {
    getCallouts: (): readonly Callout[] => fullCallouts as Callout[],
  } as CalloutManagerOwnedHandle;
}

function getProvidedCallouts(
  callouts: readonly FakeCalloutManagerCallout[],
): readonly ProvidedCallout[] {
  return getProvidedCalloutsFromCalloutManager(makeFakeCalloutManager(callouts));
}

describe("the Callout Manager provider's callouts", () => {
  it("should have no display name, since Callout Manager has none to give", () => {
    expect(getProvidedCallouts([{ id: "note" }])).toEqual([
      { calloutID: "note", maybeCalloutTitle: undefined, aliases: [] },
    ]);
  });

  it("should fold a built-in alias into the callout it's an alias of", () => {
    expect(getProvidedCallouts([{ id: "abstract" }, { id: "summary" }, { id: "tldr" }])).toEqual([
      { calloutID: "abstract", maybeCalloutTitle: undefined, aliases: ["summary", "tldr"] },
    ]);
  });

  test("even when the alias comes back before the callout itself", () => {
    expect(getProvidedCallouts([{ id: "tldr" }, { id: "abstract" }])).toEqual([
      { calloutID: "abstract", maybeCalloutTitle: undefined, aliases: ["tldr"] },
    ]);
  });

  it("should only attach aliases Callout Manager itself reported", () => {
    expect(getProvidedCallouts([{ id: "abstract" }, { id: "tldr" }])).toEqual([
      { calloutID: "abstract", maybeCalloutTitle: undefined, aliases: ["tldr"] },
    ]);
  });

  it("should keep an alias whose callout is somehow missing, rather than dropping it", () => {
    expect(getProvidedCallouts([{ id: "tldr" }])).toEqual([
      { calloutID: "tldr", maybeCalloutTitle: undefined, aliases: [] },
    ]);
  });

  it("should keep an alias the user or their theme gave a look of its own", () => {
    const callouts = [
      { id: "abstract" },
      { id: "tldr", sources: [{ type: "builtin" }, { type: "custom" }] as const },
    ];
    expect(getProvidedCallouts(callouts)).toEqual([
      { calloutID: "abstract", maybeCalloutTitle: undefined, aliases: [] },
      { calloutID: "tldr", maybeCalloutTitle: undefined, aliases: [] },
    ]);
  });

  it("should leave custom callouts alone", () => {
    const callouts = [{ id: "note" }, { id: "my-callout", sources: [{ type: "custom" }] as const }];
    expect(getProvidedCallouts(callouts)).toEqual([
      { calloutID: "note", maybeCalloutTitle: undefined, aliases: [] },
      { calloutID: "my-callout", maybeCalloutTitle: undefined, aliases: [] },
    ]);
  });

  it("should still leave a command for every ID Callout Manager reported", () => {
    const calloutIDs = ["abstract", "summary", "tldr", "note", "my-callout"];
    const callouts = calloutIDs.map((id) => ({ id }));
    const expandedCalloutIDs = expandCalloutAliases(getProvidedCallouts(callouts)).map(
      ({ calloutID }) => calloutID,
    );
    expect(new Set(expandedCalloutIDs)).toEqual(new Set(calloutIDs));
  });
});
