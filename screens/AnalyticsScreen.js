import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import {
  QUIZ_HISTORY_KEY,
  STREAK_REPAIR_EVERY_ACTIVE_DAYS,
  buildDailyAnalyticsData,
  calculateStreakInfo,
  formatMetricValue,
  getDefaultSelectedTables,
  getAvailableTables,
} from '../utils/progressUtils';

const CHART_HEIGHT = 270;

const buildLinePath = (points, getX, getY, seriesKey, metricKey) => {
  let path = '';
  let hasOpenSegment = false;

  points.forEach((point, index) => {
    const value = point.values[seriesKey]?.[metricKey];

    if (typeof value !== 'number') {
      return;
    }

    const x = getX(index);
    const y = getY(value);
    path += `${hasOpenSegment ? ' L' : 'M'} ${x} ${y}`;
    hasOpenSegment = true;
  });

  return path;
};

const getEvenlySpacedIndices = (count, maxLabels) => {
  if (count <= maxLabels) {
    return [...Array(count).keys()];
  }

  const step = Math.max(1, Math.ceil((count - 1) / (maxLabels - 1)));
  const indices = [];

  for (let index = 0; index < count; index += step) {
    indices.push(index);
  }

  if (indices[indices.length - 1] !== count - 1) {
    indices.push(count - 1);
  }

  return [...new Set(indices)];
};

const formatWindowLabel = (points) => {
  if (!points.length) {
    return 'No dates';
  }

  const firstLabel = points[0].detailLabel;
  const lastLabel = points[points.length - 1].detailLabel;

  return firstLabel === lastLabel ? firstLabel : `${firstLabel} - ${lastLabel}`;
};

