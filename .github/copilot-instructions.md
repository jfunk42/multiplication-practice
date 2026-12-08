# Math Quiz App

## Commands

Run commands from this checkout, not the parent `~/projects` coordination workspace.
Use Node.js 22 (as in CI) and the committed npm lockfile.

For Expo/native dependencies, use `npx expo install <package>` to select
SDK-compatible versions. The current Expo 54 combination is React 19.1.0,
React Native 0.81.5, and `react-native-screens` ~4.16.0. Coordinate upgrades
with Expo rather than upgrading React Native or native navigation packages
independently.

```sh
npm ci
npm start                         # Expo development server / Expo Go
npm run android                   # Build and run native Android app
npm run ios                       # Build and run native iOS app (macOS)
npm run web                       # Expo web development server
npm test                          # Full suite: node --test
node --test tests/QuizScreen.test.js
node --test --test-name-pattern="scratch pad" tests/QuizScreen.test.js
```

For a standalone, debug-signed testing APK without Metro (requires Java 17 and
Android SDK/platform/build-tools 36, matching CI):

```sh
npx expo prebuild --platform android --no-install
cd android
./gradlew :app:assembleRelease
```

The APK is `android/app/build/outputs/apk/release/app-release.apk`.
See `README.md` and `.github/workflows/android-build.yml` for signed AAB builds.

## Architecture and data flow

This is a JavaScript React Native/Expo app with Android, iOS, and web entry points.
`App.js` registers the React Navigation native stack: `Home`, `Quiz`, `Results`,
`History`, and `Analytics`. Screens are functional components with local hooks
and screen-local `StyleSheet.create` styles.

- `HomeScreen` validates two inclusive operand ranges and a 1-100 question count,
  then navigates to `Quiz` with `{ range1: { min, max }, range2: { min, max },
  numQuestions }`. Operand values are limited to 999999 and the largest product
  to 100000000.
- `QuizScreen` generates questions, tracks attempts and elapsed seconds, and
  replaces itself with `Results`. Its result params are `totalQuestions`,
  `correctCount`, `wrongAnswers`, `allQuestionResults`, `range1`, and `range2`.
  Quiz and Results redirect to Home when their route params are missing.
- `ResultsScreen` persists the completed quiz. History and Analytics read that
  same data; Home also reads it for streak progress. These readers reload on
  navigation focus so returning to an existing screen reflects new/cleared data.
- `utils/progressUtils.js` owns `QUIZ_HISTORY_KEY`, statistics, streak calculations,
  date/metric formatting, and daily analytics aggregation. Reuse these helpers
  across screens. `AnalyticsScreen` renders the data with `react-native-svg`.

## Persistence and quiz conventions

- AsyncStorage key `quizHistory` comes from `QUIZ_HISTORY_KEY`. Results prepends
  records, retaining the newest 50. A record contains `date` (ISO timestamp),
  `totalQuestions`, `correctCount`, `percentage`, `range1`, `range2`,
  `wrongAnswersCount`, `wrongAnswers`, and `allQuestions`.
- Route param `allQuestionResults` becomes stored `allQuestions`. Each question
  result has `num1`, `num2`, `correctAnswer`, `userAnswer`, `isCorrect`, `attempts`,
  and `timeSeconds`. Preserve compatibility with older history records missing
  question details, timing, or attempts; the shared helpers handle these cases.
- Each question allows three attempts, but only a correct **first** attempt
  contributes to the score and analytics accuracy. `wrongAnswers` contains only
  questions still wrong after all three attempts; a later successful retry is
  neither first-try correct nor included in that review list. Question results
  are updated per question, not appended per attempt.
- Streaks and graph days use local calendar dates. Streak repairs are derived
  from retained history, with one earned per two active days, controlled by
  `STREAK_REPAIR_EVERY_ACTIVE_DAYS`. Table analytics match either operand;
  aggregate mode counts a matching question once even if both operands match.
- Home settings use a separate `homeScreenSettings` key and store numeric inputs
  as strings. Keep the `hasLoadedSettings` gate so initial defaults do not
  overwrite saved settings before hydration completes.
- Numeric text inputs strip non-digits, including pasted text. The quiz scratch
  pad appears after an incorrect attempt while retries remain and resets for
  the next question. Keep the custom answer keypad, compact-height layout, and
  bottom safe-area handling usable together.
- Web confirmations/alerts use browser APIs behind `Platform.OS === 'web'`;
  native screens use React Native `Alert`.
- `PRIVACY_POLICY.md` commits to local-only data, no accounts, tracking, ads, or
  cloud services. Preserve that contract when changing persistence or analytics.

## Testing

`tests/QuizScreen.test.js` uses Node's built-in test runner and strict assertions.
It Babel-transforms JSX with `babel-preset-expo` and the CommonJS transform,
executes the screen in a VM, and supplies React hook/native component doubles.
Extend this harness for relevant screen regressions rather than assuming Jest
or a device test runner is configured.

## Android build and release

`app.json` is the Expo/native configuration source. Android output is generated
and gitignored; make persistent native changes through Expo config/plugins, not
manual edits to generated `android/` files. The local
`plugins/withAndroidResConfigs.js` adds English resource configuration during
prebuild; `expo-build-properties` sets Android API/build-tools 36.

The `Android builds` workflow runs `npm ci`, `npm test`, Expo prebuild, then Gradle
on GitHub-hosted runners with Node 22 and Java 17; it does not use EAS services.
Use it and the current README as the release reference rather than the older EAS
steps in `PLAY_STORE_CHECKLIST.md` or the root Expect scripts.

CI attaches `.github/android-ci.gradle` to the generated app build. Default APKs
are debug-signed for testing. The manual `build_aab` option requires the existing
upload keystore via `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`,
`ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD` repository secrets. Missing
signing inputs must fail rather than produce a debug-signed Play Store bundle.
CI computes versionCode as `ANDROID_VERSION_CODE_BASE` (or `app.json`'s base)
plus the workflow run number. It uploads build artifacts but does not publish.

## Related workspace

Each checkout under `~/projects/repos/` is independent; keep app dependencies and
changes here. The sibling `jamesfunk.com` repository owns the app landing page,
Play Store link, and browser form opening issues in this repository. Those web
pages are separate from this app's Expo web target.
