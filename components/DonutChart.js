import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { useTheme } from '../context/ThemeContext';

export default function DonutChart({
  size = 92,
  strokeWidth = 12,
  totalItems = 18,
  slices = [
    { percent: 0.53, color: '#1658F4' },
    { percent: 0.30, color: '#F59E0B' },
    { percent: 0.17, color: '#E96140' },
  ],
}) {
  const { theme } = useTheme();

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativePercent = 0;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <G transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          {slices.map((slice, index) => {
            const strokeDasharray = `${slice.percent * circumference} ${circumference}`;
            const strokeDashoffset = -cumulativePercent * circumference;
            cumulativePercent += slice.percent;

            return (
              <Circle
                key={index}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={slice.color}
                strokeWidth={strokeWidth}
                strokeDasharray={strokeDasharray}
                strokeDashoffset={strokeDashoffset}
                fill="none"
              />
            );
          })}
        </G>
      </Svg>

      <View style={styles.centerText}>
        <Text style={[styles.count, { color: theme.text }]}>{totalItems}</Text>
        <Text style={[styles.unit, { color: theme.textMuted }]}>items</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  centerText: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  count: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  unit: {
    fontSize: 9,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
});
