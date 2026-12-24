# Agent instructions

## Code style

- Read and follow `docs/csg.md` for React code, including web code. Adapt React Native-specific APIs and examples to their web equivalents while preserving the guide's component, hook, typing, organization, and separation-of-concerns principles; also follow this codebase's established patterns.
- Inspect nearby components and hooks before changing structure. Prefer the smallest change that fits the established pattern.
- Destructure hook results to the values a component uses. Call shared TanStack Query hooks in the components that need them; rely on the query cache instead of adding context or prop plumbing for cached server data.
- Call the shared query hook where its data is needed. Always destructure the values used by the component and default collection data in the destructuring, for example `const { data: universities = [], isPending, isError, refetch } = useUniversities();`.
- Give each read query hook explicit `staleTime` and `gcTime` in its own query options. Do not move these timings to `src/utils`; mutations should invalidate or update affected keys so fresh data still appears after writes.
- Implement page state and page layout in the route file under `src/app`. Put smaller feature-specific components in separate files under `src/components/<feature>`. Put components intended for reuse across features in `src/ui`. Do not create catch-all component modules just to shorten a file.
- Use a feature `_layout.tsx` for nested routes under the same feature, and register that feature once in the parent navigator.
- Use React Hook Form and the matching schema for forms. Keep the form in its route when it is the page, including validation and submit handling.
- For React Hook Form controls, use the value and `onChange` from their `Controller` field. Do not add a separate `useWatch` for a value used only to render that control; use `useWatch` when another part of the screen needs to react to it.
- Every `src/components/<feature>` folder must have an `index.ts` that exports its public components.
- Define feature data and screen state types in `src/@types`. Import them directly from `src/@types`; never create `types.ts` in a component folder or re-export types through a component `index.ts`. Component-local prop types may stay beside their component.
- Give generated OpenAPI request and response shapes meaningful aliases in `src/@types/<domain>.ts` before using them in API functions or hooks. Do not place `components["schemas"][...]` inline in function signatures.
- Follow the existing mobile UI component pattern in `src/ui`: give each shared UI component its own file and export its public API from `src/ui/index.ts`. Keep public prop types explicit.
- Use Unistyles variants for shared component sizes and visual states; follow existing components such as `UIAvatar`. Do not add numeric size props with hardcoded defaults when a variant fits.
- Do not use `useUnistyles()` to read theme values for component styling. Use `StyleSheet.create((theme) => ...)` for styles and `withUnistyles` to map theme values into third-party component props, following Unistyles v3.
- Put third-party component style objects in `StyleSheet.create((theme) => ...)` and read tokens from `theme`; do not build them inline from an imported theme object.
- When multiple reasonable component structures or style conventions remain, ask the user which they prefer before refactoring. Do not ask about formatting choices already settled by Prettier or the surrounding code.

## Project conventions

