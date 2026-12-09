/**
 * Jest runs the TypeScript tests. SWC turns each file into JavaScript as it
 * is loaded, so there is no build step before the tests.
 *
 * @type {import("jest").Config}
 */
export default {
  testMatch: ["**/*.spec.ts"],
  transform: { "^.+\\.ts$": "@swc/jest" },
};
