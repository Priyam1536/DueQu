import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

export default function OccurrenceRow({
  date,
  day,
  title,
  subtitle,
  amount,
  onPress,
}) {
  const { theme, isDark } = useTheme();

  return (
    <TouchableOpacity
      style={[styles.row, { borderBottomColor: theme.line }]}
      onPress={onPress}
      activeOpacity={0.7}
      disabled={!onPress}
    >
      {/* Brutalist Date Badge */}
      <View style={[styles.dateBox, { backgroundColor: isDark ? '#202622' : '#EEF0EC', borderColor: theme.borderSubtle }]}>
        <Text style={[styles.dateText, { color: theme.text }]}>{date}</Text>
        <Text style={[styles.dayText, { color: theme.textMuted }]}>{day}</Text>
      </View>

      <View style={styles.infoCol}>
        <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
          {title}
        </Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>

      {Boolean(amount) && (
        <View style={[styles.priceBox, { backgroundColor: isDark ? '#202622' : '#EEF0EC', borderColor: theme.borderSubtle }]}>
          <Text style={[styles.priceText, { color: theme.text }]}>{amount}</Text>
        </View>
      )}

      <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    height: 66,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    paddingVertical: 10,
    gap: 12,
  },
  dateBox: {
    width: 44,
    height: 44,
    borderTopLeftRadius: 14,
    borderBottomRightRadius: 14,
    borderTopRightRadius: 4,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateText: {
    fontSize: 16,
    fontWeight: '900',
    lineHeight: 18,
  },
  dayText: {
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  infoCol: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: -0.2,
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '500',
  },
  priceBox: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  priceText: {
    fontSize: 13,
    fontWeight: '800',
  },
});
