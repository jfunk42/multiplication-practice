import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  QUIZ_HISTORY_KEY,
  STREAK_REPAIR_EVERY_ACTIVE_DAYS,
  calculateStreakInfo,
} from '../utils/progressUtils';

export default function ResultsScreen({ route, navigation }) {
  const [streakInfo, setStreakInfo] = useState(null);
  const resultParams = route?.params;
  const totalQuestions = resultParams?.totalQuestions;
  const correctCount = resultParams?.correctCount;
  const wrongAnswers = resultParams?.wrongAnswers;
  const allQuestionResults = resultParams?.allQuestionResults;
  const range1 = resultParams?.range1;
  const range2 = resultParams?.range2;
  const percentage = Math.round((correctCount / totalQuestions) * 100);

  useEffect(() => {
    if (!resultParams) {
      navigation.replace('Home');
      return;
    }

    saveResultToHistory();
  }, [navigation, resultParams]);

  const saveResultToHistory = async () => {
    try {
      const result = {
        date: new Date().toISOString(),
        totalQuestions,
        correctCount,
        percentage,
        range1,
        range2,
        wrongAnswersCount: wrongAnswers.length,
        wrongAnswers: wrongAnswers,
        allQuestions: allQuestionResults,
      };

      const existingHistory = await AsyncStorage.getItem(QUIZ_HISTORY_KEY);
      let history = existingHistory ? JSON.parse(existingHistory) : [];
      history.unshift(result);

      if (history.length > 50) {
        history = history.slice(0, 50);
      }

      await AsyncStorage.setItem(QUIZ_HISTORY_KEY, JSON.stringify(history));
      setStreakInfo(calculateStreakInfo(history));
    } catch (error) {
      console.error('Error saving result to history:', error);
    }
  };

  const getGradeMessage = () => {
    if (percentage === 100) return 'Perfect Score!';
    if (percentage >= 90) return 'Excellent!';
    if (percentage >= 80) return 'Great Job!';
    if (percentage >= 70) return 'Good Work!';
    if (percentage >= 60) return 'Not Bad!';
    return 'Keep Practicing!';
  };

  const getGradeColor = () => {
    if (percentage >= 90) return '#4CAF50';
    if (percentage >= 70) return '#8BC34A';
    if (percentage >= 50) return '#FF9800';
    return '#f44336';
  };

  if (!resultParams) {
    return (
      <View style={styles.container}>
        <Text>Loading...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <View style={[styles.scoreCard, { borderColor: getGradeColor() }]}>
          <Text style={styles.gradeMessage}>{getGradeMessage()}</Text>
          <Text style={[styles.percentageText, { color: getGradeColor() }]}>
            {percentage}%
          </Text>
          <Text style={styles.scoreDetail}>
            {correctCount} / {totalQuestions} correct
          </Text>
        </View>

        {streakInfo && (
          <View style={styles.streakCard}>
            <Text style={styles.streakTitle}>Streak update</Text>
            <View style={styles.streakRow}>
              <View style={styles.streakStat}>
                <Text style={styles.streakValue}>{streakInfo.currentStreak}</Text>
                <Text style={styles.streakLabel}>Current streak</Text>
              </View>
              <View style={styles.streakStat}>
                <Text style={styles.streakValue}>{streakInfo.repairsAvailable}</Text>
                <Text style={styles.streakLabel}>Repairs ready</Text>
              </View>
            </View>
            <Text style={styles.streakMessage}>{streakInfo.statusMessage}</Text>
            <Text style={styles.streakHint}>
              Earn 1 repair every {STREAK_REPAIR_EVERY_ACTIVE_DAYS} active days.
            </Text>
          </View>
        )}

        {wrongAnswers.length > 0 && (
          <View style={styles.reviewSection}>
            <Text style={styles.reviewTitle}>Review Incorrect Answers</Text>
            {wrongAnswers.map((item, index) => (
              <View key={index} style={styles.wrongAnswerCard}>
                <Text style={styles.wrongAnswerQuestion}>{item.question}</Text>
                <View style={styles.answerRow}>
                  <View style={styles.answerColumn}>
                    <Text style={styles.answerLabel}>Your Answer:</Text>
                    <Text style={styles.wrongAnswerText}>{item.userAnswer}</Text>
                  </View>
                  <View style={styles.answerColumn}>
                    <Text style={styles.answerLabel}>Correct Answer:</Text>
                    <Text style={styles.correctAnswerText}>{item.correctAnswer}</Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}

        <View style={styles.rangeInfo}>
          <Text style={styles.rangeTitle}>Quiz Settings</Text>
          <Text style={styles.rangeText}>
            Range 1: {range1.min} - {range1.max}
          </Text>
          <Text style={styles.rangeText}>
            Range 2: {range2.min} - {range2.max}
          </Text>
          <Text style={styles.rangeText}>Questions: {totalQuestions}</Text>
        </View>

        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.navigate('Home')}
        >
          <Text style={styles.buttonText}>New Quiz</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.secondaryButton]}
          onPress={() => navigation.navigate('History')}
        >
          <Text style={styles.buttonText}>View History</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.analyticsButton]}
          onPress={() => navigation.navigate('Analytics')}
        >
          <Text style={styles.buttonText}>View Trends & Streaks</Text>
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
  scoreCard: {
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 30,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  gradeMessage: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  percentageText: {
    fontSize: 64,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  scoreDetail: {
    fontSize: 18,
    color: '#666',
  },
  streakCard: {
    backgroundColor: '#EEF2FF',
    borderRadius: 15,
    padding: 18,
    marginBottom: 20,
  },
  streakTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#312E81',
    marginBottom: 12,
  },
  streakRow: {
    flexDirection: 'row',
    gap: 12,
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
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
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
  reviewSection: {
    marginBottom: 20,
  },
  reviewTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  wrongAnswerCard: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 20,
    marginBottom: 15,
    borderLeftWidth: 4,
    borderLeftColor: '#f44336',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  wrongAnswerQuestion: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
    textAlign: 'center',
  },
  answerRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  answerColumn: {
    alignItems: 'center',
  },
  answerLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  wrongAnswerText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#f44336',
  },
  correctAnswerText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  rangeInfo: {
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
  rangeTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  rangeText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 5,
  },
  button: {
    backgroundColor: '#4CAF50',
    borderRadius: 10,
    padding: 18,
    alignItems: 'center',
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  secondaryButton: {
    backgroundColor: '#2196F3',
  },
  analyticsButton: {
    backgroundColor: '#7C3AED',
  },
  buttonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
