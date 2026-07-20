export const QUIZ_HISTORY_KEY = 'quizHistory';
export const STREAK_REPAIR_EVERY_ACTIVE_DAYS = 2;

const DAY_MS = 24 * 60 * 60 * 1000;
const GRAPH_COLORS = ['#2563EB', '#16A34A', '#EA580C', '#9333EA', '#DC2626', '#0891B2'];

const getValidDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const getLocalDayStart = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

const getLocalDayNumber = (date) => Math.floor(getLocalDayStart(date).getTime() / DAY_MS);

const isFiniteNumber = (value) => typeof value === 'number' && Number.isFinite(value);

const getQuestions = (historyItem) => (Array.isArray(historyItem?.allQuestions) ? historyItem.allQuestions : []);

const questionMatchesTable = (question, table) =>
  Number(question?.num1) === table || Number(question?.num2) === table;

const formatGraphTick = (date) =>
  date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

const formatGraphDayDetail = (date) =>
  date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

const addDays = (date, days) => {
  const nextDate = new Date(date);
  nextDate.setDate(nextDate.getDate() + days);
  return getLocalDayStart(nextDate);
};

const isFirstTryCorrect = (question) => {
  const attempts = Number(question?.attempts);

  if (Number.isFinite(attempts)) {
    return question?.isCorrect && attempts === 1;
  }

  return Boolean(question?.isCorrect);
};

const getMetricValue = (questions, metric) => {
  if (questions.length === 0) {
    return null;
  }

  if (metric === 'accuracy') {
    const correctCount = questions.filter(isFirstTryCorrect).length;
    return Math.round((correctCount / questions.length) * 100);
  }

  const validTimes = questions
    .map((question) => Number(question?.timeSeconds))
    .filter((timeSeconds) => Number.isFinite(timeSeconds) && timeSeconds >= 0);

  if (validTimes.length === 0) {
    return null;
  }

  const averageTime =
    validTimes.reduce((sum, timeSeconds) => sum + timeSeconds, 0) / validTimes.length;

  return Math.round(averageTime * 10) / 10;
};

