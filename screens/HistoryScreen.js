import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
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
  calculateOverallStats,
  calculateStreakInfo,
  formatQuizDate,
  getScoreColor,
} from '../utils/progressUtils';

export default function HistoryScreen({ navigation }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedItems, setExpandedItems] = useState({});
  const [expandedAllQuestions, setExpandedAllQuestions] = useState({});

  useEffect(() => {
    loadHistory();

    const unsubscribe = navigation.addListener('focus', () => {
      loadHistory();
    });

    return unsubscribe;
  }, [navigation]);

  const loadHistory = async () => {
      try {
        const existingHistory = await AsyncStorage.getItem(QUIZ_HISTORY_KEY);
        if (existingHistory) {
          setHistory(JSON.parse(existingHistory));
        } else {
          setHistory([]);
        }
      } catch (error) {
        console.error('Error loading history:', error);
    } finally {
      setLoading(false);
    }
  };

  const clearHistory = async () => {
    // Use window.confirm for web compatibility
    const confirmed = Platform.OS === 'web'
      ? window.confirm('Are you sure you want to clear all performance history?')
      : await new Promise((resolve) => {
          Alert.alert(
            'Clear History',
            'Are you sure you want to clear all performance history?',
            [
              {
                text: 'Cancel',
                style: 'cancel',
                onPress: () => resolve(false),
              },
              {
                text: 'Clear',
                style: 'destructive',
                onPress: () => resolve(true),
              },
            ]
          );
        });

    if (confirmed) {
      try {
        await AsyncStorage.removeItem(QUIZ_HISTORY_KEY);
        setHistory([]);
      } catch (error) {
        console.error('Error clearing history:', error);
        if (Platform.OS === 'web') {
          alert('Failed to clear history');
        } else {
          Alert.alert('Error', 'Failed to clear history');
        }
      }
    }
  };

  const toggleWrongAnswers = (index) => {
    setExpandedItems(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  const toggleAllQuestions = (index) => {
    setExpandedAllQuestions(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  const formatTime = (seconds) => {
    if (seconds < 60) {
      return `${seconds}s`;
    }
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  const getQuestionBackgroundColor = (question) => {
    if (!question.isCorrect) {
      return '#ffebee'; // Red for wrong answers
    } else if (question.attempts > 1) {
      return '#fff9c4'; // Yellow for correct but multiple attempts
    } else {
      return '#e8f5e9'; // Green for correct on first attempt
    }
  };

  const stats = calculateOverallStats(history);
  const streakInfo = calculateStreakInfo(history);

  if (loading) {
    return (
      <View style={styles.container}>
        <Text>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {stats && (
          <View style={styles.statsCard}>
            <Text style={styles.statsTitle}>Overall Statistics</Text>
            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.totalQuizzes}</Text>
                <Text style={styles.statLabel}>Total Quizzes</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: getScoreColor(stats.avgPercentage) }]}>
                  {stats.avgPercentage}%
                </Text>
                <Text style={styles.statLabel}>Avg Score</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: getScoreColor(stats.bestScore) }]}>
                  {stats.bestScore}%
                </Text>
                <Text style={styles.statLabel}>Best Score</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>
                  {stats.totalCorrect}/{stats.totalQuestions}
                </Text>
                <Text style={styles.statLabel}>Total Correct</Text>
              </View>
            </View>
          </View>
        )}

        <View style={styles.streakCard}>
          <Text style={styles.streakTitle}>Streak Tracking</Text>
          <View style={styles.streakGrid}>
            <View style={styles.streakItem}>
              <Text style={styles.streakValue}>{streakInfo.currentStreak}</Text>
              <Text style={styles.streakLabel}>Current streak</Text>
            </View>
            <View style={styles.streakItem}>
              <Text style={styles.streakValue}>{streakInfo.bestStreak}</Text>
              <Text style={styles.streakLabel}>Best streak</Text>
            </View>
            <View style={styles.streakItem}>
              <Text style={styles.streakValue}>{streakInfo.repairsAvailable}</Text>
              <Text style={styles.streakLabel}>Repairs ready</Text>
            </View>
            <View style={styles.streakItem}>
              <Text style={styles.streakValue}>{streakInfo.activeDays}</Text>
              <Text style={styles.streakLabel}>Active days</Text>
            </View>
          </View>
          <Text style={styles.streakMessage}>{streakInfo.statusMessage}</Text>
          <Text style={styles.streakHint}>
            Earn 1 repair every {STREAK_REPAIR_EVERY_ACTIVE_DAYS} active days.
          </Text>
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[styles.actionButton, styles.homeButton]}
            onPress={() => navigation.navigate('Home')}
          >
            <Text style={styles.actionButtonText}>🏠 Back to Home</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.analyticsButton]}
            onPress={() => navigation.navigate('Analytics')}
          >
            <Text style={styles.actionButtonText}>📈 Trends & Streaks</Text>
          </TouchableOpacity>
        </View>

        {history.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No quiz history yet</Text>
            <Text style={styles.emptySubtext}>
              Complete a quiz to see your performance history
            </Text>
          </View>
        ) : (
          <View style={styles.historyList}>
            <View style={styles.listHeader}>
              <Text style={styles.listHeaderText}>Recent Quizzes</Text>
              <TouchableOpacity onPress={clearHistory}>
                <Text style={styles.clearButton}>Clear All</Text>
              </TouchableOpacity>
            </View>

            {history.map((item, index) => (
                <View key={index} style={styles.historyCard}>
                  <View style={styles.historyHeader}>
                    <Text style={styles.historyDate}>{formatQuizDate(item.date)}</Text>
                    <View
                      style={[
                        styles.percentageBadge,
                      { backgroundColor: getScoreColor(item.percentage) },
                    ]}
                  >
                    <Text style={styles.percentageText}>{item.percentage}%</Text>
                  </View>
                </View>

                <View style={styles.historyDetails}>
                  <Text style={styles.historyScore}>
                    Score: {item.correctCount} / {item.totalQuestions}
                  </Text>
                  <Text style={styles.historyRange}>
                    Ranges: {item.range1.min}-{item.range1.max} × {item.range2.min}-
                    {item.range2.max}
                  </Text>
                  {item.wrongAnswersCount > 0 && (
                    <>
                      <TouchableOpacity
                        style={styles.showWrongButton}
                        onPress={() => toggleWrongAnswers(index)}
                      >
                        <Text style={styles.historyWrong}>
                          {item.wrongAnswersCount} incorrect{' '}
                          {item.wrongAnswersCount === 1 ? 'answer' : 'answers'}
                        </Text>
                        <Text style={styles.showHideText}>
                          {expandedItems[index] ? ' ▼ Hide' : ' ▶ Show'}
                        </Text>
                      </TouchableOpacity>

                      {expandedItems[index] && item.wrongAnswers && (
                        <View style={styles.wrongAnswersContainer}>
                          {item.wrongAnswers.map((wrong, wIndex) => (
                            <View key={wIndex} style={styles.wrongAnswerItem}>
                              <Text style={styles.wrongQuestion}>
                                {wrong.num1} × {wrong.num2} = ?
                              </Text>
                              <View style={styles.wrongAnswerDetails}>
                                <Text style={styles.wrongUserAnswer}>
                                  Your answer: {wrong.userAnswer}
                                </Text>
                                <Text style={styles.wrongCorrectAnswer}>
                                  Correct: {wrong.correctAnswer}
                                </Text>
                              </View>
                            </View>
                          ))}
                        </View>
                      )}
                    </>
                  )}

                  {item.allQuestions && item.allQuestions.length > 0 && (
                    <>
                      <TouchableOpacity
                        style={styles.showAllQuestionsButton}
                        onPress={() => toggleAllQuestions(index)}
                      >
                        <Text style={styles.allQuestionsText}>
                          📊 View All Questions & Timing
                        </Text>
                        <Text style={styles.showHideText}>
                          {expandedAllQuestions[index] ? ' ▼ Hide' : ' ▶ Show'}
                        </Text>
                      </TouchableOpacity>

                      {expandedAllQuestions[index] && (
                        <View style={styles.allQuestionsContainer}>
                          {item.allQuestions.map((q, qIndex) => (
                            <View key={qIndex} style={[
                              styles.questionItem,
                              { backgroundColor: getQuestionBackgroundColor(q) }
                            ]}>
                              <View style={styles.questionHeader}>
                                <Text style={styles.questionNumber}>Q{qIndex + 1}</Text>
                                <Text style={styles.questionTime}>⏱️ {formatTime(q.timeSeconds)}</Text>
                              </View>
                              <Text style={styles.questionText}>
                                {q.num1} × {q.num2} = ?
                              </Text>
                              <View style={styles.questionAnswers}>
                                <Text style={[
                                  styles.questionAnswer,
                                  { color: q.isCorrect ? (q.attempts > 1 ? '#F57C00' : '#4CAF50') : '#f44336' }
                                ]}>
                                  Your answer: {q.userAnswer}
                                </Text>
                                {!q.isCorrect && (
                                  <Text style={styles.questionCorrectAnswer}>
                                    Correct: {q.correctAnswer}
                                  </Text>
                                )}
                                <Text style={styles.questionAttempts}>
                                  Attempt: {q.attempts}
                                </Text>
                              </View>
                            </View>
                          ))}
                        </View>
                      )}
                    </>
                  )}
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollView: {
    flex: 1,
    padding: 20,
  },
  statsCard: {
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  streakCard: {
    backgroundColor: '#EEF2FF',
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
  },
  streakTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#312E81',
    marginBottom: 15,
    textAlign: 'center',
  },
  streakGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  streakItem: {
    width: '48%',
    alignItems: 'center',
    marginBottom: 12,
    padding: 14,
    borderRadius: 12,
    backgroundColor: 'white',
  },
  streakValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#4338CA',
    marginBottom: 5,
  },
  streakLabel: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
  },
  streakMessage: {
    fontSize: 14,
    color: '#1F2937',
    fontWeight: '600',
    marginTop: 4,
    marginBottom: 4,
  },
  streakHint: {
    fontSize: 13,
    color: '#6B7280',
  },
  statsTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
    textAlign: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statItem: {
    width: '48%',
    alignItems: 'center',
    marginBottom: 15,
    padding: 15,
    backgroundColor: '#f9f9f9',
    borderRadius: 10,
  },
  statValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2196F3',
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#999',
    marginBottom: 10,
  },
  emptySubtext: {
    fontSize: 16,
    color: '#bbb',
    textAlign: 'center',
  },
  historyList: {
    marginBottom: 20,
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  listHeaderText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  clearButton: {
    color: '#f44336',
    fontSize: 16,
    fontWeight: '600',
  },
  historyCard: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  historyDate: {
    fontSize: 14,
    color: '#666',
  },
  percentageBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  percentageText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
  historyDetails: {
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingTop: 10,
  },
  historyScore: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 5,
  },
  historyRange: {
    fontSize: 14,
    color: '#666',
    marginBottom: 3,
  },
  historyWrong: {
    fontSize: 14,
    color: '#f44336',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  actionButton: {
    flex: 1,
    borderRadius: 10,
    padding: 15,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  homeButton: {
    backgroundColor: '#4CAF50',
  },
  analyticsButton: {
    backgroundColor: '#7C3AED',
  },
  actionButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  showWrongButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 5,
  },
  showHideText: {
    fontSize: 14,
    color: '#2196F3',
    fontWeight: '600',
  },
  wrongAnswersContainer: {
    marginTop: 10,
    backgroundColor: '#fff5f5',
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: '#ffcdd2',
  },
  wrongAnswerItem: {
    marginBottom: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#ffcdd2',
  },
  wrongQuestion: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  wrongAnswerDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
  },
  wrongUserAnswer: {
    fontSize: 14,
    color: '#f44336',
  },
  wrongCorrectAnswer: {
    fontSize: 14,
    color: '#4CAF50',
    fontWeight: '600',
  },
  showAllQuestionsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  allQuestionsText: {
    fontSize: 14,
    color: '#2196F3',
    fontWeight: '600',
  },
  allQuestionsContainer: {
    marginTop: 10,
    backgroundColor: '#fafafa',
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  questionItem: {
    marginBottom: 10,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  questionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  questionNumber: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#666',
  },
  questionTime: {
    fontSize: 14,
    color: '#666',
  },
  questionText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  questionAnswers: {
    paddingLeft: 10,
  },
  questionAnswer: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 3,
  },
  questionCorrectAnswer: {
    fontSize: 14,
    color: '#4CAF50',
    fontWeight: '600',
    marginBottom: 3,
  },
  questionAttempts: {
    fontSize: 12,
    color: '#999',
  },
});