- Reuse existing UI components, hooks, API functions, schemas, and query patterns.
- Do not add a shared UI component that only aliases another component. Keep a wrapper only when it provides distinct behavior or styling used by callers.
- Keep comment query and mutation hooks in their own file under `src/hooks`, separate from post hooks.
- Keep API calls in `src/api`, query and mutation logic in `src/hooks`, pages in `src/app`, and extracted feature UI in `src/components/<feature>`.
- Put domain option lists and constants, such as feed filter types, in `src/utils/<domain>.ts` and export them from `src/utils/index.ts`; import them into routes and components instead of defining them there.
- Never declare a top-level constant, array, or object in a route or component file, including skeleton shapes, placeholder data, sizes, delays, and lookup maps. Put it in `src/utils/<domain>.ts` with a comment saying what it is for, export it from `src/utils/index.ts`, and import it. Before finishing, check every changed route and component file for a top-level `const` other than the component, its `styles`, and wrapped third-party components.
- Use the typed OpenAPI client and match the current generated schema. Do not hand-edit generated schema types, invent endpoints, or cast around incompatible contracts.
- Make every API error identify the request method and schema path, HTTP status, and backend error code when available. Distinguish an empty successful response from a network failure and preserve the original cause. Do not throw generic messages such as `Missing profile response` or expose tokens, request bodies, or private response data in diagnostics. Keep localized user-facing error keys separate from diagnostic error messages.
- Handle HTTP errors, network failures, missing required response bodies, and endpoint-specific error translation keys in the OpenAPI client middleware. Do not repeat error checks or catch-and-rethrow wrappers in request helpers. Preserve intentional endpoint exceptions, such as an idempotent delete returning 404.
- Every change must match the established system design: component boundaries, naming, tokens, and data flow. Inspect the nearby implementation before adding a pattern.
- Before editing, inspect the installed version, existing usage, and documented capabilities of relevant libraries. Prefer their built-in lifecycle, animation, keyboard, and state APIs over custom effects, timers, refs, or new dependencies.
- On a bug, find the cause before changing code, and check whether that cause is a library. If it is, search that library's props for a fix before adding state, effects, or refs. If no prop fixes it, stop and ask the user, offering three ranked options.
- After fixing a bug, search the codebase for the same pattern (the same library prop, component, or code shape) in other places. List every place where the bug can also happen and ask the user whether to fix them. Do not fix them silently, and do not skip the search.
- Run the full `bunx expo lint` command and fix every warning and error before reporting a task done. Do not treat an exit code of zero with warnings as a clean lint result.
- Keep authentication response handling in the existing API client and session provider lifecycle. When an API middleware needs to clear a session, register and eject it from the provider using the client's middleware API; do not add a module-level callback setter to bridge into React state.
- Return or await query invalidation promises from mutation callbacks when subsequent work depends on them. Do not prefix `queryClient.invalidateQueries` with `void` to discard its promise.
- Pass an existing callback directly when its argument signature matches, for example `onRefresh={refetch}`. Do not wrap it solely to write `() => void refetch()`. When the event handler passes an event or the callback needs a guard, use the smallest wrapper and return its promise without `void`.
- Do not pass inline functions with logic to JSX props, such as `onPress={() => (router.canGoBack() ? router.back() : router.replace("/chat"))}`. Define a named handler in the component body, for example `const handleBackPress = () => { ... }`, and pass `onPress={handleBackPress}`. A direct callback reference such as `onRefresh={refetch}` stays as it is.
- Preserve existing behavior unless the request calls for changing it.
- Do not start a development server unless the user explicitly asks.

## UI behavior

