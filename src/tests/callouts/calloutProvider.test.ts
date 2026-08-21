import type { ProvidedCallout } from "../../callouts/calloutProvider";

import { describe, expect, it, test } from "vitest";

import { BUILTIN_CALLOUT_PROVIDER } from "../../callouts/builtinCallouts";
import { expandCalloutAliases, sortCalloutsByDisplayName } from "../../callouts/calloutProvider";

function makeCallout(
  calloutID: string,
  { maybeCalloutTitle, aliases = [] }: Partial<Omit<ProvidedCallout, "calloutID">> = {},
): ProvidedCallout {
  return { calloutID, maybeCalloutTitle, aliases };
}

function getCalloutIDs(callouts: readonly { calloutID: string }[]): string[] {
  return callouts.map(({ calloutID }) => calloutID);
}

describe("sortCalloutsByDisplayName", () => {
  it("should sort callouts with no display name by ID", () => {
    const callouts = [makeCallout("quote"), makeCallout("bug"), makeCallout("note")];
    expect(getCalloutIDs(sortCalloutsByDisplayName(callouts))).toEqual(["bug", "note", "quote"]);
  });

  it("should sort a renamed callout by its display name rather than its ID", () => {
    const callouts = [
      makeCallout("bug"),
      makeCallout("note", { maybeCalloutTitle: "Aardvark" }),
      makeCallout("abstract"),
    ];
    expect(getCalloutIDs(sortCalloutsByDisplayName(callouts))).toEqual(["note", "abstract", "bug"]);
  });

  it("should not care about casing, so a custom `Todo` sorts next to `tip`", () => {
    const callouts = [
      makeCallout("tip"),
      makeCallout("Todo", { maybeCalloutTitle: "Todo" }),
      makeCallout("success"),
    ];
    expect(getCalloutIDs(sortCalloutsByDisplayName(callouts))).toEqual(["success", "tip", "Todo"]);
  });

  it("should leave the given callouts untouched", () => {
    const callouts = [makeCallout("quote"), makeCallout("bug")];
    sortCalloutsByDisplayName(callouts);
    expect(getCalloutIDs(callouts)).toEqual(["quote", "bug"]);
  });
});

describe("expandCalloutAliases", () => {
  it("should give each alias an entry of its own, named after the alias", () => {
    const callouts = [makeCallout("abstract", { aliases: ["summary", "tldr"] })];
    expect(expandCalloutAliases(callouts)).toEqual([
      { calloutID: "abstract", maybeCalloutTitle: undefined },
      { calloutID: "summary", maybeCalloutTitle: undefined },
      { calloutID: "tldr", maybeCalloutTitle: undefined },
    ]);
  });

  test("even when the callout has been renamed, since the user asked for that spelling", () => {
    const callouts = [makeCallout("abstract", { maybeCalloutTitle: "Memo", aliases: ["tldr"] })];
    expect(expandCalloutAliases(callouts)).toEqual([
      { calloutID: "abstract", maybeCalloutTitle: "Memo" },
      { calloutID: "tldr", maybeCalloutTitle: undefined },
    ]);
  });

  it("should leave a callout without aliases as a single entry", () => {
    expect(expandCalloutAliases([makeCallout("note")])).toEqual([
      { calloutID: "note", maybeCalloutTitle: undefined },
    ]);
  });
});

describe("the built-in callout provider", () => {
  const builtinCallouts = BUILTIN_CALLOUT_PROVIDER.getCallouts();

  it("should list one callout per built-in type, aliases attached", () => {
    expect(builtinCallouts).toContainEqual({
      calloutID: "abstract",
      maybeCalloutTitle: undefined,
      aliases: ["summary", "tldr"],
    });
    expect(getCalloutIDs(builtinCallouts)).not.toContain("tldr");
  });

  it("should still give every alias a command", () => {
    expect(getCalloutIDs(expandCalloutAliases(builtinCallouts))).toContain("tldr");
  });
});
