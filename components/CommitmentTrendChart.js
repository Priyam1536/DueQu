import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop, Circle } from 'react-native-svg';
import { getCurrencySymbol } from '../utils/currencyRegistry';
import { todayCivil, parseCivilDate } from '../utils/scheduleCalculator';

export default function CommitmentTrendChart({ currency = 'INR', maxMajor = 1000 }) {
  const sym = getCurrencySymbol(currency);

  const top = maxMajor > 0 ? maxMajor : 1000;
  const mid = Math.round(top * 0.6);
  const low = Math.round(top * 0.3);

  // Dynamically compute the last 6 months up to current date
  const months = useMemo(() => {
    const today = parseCivilDate(todayCivil());
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const result = [];
    for (let i = 5; i >= 0; i--) {
      let m = today.month - i;
      while (m <= 0) m += 12;
      result.push(monthNames[m - 1]);
    }
    return result;
  }, []);

  return (
    <View style={styles.container}>
      {/* Y Axis Guide */}
      <View style={styles.guideContainer}>
        <Text style={styles.guideText}>{`${sym}${top}`}</Text>
        <Text style={styles.guideText}>{`${sym}${mid}`}</Text>
        <Text style={styles.guideText}>{`${sym}${low}`}</Text>
      </View>

      <View style={styles.chartWrapper}>
        <Svg viewBox="0 0 320 112" style={styles.svg}>
          <Defs>
            <LinearGradient id="trendAreaFill" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#D9F15D" stopOpacity="0.65" />
              <Stop offset="100%" stopColor="#D9F15D" stopOpacity="0.02" />
            </LinearGradient>
          </Defs>

          {/* Area Fill */}
          <Path
            d="M0,75 C28,64 35,52 65,57 S108,89 135,66 S174,34 202,49 S245,78 268,54 S295,34 320,40 L320,112 L0,112 Z"
            fill="url(#trendAreaFill)"
          />

          {/* Spline Line */}
          <Path
            d="M0,75 C28,64 35,52 65,57 S108,89 135,66 S174,34 202,49 S245,78 268,54 S295,34 320,40"
            fill="none"
            stroke="#D9F15D"
            strokeWidth="2.4"
          />

          {/* Active Month Endpoint Dot */}
          <Circle
            cx="320"
            cy="40"
            r="5"
            fill="#D9F15D"
            stroke="#142025"
            strokeWidth="3"
          />
        </Svg>

        {/* X Axis Months */}
        <View style={styles.monthRow}>
          {months.map((m) => (
            <Text key={m} style={styles.monthText}>
              {m}
            </Text>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 155,
    flexDirection: 'row',
    marginTop: 16,
    paddingLeft: 4,
  },
  guideContainer: {
    minWidth: 38,
    justifyContent: 'space-between',
    paddingBottom: 28,
  },
  guideText: {
    color: 'rgba(255, 255, 255, 0.45)',
    fontSize: 9,
    fontWeight: '700',
  },
  chartWrapper: {
    flex: 1,
    justifyContent: 'space-between',
  },
  svg: {
    width: '100%',
    height: 110,
  },
  monthRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 6,
    paddingRight: 6,
  },
  monthText: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 10,
    fontWeight: '600',
  },
});
