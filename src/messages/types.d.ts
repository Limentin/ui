import type messages from "./en.json";

/** So that a text that doesn't exist is a type error. */
declare module "use-intl" {
  interface AppConfig {
    Messages: typeof messages;
  }
}
