import React, { useState, useRef, useEffect } from 'react';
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

const SETTINGS_KEY = '@quiz_settings';

export default function HomeScreen({ navigation }) {
  const [range1Min, setRange1Min] = useState('1');
  const [range1Max, setRange1Max] = useState('10');
  const [range2Min, setRange2Min] = useState('1');
  const [range2Max, setRange2Max] = useState('10');
  const [numQuestions, setNumQuestions] = useState('10');

  // Load saved settings on mount
  useEffect(() => {
    AsyncStorage.getItem(SETTINGS_KEY).then((json) => {
      if (!json) return;
      try {
        const s = JSON.parse(json);
        if (s.range1Min !== undefined) setRange1Min(s.range1Min);
        if (s.range1Max !== undefined) setRange1Max(s.range1Max);
        if (s.range2Min !== undefined) setRange2Min(s.range2Min);
        if (s.range2Max !== undefined) setRange2Max(s.range2Max);
        if (s.numQuestions !== undefined) setNumQuestions(s.numQuestions);
      } catch {}
    });
  }, []);

  // Persist settings whenever any value changes
  useEffect(() => {
    AsyncStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ range1Min, range1Max, range2Min, range2Max, numQuestions })
    );
  }, [range1Min, range1Max, range2Min, range2Max, numQuestions]);

  const range1MinRef = useRef(null);
  const range1MaxRef = useRef(null);
  const range2MinRef = useRef(null);
  const range2MaxRef = useRef(null);
  const numQuestionsRef = useRef(null);

  const MAX_NUMBER = 999999;
  const MAX_PRODUCT = 100000000;

  // Platform-specific alert function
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
    // Only allow numbers
    const numericValue = value.replace(/[^0-9]/g, '');
    setNumQuestions(numericValue);
  };

  const validateAndStart = () => {
    const r1Min = parseInt(range1Min);
    const r1Max = parseInt(range1Max);
    const r2Min = parseInt(range2Min);
    const r2Max = parseInt(range2Max);
    const numQ = parseInt(numQuestions);

    if (isNaN(r1Min) || isNaN(r1Max) || isNaN(r2Min) || isNaN(r2Max) || isNaN(numQ)) {
      const firstEmpty = isNaN(r1Min) ? range1MinRef : isNaN(r1Max) ? range1MaxRef : isNaN(r2Min) ? range2MinRef : isNaN(r2Max) ? range2MaxRef : numQuestionsRef;
      showAlert('Invalid Input', 'Please enter valid numbers', firstEmpty);
      return;
    }

    // Check maximum individual number limits
    if (r1Min > MAX_NUMBER || r1Max > MAX_NUMBER || r2Min > MAX_NUMBER || r2Max > MAX_NUMBER) {
      const firstOver = r1Min > MAX_NUMBER ? range1MinRef : r1Max > MAX_NUMBER ? range1MaxRef : r2Min > MAX_NUMBER ? range2MinRef : range2MaxRef;
      showAlert('Numbers Too Large', `Individual numbers must be ${MAX_NUMBER.toLocaleString()} or less to prevent display issues`, firstOver);
      return;
    }

    // Check minimum values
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

    // Check that the maximum product won't be too large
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
    marginBottom: 30,
    textAlign: 'center',
    fontStyle: 'italic',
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
});
