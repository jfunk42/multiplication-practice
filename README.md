# Math Quiz App

A React Native mobile app for practicing multiplication with customizable number ranges and performance tracking.

## Features

- **Custom Number Ranges**: Select two number ranges for multiplication practice
- **Adjustable Quiz Length**: Choose how many questions you want to answer
- **3-Attempt System**: Get up to 3 attempts per question with immediate feedback
- **Smart Feedback**:
  - Instant notification if your answer is correct or wrong
  - Shows remaining attempts after each incorrect answer
  - Displays correct answer after 3 failed attempts
- **Results Review**: At the end, review all incorrect answers with correct solutions
- **Performance History**: Tracks all quiz results locally on your device
- **Statistics Dashboard**: View overall performance metrics including:
  - Total quizzes taken
  - Average score
  - Best score
  - Total questions answered correctly

## Setup Instructions

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- Expo CLI (install globally: `npm install -g expo-cli`)
- Expo Go app on your Android device (download from Google Play Store)

### Installation

1. Navigate to the project directory:
```bash
cd ps_claude
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm start
```

4. Scan the QR code with your Android device using the Expo Go app

## Running on Android

### Using Expo Go (Recommended for testing)

1. Install Expo Go from Google Play Store on your Android device
2. Run `npm start` or `expo start`
3. Scan the QR code with the Expo Go app
4. The app will load on your device

### Building a Standalone APK

Generate the native Android project and build a standalone testing APK locally:

```bash
npx expo prebuild --platform android --no-install
cd android
./gradlew :app:assembleRelease
```

The generated project uses a debug signing key by default. This APK includes the JavaScript bundle and runs without Metro, but it is for testing only. Use the GitHub Actions signed AAB build below for Google Play.

### GitHub Actions Android Builds

The **Android builds** workflow runs tests and builds a standalone testing APK on pull requests, pushes to `main` or `master`, and manual runs. Select **Also build a signed Play Store AAB** when running the workflow manually to build both files:

- `testing-apk`: `app-release.apk`, signed with a debug key for installation on Android devices without a development server.
- `mathquiz-<version>-<versionCode>-google-play`: a ZIP containing the matching `.aab` filename, signed with your upload key for Google Play Console (for example, `mathquiz-1.0.19-20260509-google-play.aab`).

Builds run entirely on GitHub-hosted runners using the Android SDK and Gradle. Expo prebuild only generates the native project from the app's existing Expo libraries; no Expo account, token, EAS credentials, or Expo build service is used.

For Play Store builds, add these repository secrets under **Settings > Secrets and variables > Actions**:

- `ANDROID_KEYSTORE_BASE64`: the Base64-encoded upload keystore file.
- `ANDROID_KEYSTORE_PASSWORD`: the keystore password.
- `ANDROID_KEY_ALIAS`: the upload key alias.
- `ANDROID_KEY_PASSWORD`: the key password.

Reuse the existing upload keystore if this app is already registered with Google Play. Never commit the keystore or passwords. The testing APK uses a different signing key and cannot update a Play Store-signed installation; uninstall that installation or use a separate test device.

Open **Actions > Android builds > Run workflow**, enable the AAB option if signing secrets are configured, and download the files from the run's **Artifacts** section (retained for 14 days). A requested AAB build fails explicitly if signing secrets are missing; it never substitutes a debug-signed bundle.

CI sets `versionCode` to the base in `app.json` plus the workflow run number. If Google Play already has a higher version code, set the repository variable `ANDROID_VERSION_CODE_BASE` to at least that value before building. This workflow builds files only; it does not submit or publish to Google Play.

Android builds target API 36 to meet the current Google Play submission requirement.

Run the scratch-pad regression test locally with `npm test`. The scratch pad accepts digits only, including pasted input; letters, punctuation, and whitespace are removed.

## How to Use

1. **Setup Screen**:
   - Enter the minimum and maximum values for the first number range
   - Enter the minimum and maximum values for the second number range
   - Choose how many questions you want in the quiz (1-100)
   - Tap "Start Quiz"

