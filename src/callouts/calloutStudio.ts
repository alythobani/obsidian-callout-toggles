import type { CalloutProvider } from "./calloutProvider";
import type { App } from "obsidian";

const CALLOUT_STUDIO_PLUGIN_ID = "callout-studio";

/**
 * The part of Callout Studio's read-only API (version 1) that we use. Callout Studio publishes no
 * `.d.ts` and no npm package, and its only supported entry point is
 * `app.plugins.plugins["callout-studio"].api`, so we declare the shape here rather than depending on
 * the plugin. Callout Studio is 0BSD-licensed, so copying these declarations is fine.
 */
type CalloutStudioAPIHandle = {
  readonly version: number;
  getCallouts: () => readonly CalloutStudioCallout[];
  /** Registers a change listener, returning a function that unregisters it. */
  onChange: (callback: () => void) => () => void;
};

type CalloutStudioCallout = {
  readonly id: string;
  readonly title: string;
  /**
   * Alternative IDs for the same callout, e.g. `tldr` for `abstract`. Optional to us: it's part of
   * API version 1, but we accept any version we're handed, so we don't assume every build has it.
   */
  readonly aliases?: readonly string[];
};

/**
 * Returns a callout provider backed by the Callout Studio plugin, or undefined if it isn't installed
 * or enabled.
 *
 * Should be called from `onLayoutReady` rather than `onload`: Callout Studio assigns `api` late in
 * its own `onload`, so reading it earlier can return undefined purely because of plugin load order.
 */
export function getCalloutStudioProviderIfInstalled(app: App): CalloutProvider | undefined {
  const maybeAPIHandle = getCalloutStudioAPIHandleIfInstalled(app);
  if (maybeAPIHandle === undefined) {
    return undefined;
  }
  return makeCalloutStudioProvider(maybeAPIHandle);
}

function getCalloutStudioAPIHandleIfInstalled(app: App): CalloutStudioAPIHandle | undefined {
  const maybeAPIHandle = app.plugins.plugins[CALLOUT_STUDIO_PLUGIN_ID]?.api as
    CalloutStudioAPIHandle | undefined;
  // Older Callout Studio builds shipped a different, undocumented API. No version means no API we
  // know how to talk to, which we treat the same as the plugin being missing or disabled.
  return maybeAPIHandle?.version === undefined ? undefined : maybeAPIHandle;
}

function makeCalloutStudioProvider(calloutStudio: CalloutStudioAPIHandle): CalloutProvider {
  // Unlike Callout Manager, Callout Studio doesn't auto-clean subscriptions on unload, so we hold
  // onto the unsubscribe function it hands back.
  let maybeUnsubscribe: (() => void) | undefined = undefined;
  return {
    // Callout Studio's list already includes Obsidian's built-in callouts (it lets users restyle and
    // rename them), so we use it as-is; merging it with ours would give us duplicate commands.
    getCallouts: () =>
      calloutStudio.getCallouts().map(({ id, title, aliases }) => ({
        calloutID: id,
        maybeCalloutTitle: title === "" ? undefined : title,
        aliases: aliases ?? [],
      })),
    onChange: (listener): void => {
      maybeUnsubscribe = calloutStudio.onChange(listener);
    },
    dispose: (): void => {
      maybeUnsubscribe?.();
      maybeUnsubscribe = undefined;
    },
  };
}
