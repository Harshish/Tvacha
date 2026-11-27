# Tvacha planner

This Expo app implements Tvacha v1. It has no account, camera, or location. Tvacha recipes come live from the knowledge base over the network; everything else works offline. Release builds include the JavaScript bundle. Personal recipes, routines, dated records, and shopping items stay on the device; there is no restore feature.

## Tvacha recipes

The Recipes tab loads Tvacha recipes from the knowledge server once per launch, and offers **Try again** when it cannot. They are not stored on the device yet, so offline the library is empty and routine steps that use a Tvacha recipe show "Recipe unavailable" (History keeps its own copy).

1. Run `pnpm start` from the [repo root](../README.md), or run `pnpm db:up` then `pnpm serve` in `knowledge/` if Expo is already running.
2. Development builds find it on the machine running Metro, port 8787, unless `.env.local` sets `EXPO_PUBLIC_KNOWLEDGE_URL` (copy `.env.example`). The phone must be on the same network. Restart Metro after changing it. The web preview ignores it and asks the page's own host, port 8787.
3. Release builds need `EXPO_PUBLIC_KNOWLEDGE_URL` set at build time, such as `EXPO_PUBLIC_KNOWLEDGE_URL=https://knowledge.example pnpm android --variant release`. Use HTTPS: release builds refuse plain HTTP. Without it, a release build shows no Tvacha recipes.

Development builds also show complete drafts; release builds only Published recipes (ADR 0003). Tests use `fixtures/library.json` in place of the server.

## Build and check

Install workspace dependencies from the [repo root](../README.md), then run these commands from `planner/`:

```sh
pnpm typecheck
pnpm test --runInBand
pnpm android --variant release
# Or, on macOS with Xcode and device signing configured:
pnpm ios --configuration Release --device
```

Android release builds need the Android 37 SDK and a JDK supported by the generated Gradle project. Follow Expo's native environment setup. The commands build and install on a connected device or supported simulator; do not use a Metro-dependent development build for the offline test. For local development use `pnpm android` or `pnpm ios` instead.

## Browser preview

Run `pnpm start --web` from the repo root, or `pnpm web` from `planner/` to run Expo only. Open the URL Expo prints. Planner data is stored in this browser for that URL and does not sync with the phone app. Phone reminders and offline page loading are not supported in the preview.

**Journal sounds** in Appearance is off by default and remembered locally. With it on, switch sections for a paper rustle or save a change for a pencil tap. Both clips and the handwritten Kalam titles are bundled. On a device, check that silent mode suppresses the cues, other audio keeps playing, and Reduce Motion shows a finished confirmation tick. Rebuild existing native clients for `expo-audio`; no recording permission is needed.

## Release acceptance on a phone

Reset Tvacha's app data or install fresh. Keep the phone offline for these checks. The UI tests run with simulated storage and notifications; they do not prove native delivery or persistence.

1. **Fresh install:** Today offers **Create my routine** immediately, with no reviewed starter, permission dialog, account wall or camera prompt. Add a routine with a step and today's weekday. Enable its reminder and decline the permission request. Return to Today and open the routine. Relaunch; it is still there.
2. **Recipes, shared steps and history:** Create a personal recipe with two ingredients, an amount and instructions. In one routine, pull down on the Start node until it says **Release to add**, then release and save a step with that recipe and a note. Tap the dashed **Add step** node to add a second step, then pull down on the first step and check the new one lands between them. A short pull, or one that turns sideways or back up, should not open the editor, and the page should still scroll when you swipe up over a step. Complete a scheduled occurrence. In a second routine, type the first step's name and choose **Use this step**; hold it, edit its note and check the edit sheet lists both routines. Add a template copy under a new name and tap an arrow to insert a step between two others. Edit the recipe, then hold a step in the completed routine and move it. Check both routines show the shared edit, the copy appears only where you added it, and History still shows the original order, recipe and note after relaunch.
3. **Step timer:** Give a step a timer of 2 reps with a short on-time and rest-time. Follow the routine from Today and start the timer. Background Tvacha mid-rep and return; it should show the phase the clock has reached, with a haptic at each change and no rest after the last rep.
4. **Routine reminders:** Allow notifications in phone settings. Schedule a routine for a near-future time today and another weekday. Background or close Tvacha (do not use Android's **Force stop**). Tap the notification; it should open that routine. Skip today and check the next occurrence. Reschedule a near-future reminder before it fires, verify only the new time fires, then disable a pending reminder and verify it does not fire. Repeat the tap check from a closed app. Android may defer delivery under battery or exact-alarm restrictions; allow for the OS delivery window when checking cancellation.
5. **Shopping:** Open a recipe and send only one of its two ingredients to Shopping. Add a free-text item. Set a shopping reminder for a near-future time without granting location access, and tap it to open Shopping. Check off an item offline. Relaunch and verify the checkmark, list contents, and unchanged recipe.
6. **Reviewed QA build:** For a separate QA build, replace the contents of `reviewedContent.ts` with `export { fixtureStarter as reviewedStarter } from './fixtures/reviewedStarter';`. Rebuild and install with fresh data. Choose the starter; answers **Yes / No / Yes** should show no preparation. **Yes / Yes** should direct you to professional care. **Yes / No / No** should show separate traditional use, human evidence, and stop instructions. Adopt the routine, then hold its step in the graph and edit the note: the recipe remains reviewed. Make a personal copy and change an ingredient: only the personal copy changes and it has no review label. Reopen the starter and verify the original is unchanged. Restore the empty production content module after QA.

`reviewedContent.ts` is empty in production until the specific preparation has verified sources and qualified safety sign-off. Keep reviewed recipe IDs versioned; don't reuse an old ID for a changed preparation. Never ship the fictional QA fixture.