2. **Quiz Screen**:
   - Answer the multiplication question
   - Tap "Submit Answer"
   - If wrong, you get 2 more attempts
   - After 3 wrong attempts, the correct answer is shown
   - Progress automatically moves to the next question

3. **Results Screen**:
   - View your final score and percentage
   - Review all incorrect answers
   - See which answers you got wrong vs. the correct answers
   - Start a new quiz or view performance history

4. **History Screen**:
   - View all past quiz results
   - See overall statistics
   - Clear history if desired

## Adding New Features

The app is structured to be easily extensible:

### Project Structure

```
ps_claude/
├── App.js                 # Main navigation setup
├── screens/
│   ├── HomeScreen.js      # Quiz setup and configuration
│   ├── QuizScreen.js      # Quiz gameplay and logic
│   ├── ResultsScreen.js   # Results display and review
│   └── HistoryScreen.js   # Performance history
├── package.json           # Dependencies
└── app.json              # Expo configuration
```

### Adding New Question Types

To add different operation types (addition, subtraction, division):

1. Modify `QuizScreen.js`:
   - Update `generateQuestions()` to support different operations
   - Add operation type selector in `HomeScreen.js`
   - Pass operation type through navigation params

2. Example modification in QuizScreen.js:
```javascript
const generateQuestions = (operation) => {
  // ... existing code
  let answer;
  let questionText;

  switch(operation) {
    case 'multiply':
      answer = num1 * num2;
      questionText = `${num1} × ${num2}`;
      break;
    case 'add':
      answer = num1 + num2;
      questionText = `${num1} + ${num2}`;
      break;
    // Add more operations
  }
};
```

### Adding Difficulty Levels

1. Create a new component or add to `HomeScreen.js`:
```javascript
const [difficulty, setDifficulty] = useState('medium');

const getDifficultySettings = (level) => {
  switch(level) {
    case 'easy':
      return { range1: {min: 1, max: 5}, range2: {min: 1, max: 5}, numQuestions: 5 };
    case 'medium':
      return { range1: {min: 1, max: 10}, range2: {min: 1, max: 10}, numQuestions: 10 };
    case 'hard':
      return { range1: {min: 5, max: 20}, range2: {min: 5, max: 20}, numQuestions: 15 };
  }
};
```

### Adding Timed Mode

1. In `QuizScreen.js`, add timer logic:
```javascript
const [timeRemaining, setTimeRemaining] = useState(60); // 60 seconds per question

useEffect(() => {
  const timer = setInterval(() => {
    setTimeRemaining(prev => {
      if (prev <= 1) {
        // Time's up, move to next question
        moveToNextQuestion();
        return 60;
      }
      return prev - 1;
    });
  }, 1000);

  return () => clearInterval(timer);
}, [currentQuestionIndex]);
```

### Adding Sound Effects

1. Install expo-av:
```bash
expo install expo-av
```

2. Add sound effects in QuizScreen.js:
```javascript
import { Audio } from 'expo-av';

const playSound = async (type) => {
  const { sound } = await Audio.Sound.createAsync(
    type === 'correct'
      ? require('./assets/correct.mp3')
      : require('./assets/wrong.mp3')
  );
  await sound.playAsync();
};
```

### Cloud Sync

To add cloud synchronization for cross-device history:

1. Integrate Firebase:
```bash
npm install firebase
```

2. Modify storage functions in `ResultsScreen.js` and `HistoryScreen.js` to sync with Firestore

### Styling Customization

All styles are defined in StyleSheet objects at the bottom of each screen file. Modify colors, sizes, and layouts directly in these style definitions.

## Technologies Used

- **React Native**: Mobile app framework
- **Expo**: Development and build tooling
- **React Navigation**: Screen navigation
- **AsyncStorage**: Local data persistence

## License

MIT License - feel free to modify and use for your own purposes.
