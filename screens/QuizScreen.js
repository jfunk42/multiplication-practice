import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

export default function QuizScreen({ route, navigation }) {
  const quizParams = route?.params;
  const range1 = quizParams?.range1;
  const range2 = quizParams?.range2;
  const numQuestions = quizParams?.numQuestions;
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const isCompactLayout = height < 820;

  const [questions, setQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [feedbackColor, setFeedbackColor] = useState('');
  const [wrongAnswers, setWrongAnswers] = useState([]);
  const [correctCount, setCorrectCount] = useState(0);
  const [scratchPad, setScratchPad] = useState('');
  const [questionStartTime, setQuestionStartTime] = useState(null);
  const [allQuestionResults, setAllQuestionResults] = useState([]);

  useEffect(() => {
    if (!quizParams) {
      navigation.replace('Home');
      return;
    }

    generateQuestions();
  }, [navigation, quizParams]);

  useEffect(() => {
    if (questions.length > 0) {
      setQuestionStartTime(Date.now());
    }
  }, [currentQuestionIndex, questions]);

  const generateQuestions = () => {
    const newQuestions = [];
    for (let i = 0; i < numQuestions; i++) {
      const num1 = randomInRange(range1.min, range1.max);
      const num2 = randomInRange(range2.min, range2.max);
      newQuestions.push({
        num1,
        num2,
        answer: num1 * num2,
        userAttempts: 0,
        solved: false,
      });
    }
    setQuestions(newQuestions);
  };

  const randomInRange = (min, max) => {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  };

  const checkAnswer = () => {
    if (!userAnswer.trim()) {
      setFeedback('Please enter an answer');
      setFeedbackColor('#FF9800');
      return;
    }

    const currentQuestion = questions[currentQuestionIndex];
    const userNum = parseInt(userAnswer, 10);

    if (isNaN(userNum)) {
      setFeedback('Please enter a valid number');
      setFeedbackColor('#FF9800');
      return;
    }

    const timeElapsed = Math.round((Date.now() - questionStartTime) / 1000);
    const newAttempts = attempts + 1;
    setAttempts(newAttempts);

    const newQuestionResult = {
      num1: currentQuestion.num1,
      num2: currentQuestion.num2,
      correctAnswer: currentQuestion.answer,
      userAnswer: userNum,
      isCorrect: userNum === currentQuestion.answer,
      attempts: newAttempts,
      timeSeconds: timeElapsed,
    };

    const updatedAllResults = [...allQuestionResults];
    updatedAllResults[currentQuestionIndex] = newQuestionResult;
    setAllQuestionResults(updatedAllResults);

    if (userNum === currentQuestion.answer) {
      setFeedback('Correct!');
      setFeedbackColor('#4CAF50');

      const updatedQuestions = [...questions];
      updatedQuestions[currentQuestionIndex].solved = true;
      updatedQuestions[currentQuestionIndex].userAttempts = newAttempts;
      setQuestions(updatedQuestions);

      // Only count as correct if answered on first try
      if (newAttempts === 1) {
        setCorrectCount(prev => prev + 1);
      }

      // Calculate correct count from results
      const firstTryCorrect = updatedAllResults.filter(r => r.isCorrect && r.attempts === 1).length;

      setTimeout(() => {
        moveToNextQuestion(updatedAllResults, undefined, firstTryCorrect);
      }, 1000);
    } else {
      if (newAttempts >= 3) {
        setFeedback(`Wrong! The correct answer is ${currentQuestion.answer}`);
        setFeedbackColor('#f44336');

        const updatedQuestions = [...questions];
        updatedQuestions[currentQuestionIndex].userAttempts = newAttempts;
        setQuestions(updatedQuestions);

        const newWrongAnswer = {
          question: `${currentQuestion.num1} × ${currentQuestion.num2}`,
          num1: currentQuestion.num1,
          num2: currentQuestion.num2,
          correctAnswer: currentQuestion.answer,
          userAnswer: userNum,
        };

        const updatedWrongAnswers = [...wrongAnswers, newWrongAnswer];
        setWrongAnswers(updatedWrongAnswers);

        setTimeout(() => {
          moveToNextQuestion(updatedAllResults, updatedWrongAnswers);
        }, 2000);
      } else {
        const remainingAttempts = 3 - newAttempts;
        setFeedback(
          `Wrong! ${remainingAttempts} ${remainingAttempts === 1 ? 'attempt' : 'attempts'} remaining`
        );
        setFeedbackColor('#FF9800');

        // Clear answer field after wrong submission
        setUserAnswer('');
      }
    }
  };

  const moveToNextQuestion = (updatedResults, updatedWrongAnswers, newCorrectCount) => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      setUserAnswer('');
      setAttempts(0);
      setFeedback('');
      setFeedbackColor('');
      setScratchPad('');
      setQuestionStartTime(Date.now());
    } else {
      navigation.replace('Results', {
        totalQuestions: numQuestions,
        correctCount: newCorrectCount !== undefined ? newCorrectCount : correctCount,
        wrongAnswers: updatedWrongAnswers || wrongAnswers,
        allQuestionResults: updatedResults || allQuestionResults,
        range1,
        range2,
      });
    }
  };

  const handleSubmit = () => {
    checkAnswer();
  };

  const handleKeypadPress = (value) => {
    if (value === 'delete') {
      setUserAnswer(userAnswer.slice(0, -1));
    } else if (value === 'clear') {
      setUserAnswer('');
    } else {
      setUserAnswer(userAnswer + value);
    }
  };

  if (!quizParams || questions.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <Text>Loading...</Text>
      </SafeAreaView>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <View
        style={[
          styles.content,
          isCompactLayout && styles.contentCompact,
          { paddingBottom: Math.max(insets.bottom, 16) + 8 },
        ]}
      >
        <View style={styles.topRow}>
          <View style={styles.progressContainer}>
            <Text style={[styles.progressText, isCompactLayout && styles.progressTextCompact]}>
              Question {currentQuestionIndex + 1} of {numQuestions}
            </Text>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${((currentQuestionIndex + 1) / numQuestions) * 100}%`,
                  },
                ]}
              />
            </View>
          </View>
          <View style={[styles.scoreContainer, isCompactLayout && styles.scoreContainerCompact]}>
            <Text style={[styles.scoreLabel, isCompactLayout && styles.scoreLabelCompact]}>Score</Text>
            <Text style={[styles.scoreText, isCompactLayout && styles.scoreTextCompact]}>
              {correctCount}
            </Text>
          </View>
        </View>

        <View style={[styles.questionCard, isCompactLayout && styles.questionCardCompact]}>
          <View>
            <Text style={[styles.questionText, isCompactLayout && styles.questionTextCompact]}>
              {currentQuestion.num1} × {currentQuestion.num2} = ?
            </Text>

            <View style={[styles.answerDisplay, isCompactLayout && styles.answerDisplayCompact]}>
              <Text style={[styles.answerDisplayText, isCompactLayout && styles.answerDisplayTextCompact]}>
                {userAnswer || '?'}
              </Text>
            </View>

            {feedback ? (
              <View
                style={[
                  styles.feedbackContainer,
                  isCompactLayout && styles.feedbackContainerCompact,
                  { backgroundColor: feedbackColor },
                ]}
              >
                <Text style={[styles.feedbackText, isCompactLayout && styles.feedbackTextCompact]}>
                  {feedback}
                </Text>
              </View>
            ) : (
              <View style={[styles.attemptsContainer, isCompactLayout && styles.attemptsContainerCompact]}>
                <Text style={[styles.attemptsText, isCompactLayout && styles.attemptsTextCompact]}>
                  Attempt: {attempts} / 3
                </Text>
              </View>
            )}

            {attempts > 0 && attempts < 3 && !questions[currentQuestionIndex].solved && (
              <View style={[styles.scratchPadContainer, isCompactLayout && styles.scratchPadContainerCompact]}>
                <Text style={styles.scratchPadLabel}>Scratch Pad:</Text>
                <TextInput
                  style={[styles.scratchPadInput, isCompactLayout && styles.scratchPadInputCompact]}
                  value={scratchPad}
                  onChangeText={(text) => setScratchPad(text.replace(/[^0-9]/g, ''))}
                  keyboardType="number-pad"
                  placeholder="Work it out here..."
                  multiline
                  numberOfLines={isCompactLayout ? 2 : 3}
                />
              </View>
            )}
          </View>

          <View style={styles.controlsSection}>
            <TouchableOpacity
              style={[styles.submitButton, isCompactLayout && styles.submitButtonCompact]}
              onPress={handleSubmit}
              disabled={attempts >= 3 && !questions[currentQuestionIndex].solved}
            >
              <Text style={[styles.submitButtonText, isCompactLayout && styles.submitButtonTextCompact]}>
                Submit Answer
              </Text>
            </TouchableOpacity>

            <View style={styles.keypadContainer}>
              <View style={[styles.keypadRow, isCompactLayout && styles.keypadRowCompact]}>
                {['7', '8', '9'].map((num) => (
                  <TouchableOpacity
                    key={num}
                    style={[styles.keypadButton, isCompactLayout && styles.keypadButtonCompact]}
                    onPress={() => handleKeypadPress(num)}
                  >
                    <Text style={[styles.keypadButtonText, isCompactLayout && styles.keypadButtonTextCompact]}>
                      {num}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={[styles.keypadRow, isCompactLayout && styles.keypadRowCompact]}>
                {['4', '5', '6'].map((num) => (
                  <TouchableOpacity
                    key={num}
                    style={[styles.keypadButton, isCompactLayout && styles.keypadButtonCompact]}
                    onPress={() => handleKeypadPress(num)}
                  >
                    <Text style={[styles.keypadButtonText, isCompactLayout && styles.keypadButtonTextCompact]}>
                      {num}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={[styles.keypadRow, isCompactLayout && styles.keypadRowCompact]}>
                {['1', '2', '3'].map((num) => (
                  <TouchableOpacity
                    key={num}
                    style={[styles.keypadButton, isCompactLayout && styles.keypadButtonCompact]}
                    onPress={() => handleKeypadPress(num)}
                  >
                    <Text style={[styles.keypadButtonText, isCompactLayout && styles.keypadButtonTextCompact]}>
                      {num}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={[styles.keypadRow, isCompactLayout && styles.keypadRowCompact]}>
                <TouchableOpacity
                  style={[
                    styles.keypadButton,
                    styles.keypadButtonSecondary,
                    isCompactLayout && styles.keypadButtonCompact,
                  ]}
                  onPress={() => handleKeypadPress('clear')}
                >
                  <Text style={[styles.keypadButtonText, isCompactLayout && styles.keypadButtonTextCompact]}>
                    Clear
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.keypadButton, isCompactLayout && styles.keypadButtonCompact]}
                  onPress={() => handleKeypadPress('0')}
                >
                  <Text style={[styles.keypadButtonText, isCompactLayout && styles.keypadButtonTextCompact]}>
                    0
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.keypadButton,
                    styles.keypadButtonSecondary,
                    isCompactLayout && styles.keypadButtonCompact,
                  ]}
                  onPress={() => handleKeypadPress('delete')}
                >
                  <Text style={[styles.keypadButtonText, isCompactLayout && styles.keypadButtonTextCompact]}>
                    ⌫
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  contentCompact: {
    paddingHorizontal: 12,
    paddingTop: 8,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  progressContainer: {
    flex: 1,
    marginRight: 12,
  },
  progressText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 8,
    textAlign: 'center',
  },
  progressTextCompact: {
    fontSize: 14,
    marginBottom: 6,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4CAF50',
  },
  scoreContainer: {
    backgroundColor: '#2196F3',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
    minWidth: 84,
  },
  scoreContainerCompact: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    minWidth: 74,
  },
  scoreLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: 'white',
    opacity: 0.9,
  },
  scoreLabelCompact: {
    fontSize: 11,
  },
  scoreText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  scoreTextCompact: {
    fontSize: 20,
  },
  questionCard: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
    justifyContent: 'space-between',
  },
  questionCardCompact: {
    padding: 14,
  },
  questionText: {
    fontSize: 38,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 14,
  },
  questionTextCompact: {
    fontSize: 32,
    marginBottom: 10,
  },
  answerDisplay: {
    borderWidth: 2,
    borderColor: '#4CAF50',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: '#fafafa',
    marginBottom: 12,
    minHeight: 52,
    justifyContent: 'center',
    alignItems: 'center',
  },
  answerDisplayCompact: {
    minHeight: 46,
    paddingVertical: 8,
    marginBottom: 10,
  },
  answerDisplayText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
  },
  answerDisplayTextCompact: {
    fontSize: 24,
  },
  feedbackContainer: {
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
  },
  feedbackContainerCompact: {
    padding: 10,
  },
  feedbackText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  feedbackTextCompact: {
    fontSize: 14,
  },
  attemptsContainer: {
    paddingVertical: 10,
    marginBottom: 10,
  },
  attemptsContainerCompact: {
    paddingVertical: 8,
  },
  attemptsText: {
    fontSize: 15,
    color: '#666',
    textAlign: 'center',
  },
  attemptsTextCompact: {
    fontSize: 14,
  },
  controlsSection: {
    marginTop: 10,
  },
  submitButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 10,
  },
  submitButtonCompact: {
    paddingVertical: 12,
  },
  submitButtonText: {
    color: 'white',
    fontSize: 17,
    fontWeight: 'bold',
  },
  submitButtonTextCompact: {
    fontSize: 15,
  },
  scratchPadContainer: {
    backgroundColor: '#fff9e6',
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#ffe082',
  },
  scratchPadContainerCompact: {
    padding: 8,
  },
  scratchPadLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginBottom: 5,
  },
  scratchPadInput: {
    backgroundColor: 'white',
    borderRadius: 5,
    padding: 8,
    fontSize: 15,
    minHeight: 56,
    textAlignVertical: 'top',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  scratchPadInputCompact: {
    minHeight: 44,
    fontSize: 14,
  },
  keypadContainer: {
    marginBottom: 0,
  },
  keypadRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  keypadRowCompact: {
    marginBottom: 6,
  },
  keypadButton: {
    flex: 1,
    backgroundColor: '#4CAF50',
    paddingVertical: 12,
    marginHorizontal: 4,
    borderRadius: 10,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  keypadButtonCompact: {
    paddingVertical: 10,
    marginHorizontal: 3,
  },
  keypadButtonSecondary: {
    backgroundColor: '#757575',
  },
  keypadButtonText: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },
  keypadButtonTextCompact: {
    fontSize: 18,
  },
});