export const formatQuizDate = (isoString) => {
  const date = getValidDate(isoString);

  if (!date) {
    return 'Unknown date';
  }

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

export const formatMetricValue = (value, metric) => {
  if (!isFiniteNumber(value)) {
    return '--';
  }

  if (metric === 'accuracy') {
    return `${Math.round(value)}%`;
  }

  return `${value.toFixed(1)}s`;
};

export const getScoreColor = (percentage) => {
  if (percentage >= 90) return '#4CAF50';
  if (percentage >= 70) return '#8BC34A';
  if (percentage >= 50) return '#FF9800';
  return '#f44336';
};

export const calculateOverallStats = (history) => {
  if (!Array.isArray(history) || history.length === 0) {
    return null;
  }

  const totalQuizzes = history.length;
  const avgPercentage =
    history.reduce((sum, item) => sum + Number(item?.percentage || 0), 0) / totalQuizzes;
  const totalQuestions = history.reduce((sum, item) => sum + Number(item?.totalQuestions || 0), 0);
  const totalCorrect = history.reduce((sum, item) => sum + Number(item?.correctCount || 0), 0);
  const bestScore = Math.max(...history.map((item) => Number(item?.percentage || 0)));

  return {
    totalQuizzes,
    avgPercentage: Math.round(avgPercentage),
    totalQuestions,
    totalCorrect,
    bestScore,
  };
};

export const calculateStreakInfo = (
  history,
  repairEveryActiveDays = STREAK_REPAIR_EVERY_ACTIVE_DAYS
) => {
  const activeDayNumbers = [...new Set(
    (Array.isArray(history) ? history : [])
      .map((item) => getValidDate(item?.date))
      .filter(Boolean)
      .map((date) => getLocalDayNumber(date))
  )].sort((a, b) => a - b);

  if (activeDayNumbers.length === 0) {
    return {
      activeDays: 0,
      currentStreak: 0,
      bestStreak: 0,
      repairsAvailable: 0,
      repairsEarned: 0,
      repairsUsed: 0,
      progressToNextRepair: 0,
      repairEveryActiveDays,
      statusMessage: 'Finish a quiz to start your streak.',
      lastActiveDateLabel: null,
    };
  }

  let activeDaysCount = 1;
  let repairsAvailable = repairEveryActiveDays > 0 && activeDaysCount % repairEveryActiveDays === 0 ? 1 : 0;
  let repairsUsed = 0;
  let segmentStart = activeDayNumbers[0];
  let latestSegmentLength = 1;
  let bestStreak = 1;

  for (let index = 1; index < activeDayNumbers.length; index += 1) {
    const dayNumber = activeDayNumbers[index];
    const previousDayNumber = activeDayNumbers[index - 1];
    const gap = Math.max(0, dayNumber - previousDayNumber - 1);

    if (gap > 0) {
      if (gap <= repairsAvailable) {
        repairsAvailable -= gap;
        repairsUsed += gap;
      } else {
        segmentStart = dayNumber;
      }
    }

    latestSegmentLength = dayNumber - segmentStart + 1;
    bestStreak = Math.max(bestStreak, latestSegmentLength);

    activeDaysCount += 1;
    if (repairEveryActiveDays > 0 && activeDaysCount % repairEveryActiveDays === 0) {
      repairsAvailable += 1;
    }
  }

  const today = new Date();
  const todayDayNumber = getLocalDayNumber(today);
  const latestActiveDayNumber = activeDayNumbers[activeDayNumbers.length - 1];
  const completedMissedDays = Math.max(0, todayDayNumber - 1 - latestActiveDayNumber);
  const streakIsBroken = completedMissedDays > repairsAvailable;
  const repairsUsedToProtectCurrentStreak = streakIsBroken
    ? 0
    : Math.min(repairsAvailable, completedMissedDays);
  const currentStreak = streakIsBroken
    ? 0
    : latestSegmentLength + repairsUsedToProtectCurrentStreak;
  const finalRepairsAvailable = repairsAvailable - repairsUsedToProtectCurrentStreak;
  const repairsEarned = repairsUsed + repairsAvailable;
  const progressToNextRepair = repairEveryActiveDays > 0 ? activeDaysCount % repairEveryActiveDays : 0;
  const lastActiveDate = getValidDate(
    (Array.isArray(history) ? history : [])
      .map((item) => getValidDate(item?.date))
      .filter(Boolean)
      .sort((a, b) => b - a)[0]
  );

  let statusMessage = 'Play today to keep your streak going.';

  if (latestActiveDayNumber === todayDayNumber) {
    statusMessage = 'Nice work - your streak is active today.';
  } else if (completedMissedDays > 0 && repairsUsedToProtectCurrentStreak === completedMissedDays) {
    statusMessage = 'A streak repair is currently covering your missed day.';
  } else if (completedMissedDays > 0) {
    statusMessage = 'Your streak paused - complete a quiz to start a new run.';
  }

  return {
    activeDays: activeDaysCount,
    currentStreak,
    bestStreak: Math.max(bestStreak, currentStreak),
    repairsAvailable: finalRepairsAvailable,
    repairsEarned,
    repairsUsed: repairsUsed + repairsUsedToProtectCurrentStreak,
    progressToNextRepair,
    repairEveryActiveDays,
    statusMessage,
    lastActiveDateLabel: lastActiveDate ? formatQuizDate(lastActiveDate.toISOString()) : null,
  };
};

export const getAvailableTables = (history) => {
  const tables = new Set();

  (Array.isArray(history) ? history : []).forEach((item) => {
    getQuestions(item).forEach((question) => {
      [Number(question?.num1), Number(question?.num2)].forEach((value) => {
        if (Number.isInteger(value) && value >= 0) {
          tables.add(value);
        }
      });
    });
  });

  return [...tables].sort((a, b) => a - b);
};

export const getDefaultSelectedTables = (tables) => {
  if (!Array.isArray(tables) || tables.length === 0) {
    return [];
  }

  const preferredTables = [2, 3, 4, 5].filter((table) => tables.includes(table));

  if (preferredTables.length >= 2) {
    return preferredTables;
  }

  return tables.slice(0, Math.min(4, tables.length));
};

export const buildDailyAnalyticsData = (history, selectedTables, includeAggregate) => {
  const uniqueSelectedTables = [...new Set(
    (Array.isArray(selectedTables) ? selectedTables : []).filter((table) => Number.isInteger(table))
  )].sort((a, b) => a - b);

  const datedHistory = (Array.isArray(history) ? history : [])
    .map((item) => ({ item, date: getValidDate(item?.date) }))
    .filter(({ date }) => Boolean(date))
    .sort((left, right) => left.date - right.date);

  const baseSeries = uniqueSelectedTables.map((table, index) => ({
    key: `table-${table}`,
    label: `${table}x`,
    color: GRAPH_COLORS[index % GRAPH_COLORS.length],
    table,
  }));

  const series = includeAggregate && uniqueSelectedTables.length > 0
    ? [{ key: 'aggregate', label: 'All selected', color: '#111827', isAggregate: true }]
    : baseSeries;

  if (datedHistory.length === 0 || series.length === 0) {
    return {
      points: [],
      series: [],
    };
  }

  const questionsByDay = new Map();

  datedHistory.forEach(({ item, date }) => {
    const dayStart = getLocalDayStart(date);
    const dayKey = getLocalDayNumber(dayStart);
    const existingDay = questionsByDay.get(dayKey) || {
      date: dayStart,
      questions: [],
    };

    existingDay.questions.push(...getQuestions(item));
    questionsByDay.set(dayKey, existingDay);
  });

  const sortedDays = [...questionsByDay.values()].sort((left, right) => left.date - right.date);
  const firstDay = sortedDays[0].date;
  const lastDay = sortedDays[sortedDays.length - 1].date;
  const points = [];

  for (let day = firstDay; day <= lastDay; day = addDays(day, 1)) {
    const dayKey = getLocalDayNumber(day);
    const questions = questionsByDay.get(dayKey)?.questions || [];
    const values = {};

    series.forEach((seriesItem) => {
      const matchingQuestions = seriesItem.isAggregate
        ? questions.filter((question) =>
            uniqueSelectedTables.some((table) => questionMatchesTable(question, table))
          )
        : questions.filter((question) => questionMatchesTable(question, seriesItem.table));

      values[seriesItem.key] = {
        accuracy: getMetricValue(matchingQuestions, 'accuracy'),
        speed: getMetricValue(matchingQuestions, 'speed'),
      };
    });

    points.push({
      date: day.toISOString(),
      detailLabel: formatGraphDayDetail(day),
      shortLabel: formatGraphTick(day),
      values,
    });
  }

  const filteredSeries = series.filter((seriesItem) =>
    points.some((point) => {
      const pointValue = point.values[seriesItem.key];

      return isFiniteNumber(pointValue?.accuracy) || isFiniteNumber(pointValue?.speed);
    })
  );

  return {
    points,
    series: filteredSeries,
  };
};
