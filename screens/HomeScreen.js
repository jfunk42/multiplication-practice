import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  QUIZ_HISTORY_KEY,
  STREAK_REPAIR_EVERY_ACTIVE_DAYS,
  calculateStreakInfo,
} from '../utils/progressUtils';

const HOME_SCREEN_SETTINGS_KEY = 'homeScreenSettings';
const DEFAULT_FORM_VALUES = {
  range1Min: '1',
  range1Max: '10',
  range2Min: '1',
  range2Max: '10',
  numQuestions: '10',
};

const sanitizeStoredValue = (value, fallback) => {
  if (typeof value !== 'string') {
    return fallback;
  }

  const numericValue = value.replace(/[^0-9]/g, '');
  return numericValue === '' ? fallback : numericValue;
};

export default function HomeScreen({ navigation }) {
  const [range1Min, setRange1Min] = useState(DEFAULT_FORM_VALUES.range1Min);
  const [range1Max, setRange1Max] = useState(DEFAULT_FORM_VALUES.range1Max);
  const [range2Min, setRange2Min] = useState(DEFAULT_FORM_VALUES.range2Min);
  const [range2Max, setRange2Max] = useState(DEFAULT_FORM_VALUES.range2Max);
  const [numQuestions, setNumQuestions] = useState(DEFAULT_FORM_VALUES.numQuestions);
  const [hasLoadedSettings, setHasLoadedSettings] = useState(false);
  const [streakInfo, setStreakInfo] = useState(() => calculateStreakInfo([]));

  const range1MinRef = useRef(null);
  const range1MaxRef = useRef(null);
  const range2MinRef = useRef(null);
  const range2MaxRef = useRef(null);
  const numQuestionsRef = useRef(null);

  const MAX_NUMBER = 999999;
  const MAX_PRODUCT = 100000000;

  const showAlert = (title, message, fieldRef = null) => {
    if (Platform.OS === 'web') {
      window.alert(`${title}\n\n${message}`);
      fieldRef?.current?.focus();
    } else {
      Alert.alert(title, message, [
        { text: 'OK', onPress: () => fieldRef?.current?.focus() },
      ]);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const loadSavedSettings = async () => {
      try {
        const savedSettings = await AsyncStorage.getItem(HOME_SCREEN_SETTINGS_KEY);

        if (!savedSettings || !isMounted) {
          return;
        }

        const parsedSettings = JSON.parse(savedSettings);

        setRange1Min(sanitizeStoredValue(parsedSettings.range1Min, DEFAULT_FORM_VALUES.range1Min));
        setRange1Max(sanitizeStoredValue(parsedSettings.range1Max, DEFAULT_FORM_VALUES.range1Max));
        setRange2Min(sanitizeStoredValue(parsedSettings.range2Min, DEFAULT_FORM_VALUES.range2Min));
        setRange2Max(sanitizeStoredValue(parsedSettings.range2Max, DEFAULT_FORM_VALUES.range2Max));
        setNumQuestions(sanitizeStoredValue(parsedSettings.numQuestions, DEFAULT_FORM_VALUES.numQuestions));
      } catch (error) {
        console.error('Error loading saved quiz settings:', error);
      } finally {
        if (isMounted) {
          setHasLoadedSettings(true);
        }
      }
    };

    loadSavedSettings();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadProgress = async () => {
      try {
        const storedHistory = await AsyncStorage.getItem(QUIZ_HISTORY_KEY);

        if (!isMounted) {
          return;
        }

        setStreakInfo(calculateStreakInfo(storedHistory ? JSON.parse(storedHistory) : []));
      } catch (error) {
        console.error('Error loading streak progress:', error);
      }
    };

    loadProgress();

    const unsubscribe = navigation.addListener('focus', loadProgress);

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [navigation]);

  useEffect(() => {
    if (!hasLoadedSettings) {
      return;
    }

    const saveSettings = async () => {
      try {
        await AsyncStorage.setItem(
          HOME_SCREEN_SETTINGS_KEY,
          JSON.stringify({
            range1Min,
            range1Max,
            range2Min,
            range2Max,
            numQuestions,
          })
        );
      } catch (error) {
        console.error('Error saving quiz settings:', error);
      }
    };

    saveSettings();
  }, [hasLoadedSettings, numQuestions, range1Max, range1Min, range2Max, range2Min]);

  const handleRange1MinChange = (value) => {
    const numericValue = value.replace(/[^0-9]/g, '');
    setRange1Min(numericValue);
  };

  const handleRange1MaxChange = (value) => {
    const numericValue = value.replace(/[^0-9]/g, '');
    setRange1Max(numericValue);
  };

  const handleRange2MinChange = (value) => {
    const numericValue = value.replace(/[^0-9]/g, '');
    setRange2Min(numericValue);
  };

  const handleRange2MaxChange = (value) => {
    const numericValue = value.replace(/[^0-9]/g, '');
    setRange2Max(numericValue);
  };

  const handleNumQuestionsChange = (value) => {
    const numericValue = value.replace(/[^0-9]/g, '');
    setNumQuestions(numericValue);
  };

  const validateAndStart = () => {
    const r1Min = parseInt(range1Min, 10);
    const r1Max = parseInt(range1Max, 10);
    const r2Min = parseInt(range2Min, 10);
    const r2Max = parseInt(range2Max, 10);
    const numQ = parseInt(numQuestions, 10);

    if (isNaN(r1Min) || isNaN(r1Max) || isNaN(r2Min) || isNaN(r2Max) || isNaN(numQ)) {
      const firstEmpty = isNaN(r1Min)
        ? range1MinRef
        : isNaN(r1Max)
          ? range1MaxRef
          : isNaN(r2Min)
            ? range2MinRef
            : isNaN(r2Max)
              ? range2MaxRef
              : numQuestionsRef;
      showAlert('Invalid Input', 'Please enter valid numbers', firstEmpty);
      return;
    }

    if (r1Min > MAX_NUMBER || r1Max > MAX_NUMBER || r2Min > MAX_NUMBER || r2Max > MAX_NUMBER) {
      const firstOver = r1Min > MAX_NUMBER
        ? range1MinRef
        : r1Max > MAX_NUMBER
          ? range1MaxRef
          : r2Min > MAX_NUMBER
            ? range2MinRef
            : range2MaxRef;
      showAlert(
        'Numbers Too Large',
        `Individual numbers must be ${MAX_NUMBER.toLocaleString()} or less to prevent display issues`,
        firstOver
      );
      return;
    }

    if (r1Min < 0 || r2Min < 0) {
      showAlert('Invalid Range', 'Numbers must be 0 or greater', r1Min < 0 ? range1MinRef : range2MinRef);
      return;
    }

    if (r1Min > r1Max) {
      showAlert('Invalid Range', 'First range: min must be less than or equal to max', range1MinRef);
      return;
    }

    if (r2Min > r2Max) {
      showAlert('Invalid Range', 'Second range: min must be less than or equal to max', range2MinRef);
      return;
    }

    const maxProduct = r1Max * r2Max;
    if (maxProduct > MAX_PRODUCT) {
      showAlert(
        'Product Too Large',
        `The largest possible answer (${r1Max.toLocaleString()} × ${r2Max.toLocaleString()} = ${maxProduct.toLocaleString()}) exceeds ${MAX_PRODUCT.toLocaleString()}.\n\nPlease use smaller numbers to prevent display issues.`,
        range1MaxRef
      );
      return;
    }

    if (numQ < 1 || numQ > 100) {
      showAlert('Invalid Number', 'Number of questions must be between 1 and 100', numQuestionsRef);
      return;
    }

    navigation.navigate('Quiz', {
      range1: { min: r1Min, max: r1Max },
      range2: { min: r2Min, max: r2Max },
      numQuestions: numQ,
    });
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Math Quiz Setup</Text>
        <Text style={styles.subtitle}>
          Practice multiplication with custom number ranges!
        </Text>
        <Text style={styles.hint}>
          (Numbers up to 999,999, max product: 100,000,000)
        </Text>

        <View style={styles.streakCard}>
          <Text style={styles.streakTitle}>Streak Progress</Text>
          <View style={styles.streakStatsRow}>
            <View style={styles.streakStat}>
              <Text style={styles.streakValue}>{streakInfo.currentStreak}</Text>
              <Text style={styles.streakLabel}>Current</Text>
            </View>
            <View style={styles.streakStat}>
              <Text style={styles.streakValue}>{streakInfo.bestStreak}</Text>
              <Text style={styles.streakLabel}>Best</Text>
            </View>
            <View style={styles.streakStat}>
              <Text style={styles.streakValue}>{streakInfo.repairsAvailable}</Text>
              <Text style={styles.streakLabel}>Repairs</Text>
            </View>
          </View>
          <Text style={styles.streakMessage}>{streakInfo.statusMessage}</Text>
          <Text style={styles.streakHint}>
            Earn 1 repair every {STREAK_REPAIR_EVERY_ACTIVE_DAYS} active days.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>First Number Range</Text>
          <View style={styles.rangeRow}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Min</Text>
              <TextInput
                ref={range1MinRef}
                style={styles.input}
                value={range1Min}
                onChangeText={handleRange1MinChange}
                keyboardType="numeric"
                placeholder="1"
              />
            </View>
            <Text style={styles.rangeSeparator}>to</Text>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Max</Text>
              <TextInput
                ref={range1MaxRef}
                style={styles.input}
                value={range1Max}
                onChangeText={handleRange1MaxChange}
                keyboardType="numeric"
                placeholder="10"
              />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Second Number Range</Text>
          <View style={styles.rangeRow}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Min</Text>
              <TextInput
                ref={range2MinRef}
                style={styles.input}
                value={range2Min}
                onChangeText={handleRange2MinChange}
                keyboardType="numeric"
                placeholder="1"
              />
            </View>
            <Text style={styles.rangeSeparator}>to</Text>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Max</Text>
              <TextInput
                ref={range2MaxRef}
                style={styles.input}
                value={range2Max}
                onChangeText={handleRange2MaxChange}
                keyboardType="numeric"
                placeholder="10"
              />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Number of Questions</Text>
          <TextInput
            ref={numQuestionsRef}
            style={[styles.input, styles.fullWidthInput]}
            value={numQuestions}
            onChangeText={handleNumQuestionsChange}
            keyboardType="numeric"
            placeholder="10"
          />
        </View>

        <TouchableOpacity style={styles.startButton} onPress={validateAndStart}>
          <Text style={styles.startButtonText}>Start Quiz</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.historyButton}
          onPress={() => navigation.navigate('History')}
        >
          <Text style={styles.historyButtonText}>View Performance History</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.analyticsButton}
          onPress={() => navigation.navigate('Analytics')}
        >
          <Text style={styles.historyButtonText}>View Trends & Streaks</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 5,
    textAlign: 'center',
  },
  hint: {
    fontSize: 12,
    color: '#999',
    marginBottom: 20,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  streakCard: {
    backgroundColor: '#EEF2FF',
    borderRadius: 16,
    padding: 18,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  streakTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#312E81',
    marginBottom: 12,
  },
  streakStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 10,
  },
  streakStat: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  streakValue: {
    fontSize: 28,
    fontWeight: '800',
    color: '#4338CA',
  },
  streakLabel: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  streakMessage: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  streakHint: {
    fontSize: 13,
    color: '#6B7280',
  },
  section: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 15,
  },
  rangeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inputGroup: {
    flex: 1,
  },
  label: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#fafafa',
  },
  fullWidthInput: {
    width: '100%',
  },
  rangeSeparator: {
    marginHorizontal: 15,
    fontSize: 16,
    color: '#999',
  },
  startButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 10,
    padding: 18,
    alignItems: 'center',
    marginTop: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  startButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  historyButton: {
    backgroundColor: '#2196F3',
    borderRadius: 10,
    padding: 18,
    alignItems: 'center',
    marginTop: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  historyButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  analyticsButton: {
    backgroundColor: '#7C3AED',
    borderRadius: 10,
    padding: 18,
    alignItems: 'center',
    marginTop: 15,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
});
