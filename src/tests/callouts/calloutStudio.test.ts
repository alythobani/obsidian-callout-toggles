import type { CalloutToWrite, ProvidedCallout } from "../../callouts/calloutProvider";
import type { PluginSettingsManager } from "../../pluginSettingsManager";
import type { App } from "obsidian";

import { describe, expect, it, test } from "vitest";

import { getCalloutsSignature } from "../../callouts/calloutProvider";
import { getCalloutStudioProviderIfInstalled } from "../../callouts/calloutStudio";
import { maybeMakeExplicitTitle } from "../../utils/calloutTitleUtils";

type FakeCalloutStudioCallout = { id: string; title: string; aliases?: readonly string[] };

/** Stands in for `app.plugins.plugins`, the only part of `App` we touch. */
function makeFakeApp(plugins: { [pluginID: string]: { api?: unknown } }): App {
  return { plugins: { plugins } } as unknown as App;
}

function makeFakeCalloutStudioApi(callouts: readonly FakeCalloutStudioCallout[]): unknown {
  return { version: 1, getCallouts: () => callouts, onChange: () => (): void => undefined };
}

function getProvidedCallouts(
  callouts: readonly FakeCalloutStudioCallout[],
): readonly ProvidedCallout[] {
  const app = makeFakeApp({ "callout-studio": { api: makeFakeCalloutStudioApi(callouts) } });
  const provider = getCalloutStudioProviderIfInstalled(app);
  if (provider === undefined) {
    throw new Error("Expected a Callout Studio provider");
  }
  return provider.getCallouts();
}

/** `maybeMakeExplicitTitle` only reads the `shouldUseExplicitTitle` setting. */
function makeFakeSettingsManager(shouldUseExplicitTitle: boolean): PluginSettingsManager {
  return { getSetting: () => shouldUseExplicitTitle } as unknown as PluginSettingsManager;
}

describe("getCalloutStudioProviderIfInstalled", () => {
  it("should treat a missing plugin as unavailable", () => {
    expect(getCalloutStudioProviderIfInstalled(makeFakeApp({}))).toBeUndefined();
  });

  test("as well as an installed plugin that hasn't assigned its API yet", () => {
    expect(
      getCalloutStudioProviderIfInstalled(makeFakeApp({ "callout-studio": {} })),
    ).toBeUndefined();
  });

  test("as well as the older, undocumented API that has no version", () => {
    const app = makeFakeApp({ "callout-studio": { api: { getCallouts: () => [] } } });
    expect(getCalloutStudioProviderIfInstalled(app)).toBeUndefined();
  });

  it("should return a provider when the versioned API is available", () => {
    const app = makeFakeApp({ "callout-studio": { api: makeFakeCalloutStudioApi([]) } });
    expect(getCalloutStudioProviderIfInstalled(app)).toBeDefined();
  });
});

describe("the Callout Studio provider's callouts", () => {
  it("should use Callout Studio's title as the display name", () => {
    expect(getProvidedCallouts([{ id: "note", title: "Memo" }])).toEqual([
      { calloutID: "note", maybeCalloutTitle: "Memo", aliases: [] },
    ]);
  });

  it("should fall back to the ID if the title is somehow empty", () => {
    expect(getProvidedCallouts([{ id: "note", title: "" }])).toEqual([
      { calloutID: "note", maybeCalloutTitle: undefined, aliases: [] },
    ]);
  });

  it("should write IDs through verbatim, including ones containing spaces", () => {
    expect(getProvidedCallouts([{ id: "my callout", title: "My Callout" }])).toEqual([
      { calloutID: "my callout", maybeCalloutTitle: "My Callout", aliases: [] },
    ]);
  });

  it("should keep aliases attached to their callout rather than listing them separately", () => {
    const callouts = [{ id: "abstract", title: "Abstract", aliases: ["summary", "tldr"] }];
    expect(getProvidedCallouts(callouts)).toEqual([
      { calloutID: "abstract", maybeCalloutTitle: "Abstract", aliases: ["summary", "tldr"] },
    ]);
  });

  test("as well as when a build somehow reports no aliases at all", () => {
    expect(getProvidedCallouts([{ id: "note", title: "Note" }])).toEqual([
      { calloutID: "note", maybeCalloutTitle: "Note", aliases: [] },
    ]);
  });
});

describe("getCalloutsSignature", () => {
  const callouts: readonly CalloutToWrite[] = [
    { calloutID: "note", maybeCalloutTitle: "Memo" },
    { calloutID: "quote", maybeCalloutTitle: "Quote" },
  ];

  it("should be stable across changes we don't display, e.g. a color tweak", () => {
    expect(getCalloutsSignature(callouts)).toBe(getCalloutsSignature([...callouts]));
  });

  it("should change when a callout is renamed", () => {
    const renamed: readonly CalloutToWrite[] = [
      { calloutID: "note", maybeCalloutTitle: "Reminder" },
      { calloutID: "quote", maybeCalloutTitle: "Quote" },
    ];
    expect(getCalloutsSignature(renamed)).not.toBe(getCalloutsSignature(callouts));
  });

  it("should change when a callout is added or removed", () => {
    expect(getCalloutsSignature(callouts.slice(0, 1))).not.toBe(getCalloutsSignature(callouts));
  });
});

describe("maybeMakeExplicitTitle", () => {
  describe("with explicit titles turned on", () => {
    const pluginSettingsManager = makeFakeSettingsManager(true);

    it("should derive the title from the ID for providers with no display name", () => {
      const callout = { calloutID: "quote", maybeCalloutTitle: undefined };
      expect(maybeMakeExplicitTitle(callout, pluginSettingsManager)).toBe("Quote");
    });

    it("should prefer the provider's display name when there is one", () => {
      const callout = { calloutID: "note", maybeCalloutTitle: "Memo" };
      expect(maybeMakeExplicitTitle(callout, pluginSettingsManager)).toBe("Memo");
    });
  });

  describe("with explicit titles turned off", () => {
    const pluginSettingsManager = makeFakeSettingsManager(false);

    it("should leave the title out for providers with no display name", () => {
      const callout = { calloutID: "quote", maybeCalloutTitle: undefined };
      expect(maybeMakeExplicitTitle(callout, pluginSettingsManager)).toBeUndefined();
    });

    test("as well as when the display name matches what Obsidian would render anyway", () => {
      const callout = { calloutID: "note", maybeCalloutTitle: "Note" };
      expect(maybeMakeExplicitTitle(callout, pluginSettingsManager)).toBeUndefined();
    });

    it("should still write a renamed callout's display name, which would otherwise be lost", () => {
      const callout = { calloutID: "note", maybeCalloutTitle: "Memo" };
      expect(maybeMakeExplicitTitle(callout, pluginSettingsManager)).toBe("Memo");
    });
  });
});
