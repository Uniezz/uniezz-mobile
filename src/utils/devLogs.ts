// dev-only warnings LogBox hides: libraries (bottom sheet, keyboard controller, zoom, sortables) still pass dependency
// arrays to Reanimated hooks, which Reanimated 4.7 ignores on native and warns about. Drop once they stop
export const IGNORED_DEV_LOGS = [
  "[Reanimated] Dependencies should only be used on the web",
];
