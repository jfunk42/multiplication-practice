import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  Platform,
} from 'react-native';

export default function QuizScreen({ route, navigation }) {
  const { range1, range2, numQuestions } = route.params;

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
    generateQuestions();
  }, []);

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
    const userNum = parseInt(userAnswer);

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

    const updatedAllResults = [...allQuestionResults, newQuestionResult];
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

  if (questions.length === 0) {
    return (
      <View style={styles.container}>
        <Text>Loading...</Text>
      </View>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.progressContainer}>
          <Text style={styles.progressText}>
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

        <View style={styles.scoreContainer}>
          <Text style={styles.scoreText}>Score: {correctCount}</Text>
        </View>

        <View style={styles.questionCard}>
          <Text style={styles.questionText}>
            {currentQuestion.num1} × {currentQuestion.num2} = ?
          </Text>

          <View style={styles.answerDisplay}>
            <Text style={styles.answerDisplayText}>
              {userAnswer || '?'}
            </Text>
          </View>

          {feedback ? (
            <View style={[styles.feedbackContainer, { backgroundColor: feedbackColor }]}>
              <Text style={styles.feedbackText}>{feedback}</Text>
            </View>
          ) : (
            <View style={styles.attemptsContainer}>
              <Text style={styles.attemptsText}>
                {attempts === 1 ? 'Attempt' : 'Attempts'}: {attempts} / 3
              </Text>
            </View>
          )}

          {attempts > 0 && attempts < 3 && !questions[currentQuestionIndex].solved && (
            <View style={styles.scratchPadContainer}>
              <Text style={styles.scratchPadLabel}>Scratch Pad:</Text>
              <TextInput
                style={styles.scratchPadInput}
                value={scratchPad}
                onChangeText={setScratchPad}
                placeholder="Work it out here..."
                multiline
                numberOfLines={3}
              />
            </View>
          )}

          <TouchableOpacity
            style={styles.submitButton}
            onPress={handleSubmit}
            disabled={attempts >= 3 && !questions[currentQuestionIndex].solved}
          >
            <Text style={styles.submitButtonText}>Submit Answer</Text>
          </TouchableOpacity>

          <View style={styles.keypadContainer}>
            <View style={styles.keypadRow}>
              {['7', '8', '9'].map((num) => (
                <TouchableOpacity
                  key={num}
                  style={styles.keypadButton}
                  onPress={() => handleKeypadPress(num)}
                >
                  <Text style={styles.keypadButtonText}>{num}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.keypadRow}>
              {['4', '5', '6'].map((num) => (
                <TouchableOpacity
                  key={num}
                  style={styles.keypadButton}
                  onPress={() => handleKeypadPress(num)}
                >
                  <Text style={styles.keypadButtonText}>{num}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.keypadRow}>
              {['1', '2', '3'].map((num) => (
                <TouchableOpacity
                  key={num}
                  style={styles.keypadButton}
                  onPress={() => handleKeypadPress(num)}
                >
                  <Text style={styles.keypadButtonText}>{num}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.keypadRow}>
              <TouchableOpacity
                style={[styles.keypadButton, styles.keypadButtonSecondary]}
                onPress={() => handleKeypadPress('clear')}
              >
                <Text style={styles.keypadButtonText}>Clear</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.keypadButton}
                onPress={() => handleKeypadPress('0')}
              >
                <Text style={styles.keypadButtonText}>0</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.keypadButton, styles.keypadButtonSecondary]}
                onPress={() => handleKeypadPress('delete')}
              >
                <Text style={styles.keypadButtonText}>⌫</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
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
    flex: 1,
    padding: 20,
  },
  progressContainer: {
    marginBottom: 20,
  },
  progressText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 8,
    textAlign: 'center',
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
    padding: 15,
    marginBottom: 20,
    alignItems: 'center',
  },
  scoreText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
  },
  questionCard: {
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  questionText: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 30,
  },
  answerDisplay: {
    borderWidth: 2,
    borderColor: '#4CAF50',
    borderRadius: 10,
    padding: 15,
    backgroundColor: '#fafafa',
    marginBottom: 20,
    minHeight: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  answerDisplayText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#333',
  },
  feedbackContainer: {
    borderRadius: 8,
    padding: 15,
    marginBottom: 20,
  },
  feedbackText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  attemptsContainer: {
    padding: 15,
    marginBottom: 20,
  },
  attemptsText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  submitButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 10,
    padding: 18,
    alignItems: 'center',
    marginBottom: 15,
  },
  submitButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  scratchPadContainer: {
    backgroundColor: '#fff9e6',
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#ffe082',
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
    fontSize: 16,
    minHeight: 70,
    textAlignVertical: 'top',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  keypadContainer: {
    marginBottom: 15,
  },
  keypadRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  keypadButton: {
    flex: 1,
    backgroundColor: '#4CAF50',
    padding: 15,
    marginHorizontal: 5,
    borderRadius: 10,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  keypadButtonSecondary: {
    backgroundColor: '#757575',
  },
  keypadButtonText: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
  },
});
