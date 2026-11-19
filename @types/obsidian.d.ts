import {} from "obsidian";

declare module "obsidian" {
  export interface App {
    commands: {
      removeCommand: (commandID: string) => void;
    };
    /** Not public API, but the only supported way to reach Callout Studio's API handle. */
    plugins: {
      plugins: { [pluginID: string]: { api?: unknown } };
    };
  }
}