function AnalyticsChart({ data, chartWidth }) {
  if (!data.series.length || !data.points.length) {
    return (
      <View style={styles.emptyChart}>
        <Text style={styles.emptyChartText}>Not enough matching questions for this graph yet.</Text>
      </View>
    );
  }

  const allAccuracyValues = data.series.flatMap((seriesItem) =>
    data.points
      .map((point) => point.values[seriesItem.key]?.accuracy)
      .filter((value) => typeof value === 'number')
  );
  const allSpeedValues = data.series.flatMap((seriesItem) =>
    data.points
      .map((point) => point.values[seriesItem.key]?.speed)
      .filter((value) => typeof value === 'number')
  );

  if (allAccuracyValues.length === 0 && allSpeedValues.length === 0) {
    return (
      <View style={styles.emptyChart}>
        <Text style={styles.emptyChartText}>Not enough matching questions for this graph yet.</Text>
      </View>
    );
  }

  const paddingLeft = 44;
  const paddingRight = 48;
  const paddingTop = 16;
  const paddingBottom = 34;
  const innerWidth = Math.max(1, chartWidth - paddingLeft - paddingRight);
  const innerHeight = CHART_HEIGHT - paddingTop - paddingBottom;
  const minSpeed = 0;
  const maxSpeed = allSpeedValues.length === 0
    ? 10
    : Math.max(...allSpeedValues) === 0
      ? 10
      : Math.max(...allSpeedValues) + 1;
  const speedRange = Math.max(1, maxSpeed - minSpeed);

  const getX = (index) =>
    data.points.length === 1
      ? paddingLeft + innerWidth / 2
      : paddingLeft + (index / (data.points.length - 1)) * innerWidth;

  const getAccuracyY = (value) => paddingTop + ((100 - value) / 100) * innerHeight;
  const getSpeedY = (value) => paddingTop + ((maxSpeed - value) / speedRange) * innerHeight;

  const accuracyTicks = [0, 25, 50, 75, 100];
  const speedTicks = [0, 1, 2, 3, 4].map((step) => Math.round((minSpeed + (speedRange * step) / 4) * 10) / 10);
  const xAxisIndices = getEvenlySpacedIndices(data.points.length, data.points.length <= 7 ? 7 : 6);

  return (
    <Svg width={chartWidth} height={CHART_HEIGHT}>
      <Rect
        x={0}
        y={0}
        width={chartWidth}
        height={CHART_HEIGHT}
        rx={16}
        fill="#FFFFFF"
      />

      {accuracyTicks.map((tickValue) => {
        const y = getAccuracyY(tickValue);
        return (
          <React.Fragment key={`tick-${tickValue}`}>
            <Line
              x1={paddingLeft}
              y1={y}
              x2={chartWidth - paddingRight}
              y2={y}
              stroke="#E5E7EB"
              strokeWidth="1"
            />
            <SvgText
              x={paddingLeft - 8}
              y={y + 4}
              fontSize="10"
              fill="#6B7280"
              textAnchor="end"
            >
              {formatMetricValue(tickValue, 'accuracy')}
            </SvgText>
          </React.Fragment>
        );
      })}

      {speedTicks.map((tickValue) => (
        <SvgText
          key={`speed-tick-${tickValue}`}
          x={chartWidth - paddingRight + 8}
          y={getSpeedY(tickValue) + 4}
          fontSize="10"
          fill="#6B7280"
          textAnchor="start"
        >
          {formatMetricValue(tickValue, 'speed')}
        </SvgText>
      ))}

      {data.series.map((seriesItem) => {
        const accuracyPath = buildLinePath(data.points, getX, getAccuracyY, seriesItem.key, 'accuracy');
        const speedPath = buildLinePath(data.points, getX, getSpeedY, seriesItem.key, 'speed');

        return (
          <React.Fragment key={seriesItem.key}>
            {accuracyPath ? (
              <Path
                d={accuracyPath}
                fill="none"
                stroke={seriesItem.color}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : null}
            {speedPath ? (
              <Path
                d={speedPath}
                fill="none"
                stroke={seriesItem.color}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="6 6"
                opacity="0.9"
              />
            ) : null}
            {data.points.map((point, index) => {
              const accuracyValue = point.values[seriesItem.key]?.accuracy;
              const speedValue = point.values[seriesItem.key]?.speed;

              return (
                <React.Fragment key={`${seriesItem.key}-${point.date}`}>
                  {typeof accuracyValue === 'number' ? (
                    <Circle
                      cx={getX(index)}
                      cy={getAccuracyY(accuracyValue)}
                      r="4"
                      fill={seriesItem.color}
                    />
                  ) : null}
                  {typeof speedValue === 'number' ? (
                    <Circle
                      cx={getX(index)}
                      cy={getSpeedY(speedValue)}
                      r="3"
                      fill="#FFFFFF"
                      stroke={seriesItem.color}
                      strokeWidth="2"
                    />
                  ) : null}
                </React.Fragment>
              );
            })}
          </React.Fragment>
        );
      })}

      {xAxisIndices.map((index) => (
        <SvgText
          key={`x-label-${index}`}
          x={getX(index)}
          y={CHART_HEIGHT - 10}
          fontSize="10"
          fill="#6B7280"
          textAnchor="middle"
        >
          {data.points[index]?.shortLabel || ''}
        </SvgText>
      ))}
    </Svg>
  );
}

export default function AnalyticsScreen({ navigation }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [includeAggregate, setIncludeAggregate] = useState(true);
  const [selectedTables, setSelectedTables] = useState([]);
  const [windowSize, setWindowSize] = useState(7);
  const [windowOffset, setWindowOffset] = useState(0);
  const { width } = useWindowDimensions();

  useEffect(() => {
    let isMounted = true;

    const loadHistory = async () => {
      try {
        const storedHistory = await AsyncStorage.getItem(QUIZ_HISTORY_KEY);

        if (!isMounted) {
          return;
        }

        setHistory(storedHistory ? JSON.parse(storedHistory) : []);
      } catch (error) {
        console.error('Error loading history for analytics:', error);
        if (isMounted) {
          setHistory([]);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadHistory();

    const unsubscribe = navigation.addListener('focus', loadHistory);

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [navigation]);

  const availableTables = useMemo(() => getAvailableTables(history), [history]);
  const streakInfo = useMemo(() => calculateStreakInfo(history), [history]);

  useEffect(() => {
    setSelectedTables((previousTables) => {
      const filteredTables = previousTables.filter((table) => availableTables.includes(table));

      if (filteredTables.length > 0) {
        return filteredTables;
      }

      return getDefaultSelectedTables(availableTables);
    });
  }, [availableTables]);

  const dailyData = useMemo(
    () => buildDailyAnalyticsData(history, selectedTables, includeAggregate),
    [history, selectedTables, includeAggregate]
  );

  useEffect(() => {
    setWindowOffset(0);
  }, [windowSize, includeAggregate, selectedTables]);

  const visibleChartData = useMemo(() => {
    if (!dailyData.points.length) {
      return {
        points: [],
        series: dailyData.series,
        startIndex: 0,
        endIndex: -1,
      };
    }

    const clampedOffset = Math.min(windowOffset, dailyData.points.length - 1);
    const endIndex = dailyData.points.length - 1 - clampedOffset;
    const startIndex = Math.max(0, endIndex - windowSize + 1);

    return {
      points: dailyData.points.slice(startIndex, endIndex + 1),
      series: dailyData.series,
      startIndex,
      endIndex,
    };
  }, [dailyData, windowOffset, windowSize]);

  const latestSeriesValues = useMemo(
    () =>
      visibleChartData.series.map((seriesItem) => {
        const latestPoint = [...visibleChartData.points]
          .reverse()
          .find((point) => {
            const values = point.values[seriesItem.key];

            return typeof values?.accuracy === 'number' || typeof values?.speed === 'number';
          });

        return {
          ...seriesItem,
          accuracy: latestPoint?.values[seriesItem.key]?.accuracy ?? null,
          speed: latestPoint?.values[seriesItem.key]?.speed ?? null,
          detailLabel: latestPoint?.detailLabel ?? 'No day in this range',
        };
      }),
    [visibleChartData]
  );

  const toggleTable = (table) => {
    setSelectedTables((previousTables) =>
      previousTables.includes(table)
        ? previousTables.filter((currentTable) => currentTable !== table)
        : [...previousTables, table].sort((a, b) => a - b)
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  const chartWidth = Math.max(280, width - 48);
  const hasPreviousRange = visibleChartData.startIndex > 0;
  const hasNextRange = visibleChartData.endIndex >= 0 && visibleChartData.endIndex < dailyData.points.length - 1;
  const windowLabel = formatWindowLabel(visibleChartData.points);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.streakCard}>
        <Text style={styles.cardTitle}>Streak & Repairs</Text>
        <View style={styles.streakStatsRow}>
          <View style={styles.streakStat}>
            <Text style={styles.streakValue}>{streakInfo.currentStreak}</Text>
            <Text style={styles.streakLabel}>Current streak</Text>
          </View>
          <View style={styles.streakStat}>
            <Text style={styles.streakValue}>{streakInfo.bestStreak}</Text>
            <Text style={styles.streakLabel}>Best streak</Text>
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

      {history.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No quiz history yet</Text>
          <Text style={styles.emptyText}>
            Finish a few quizzes to unlock streak tracking, speed trends, and accuracy charts.
          </Text>
        </View>
      ) : (
        <>
          <View style={styles.controlsCard}>
            <Text style={styles.cardTitle}>Chart Controls</Text>
            <Text style={styles.controlHint}>
              Daily view with both metrics on one chart. Solid lines are accuracy, dashed lines are speed.
            </Text>

            <Text style={styles.controlLabel}>Range</Text>
            <View style={styles.rangeToggleRow}>
              {[7, 30].map((days) => {
                const isActive = windowSize === days;

                return (
                  <TouchableOpacity
                    key={days}
                    style={[styles.rangeToggleButton, isActive && styles.rangeToggleButtonActive]}
                    onPress={() => setWindowSize(days)}
                  >
                    <Text
                      style={[
                        styles.rangeToggleText,
                        isActive && styles.rangeToggleTextActive,
                      ]}
                    >
                      {days === 7 ? '1 Week' : '30 Days'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.controlLabel}>Tables</Text>
            <View style={styles.chipWrap}>
              {availableTables.map((table) => {
                const isSelected = selectedTables.includes(table);
                return (
                  <TouchableOpacity
                    key={table}
                    style={[styles.tableChip, isSelected && styles.tableChipSelected]}
                    onPress={() => toggleTable(table)}
                  >
                    <Text style={[styles.tableChipText, isSelected && styles.tableChipTextSelected]}>
                      {table}x
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={[styles.aggregateToggle, includeAggregate && styles.aggregateToggleActive]}
              onPress={() => setIncludeAggregate((currentValue) => !currentValue)}
            >
              <Text
                style={[
                  styles.aggregateToggleText,
                  includeAggregate && styles.aggregateToggleTextActive,
                ]}
              >
                {includeAggregate ? 'Hide' : 'Show'} aggregate line
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.chartCard}>
            <View style={styles.windowHeader}>
              <TouchableOpacity
                style={[styles.windowArrow, !hasPreviousRange && styles.windowArrowDisabled]}
                onPress={() => hasPreviousRange && setWindowOffset((currentValue) => currentValue + 1)}
                disabled={!hasPreviousRange}
              >
                <Text style={styles.windowArrowText}>◀</Text>
              </TouchableOpacity>

              <View style={styles.windowLabelContainer}>
                <Text style={styles.cardTitle}>Daily accuracy + speed</Text>
                <Text style={styles.chartSubtitle}>{windowLabel}</Text>
              </View>

              <TouchableOpacity
                style={[styles.windowArrow, !hasNextRange && styles.windowArrowDisabled]}
                onPress={() => hasNextRange && setWindowOffset((currentValue) => Math.max(0, currentValue - 1))}
                disabled={!hasNextRange}
              >
                <Text style={styles.windowArrowText}>▶</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.lineStyleLegend}>
              <View style={styles.lineStyleItem}>
                <View style={styles.lineStyleSolid} />
                <Text style={styles.lineStyleText}>Accuracy</Text>
              </View>
              <View style={styles.lineStyleItem}>
                <View style={styles.lineStyleDashed} />
                <Text style={styles.lineStyleText}>Speed</Text>
              </View>
            </View>

            <AnalyticsChart data={visibleChartData} chartWidth={chartWidth} />
          </View>

          <View style={styles.legendCard}>
            <View style={styles.latestHeaderRow}>
              <Text style={styles.cardTitle}>Latest values in view</Text>
              <View style={styles.latestColumns}>
                <Text style={styles.latestColumnLabel}>Accuracy</Text>
                <Text style={styles.latestColumnLabel}>Speed</Text>
              </View>
            </View>
            {latestSeriesValues.length === 0 ? (
              <Text style={styles.emptyText}>Pick one or more tables with recorded questions.</Text>
            ) : (
              latestSeriesValues.map((seriesItem) => (
                <View key={seriesItem.key} style={styles.legendRow}>
                  <View style={styles.legendLabelRow}>
                    <View style={[styles.legendSwatch, { backgroundColor: seriesItem.color }]} />
                    <Text style={styles.legendLabel}>{seriesItem.label}</Text>
                  </View>
                  <View style={styles.latestValuesRow}>
                    <Text style={styles.latestMetricValue}>
                      {formatMetricValue(seriesItem.accuracy, 'accuracy')}
                    </Text>
                    <Text style={styles.latestMetricValue}>
                      {formatMetricValue(seriesItem.speed, 'speed')}
                    </Text>
                  </View>
                  <View style={styles.legendValueBlock}>
                    <Text style={styles.legendDate}>{seriesItem.detailLabel}</Text>
                  </View>
                </View>
              ))
            )}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  content: {
    padding: 16,
    gap: 16,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
  },
  streakCard: {
    backgroundColor: 'white',
    borderRadius: 18,
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  streakStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 12,
  },
  streakStat: {
    flex: 1,
    backgroundColor: '#EFF6FF',
    borderRadius: 14,
    padding: 12,
    alignItems: 'center',
  },
  streakValue: {
    fontSize: 28,
    fontWeight: '800',
    color: '#2563EB',
  },
  streakLabel: {
    marginTop: 4,
    textAlign: 'center',
    color: '#4B5563',
    fontSize: 12,
    fontWeight: '600',
  },
  streakMessage: {
    color: '#1F2937',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  streakHint: {
    color: '#6B7280',
    fontSize: 13,
  },
  emptyCard: {
    backgroundColor: 'white',
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  controlsCard: {
    backgroundColor: 'white',
    borderRadius: 18,
    padding: 18,
  },
  controlHint: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 16,
  },
  rangeToggleRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  rangeToggleButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  rangeToggleButtonActive: {
    backgroundColor: '#2563EB',
  },
  rangeToggleText: {
    color: '#374151',
    fontSize: 15,
    fontWeight: '700',
  },
  rangeToggleTextActive: {
    color: 'white',
  },
  controlLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 10,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  tableChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: '#F3F4F6',
  },
  tableChipSelected: {
    backgroundColor: '#DBEAFE',
  },
  tableChipText: {
    color: '#374151',
    fontWeight: '700',
  },
  tableChipTextSelected: {
    color: '#1D4ED8',
  },
  aggregateToggle: {
    marginTop: 16,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
  },
  aggregateToggleActive: {
    backgroundColor: '#111827',
  },
  aggregateToggleText: {
    color: '#374151',
    fontWeight: '700',
  },
  aggregateToggleTextActive: {
    color: 'white',
  },
  chartCard: {
    backgroundColor: 'white',
    borderRadius: 18,
    padding: 18,
  },
  windowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  windowArrow: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E5E7EB',
  },
  windowArrowDisabled: {
    opacity: 0.45,
  },
  windowArrowText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
  },
  windowLabelContainer: {
    flex: 1,
    marginHorizontal: 12,
  },
  chartSubtitle: {
    fontSize: 13,
    color: '#6B7280',
  },
  lineStyleLegend: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
  },
  lineStyleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  lineStyleSolid: {
    width: 20,
    height: 0,
    borderTopWidth: 3,
    borderTopColor: '#111827',
  },
  lineStyleDashed: {
    width: 20,
    height: 0,
    borderTopWidth: 2,
    borderTopColor: '#111827',
    borderStyle: 'dashed',
  },
  lineStyleText: {
    fontSize: 13,
    color: '#4B5563',
    fontWeight: '600',
  },
  emptyChart: {
    height: CHART_HEIGHT,
    borderRadius: 16,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  emptyChartText: {
    color: '#6B7280',
    textAlign: 'center',
    fontSize: 14,
  },
  legendCard: {
    backgroundColor: 'white',
    borderRadius: 18,
    padding: 18,
    marginBottom: 20,
  },
  latestHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  latestColumns: {
    flexDirection: 'row',
    gap: 18,
  },
  latestColumnLabel: {
    width: 62,
    textAlign: 'right',
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '700',
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  legendLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1.2,
  },
  legendSwatch: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  legendValueBlock: {
    alignItems: 'flex-end',
    marginLeft: 12,
  },
  latestValuesRow: {
    flexDirection: 'row',
    gap: 18,
    marginLeft: 12,
  },
  latestMetricValue: {
    width: 62,
    textAlign: 'right',
    fontSize: 15,
    fontWeight: '800',
    color: '#111827',
  },
  legendDate: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
});