- Make toggle actions such as follow and like optimistic, as Instagram does: update the cache in `onMutate`, keep the button enabled while the request runs, and give the mutation a `scope` so repeated taps run in order. Refetch only when the last queued mutation settles (`queryClient.isMutating({ mutationKey }) === 1`), so a refetch never flips the button back. Do not debounce with timers or refs.
- Do not show a success toast when the screen already shows the result, such as a follow button changing state. Show toasts for errors.
- On group settings, scroll the photo, fields and members as one page (the list's header), so a long description never pins the screen. Keep Save outside the list.
- Show a Save button only when the form is dirty, in a `KeyboardStickyView` above the keyboard. Do not keep a Save button under the field.
- Put a secondary destructive action, such as leaving a group, in the header as a red icon button. Do not use a full-width button for it.
- Disable a footer `KeyboardStickyView` (`enabled={false}`) while another overlay, such as `UISearchOverlay`, owns the keyboard. Do not put a blurred or filled background behind a pinned footer button unless asked.
- On screens with inputs, scrolling keeps the keyboard open (no `keyboardDismissMode="on-drag"`); give the list `keyboardShouldPersistTaps="handled"` so a tap beside the fields closes it.
- Do not repeat the screen title as a section heading on the same screen.
- Render a student, a notification or a conversation in a list as a plain row like `ConversationRow`: avatar beside the text, no card background, border or dividers. Show the university as its logo plus the short code (`UNIVERSITY_SHORT_NAMES[universityId] ?? universityId.toUpperCase()`), not the full name.
- Make a student's avatar and name open their profile wherever they appear, including under group chat messages.
- Open an existing chat over the Chat tab (`router.dismissTo("/(tabs)/chat")`, then push it), so Back leads to the chat list, not the screen it was opened from. The one exception is a plan's card: its chat opens over the open card, and Back returns to it.
- Format every displayed count with `formatCompactCount`. Keep the exact number in the accessibility label.
- Keep a control the same size in every state: use a constant border width and change only its color. Use an icon-only button with an `accessibilityLabel` when a label overflows in longer languages, such as Polish.
- Do not list universities or their number in copy, such as "the five Lublin universities": there are more, and the list grows. Say "Lublin universities"; the university list comes from the API (`useUniversities`).
- Show a count and its label on one line, such as "**2** Following", not stacked.
- Keep chat sync cursors (`changeSeq`) moving only through the catch-up (`catchUpChatThread`) and stream message events. Do not merge a send or other mutation response into the message cache first: that moves the cursor past messages others sent a moment earlier, and they are never fetched. Stream events are safe: within one connection the server never drops a message event (it closes the stream instead), and every reconnect catches up.
- Apply chat stream events to the cache in place (`src/utils/chatEvents.ts`). Do not refetch the list, the badge or the requests on every event; refetch only after `ready` or for a conversation the list does not hold yet, and pass `{ cancelRefetch: false }` so a request already on its way is not cancelled.

## Releases

- The app's environment (`EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_PROJECT_TOKEN`) comes only from Doppler; EAS has no production variables. Run every production build and OTA update through Doppler, or the bundle ships without them and `src/schemas/env.ts` crashes the app on launch:
  - Build: `doppler run -p mobile -c prd -- eas build --profile production --platform ios --local`
  - OTA update: `doppler run -p mobile -c prd -- eas update --channel production`
- An OTA update reaches only builds with the same `version` in `app.json` (`runtimeVersion` policy `appVersion`). After a native change (a new native package, a config plugin, permissions), raise `version` and ship a new store build instead of an update.

## Store assets and marketing

- Never show a real person's name, face or photo in store screenshots, promo videos, ads or social posts without their consent (RODO, art. 81 of the Polish copyright law). This includes students, lecturers with their ratings, and group or chat names that identify people. Record them on test accounts with made-up names, cat avatars and stock photos, or edit those details out before anything is published.
- Demo mode for recording ads is local only and never committed. When asked to record, add it again, then remove it:
  - `src/api/demo.ts`: an openapi-fetch `onResponse` middleware that rewrites every JSON body. An object with `firstName` gets a made-up first and last name, the same for the same real name, and `username` follows it. An object with `degree` and `name`, a professor, gets a made-up `name`. `avatarUrl` and `bannerUrl` become null, so the cat avatar shows. `photos` becomes `[]`. `mediaUrls` becomes null, so posts become text posts: stock photos under unrelated posts looked wrong. `imageUrl` (stories) and `url` of an `image/*` attachment become `https://picsum.photos/id/<id>/1080/1080` with an id from 10, 11, 15, 16, 28, 29, 48, 76, 96, 101, 119, 133, 145, 152, 164, checked to show no people. Copy the headers without `Content-Length`.
  - `src/api/client.ts`: register it after `apiMiddleware`, so it runs first: `if (env.EXPO_PUBLIC_DEMO) api.use(demoMiddleware);`
  - `src/schemas/env.ts`: `EXPO_PUBLIC_DEMO: z.literal("1").optional()`.
  - Run: `EXPO_PUBLIC_DEMO=1 bun start:production --clear` (`--clear`, or Metro serves the old bundle).
  - Set the language to Polski in the profile first: posts come translated into the profile's language. Do not open or save "Dane osobowe" in demo mode: the form is filled with the made-up name.
  - Do not film the chat (real message previews) or "Poznaj" when its cards have run out. Record with `xcrun simctl io <udid> recordVideo`: Argent's recording adds its watermark over the tab bar.
- Before publishing or uploading any marketing or store asset, check every frame for real names, faces and lecturer names, including small text in tilted mockups and text seen through the tab bar.
- App Store screenshots change only with a new version sent for review; Google Play store listing changes go through "Przegląd publikowanych zmian". Update every listing version (default and custom), not only the default one.
