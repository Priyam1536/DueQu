import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Pressable,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { parseCivilDate, formatCivilDate, getDaysInMonth, todayCivil } from '../utils/scheduleCalculator';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

export default function CustomDatePickerModal({
  visible,
  value,
  onConfirm,
  onClose,
  isDark = false,
  title = 'Select Date',
}) {
  const initialCivil = useMemo(() => {
    try {
      if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return parseCivilDate(value);
      }
    } catch {
      // fallback
    }
    return parseCivilDate(todayCivil());
  }, [value]);

  const [displayYear, setDisplayYear] = useState(initialCivil.year);
  const [displayMonth, setDisplayMonth] = useState(initialCivil.month); // 1-12
  const [selectedCivil, setSelectedCivil] = useState(initialCivil);

  // Sync internal state when opened or value changes
  useEffect(() => {
    if (visible) {
      let parsed = parseCivilDate(todayCivil());
      try {
        if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
          parsed = parseCivilDate(value);
        }
      } catch {
        // fallback
      }
      setDisplayYear(parsed.year);
      setDisplayMonth(parsed.month);
      setSelectedCivil(parsed);
    }
  }, [visible, value]);

  const handlePrevMonth = () => {
    if (displayMonth === 1) {
      setDisplayMonth(12);
      setDisplayYear((y) => y - 1);
    } else {
      setDisplayMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (displayMonth === 12) {
      setDisplayMonth(1);
      setDisplayYear((y) => y + 1);
    } else {
      setDisplayMonth((m) => m + 1);
    }
  };

  const handlePrevYear = () => {
    setDisplayYear((y) => y - 1);
  };

  const handleNextYear = () => {
    setDisplayYear((y) => y + 1);
  };

  const today = parseCivilDate(todayCivil());

  // Grid computation: 0 = Sunday, 6 = Saturday
  const calendarCells = useMemo(() => {
    const daysCount = getDaysInMonth(displayYear, displayMonth);
    const firstDayIndex = new Date(displayYear, displayMonth - 1, 1).getDay(); // 0 is Sun

    const cells = [];
    for (let i = 0; i < firstDayIndex; i++) {
      cells.push({ day: null, key: `pad-${i}` });
    }
    for (let d = 1; d <= daysCount; d++) {
      cells.push({ day: d, key: `d-${d}` });
    }
    return cells;
  }, [displayYear, displayMonth]);

  const handleSelectDay = (day) => {
    if (!day) return;
    setSelectedCivil({
      year: displayYear,
      month: displayMonth,
      day,
    });
  };

  const handleApply = () => {
    const formatted = formatCivilDate(
      selectedCivil.year,
      selectedCivil.month,
      selectedCivil.day
    );
    if (onConfirm) {
      onConfirm(formatted);
    }
    if (onClose) {
      onClose();
    }
  };

  const selectedFormattedText = useMemo(() => {
    if (!selectedCivil) return '';
    return `${selectedCivil.day} ${MONTH_NAMES[selectedCivil.month - 1]} ${selectedCivil.year}`;
  }, [selectedCivil]);

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        
        <View style={[styles.card, { backgroundColor: isDark ? '#161D1A' : '#FFFFFF', borderColor: isDark ? '#2E4952' : '#121715' }]}>
          {/* Header Row */}
          <View style={styles.headerRow}>
            <View>
              <Text style={[styles.title, { color: isDark ? '#FFFFFF' : '#121715' }]}>{title}</Text>
              <Text style={[styles.subtitle, { color: isDark ? '#A1B0AC' : '#64748B' }]}>
                Selected: <Text style={{ fontWeight: '700', color: isDark ? '#D9F15D' : '#1658F4' }}>{selectedFormattedText}</Text>
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.closeBtn, { backgroundColor: isDark ? '#222C28' : '#F1F5F9' }]}
              onPress={onClose}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="close" size={20} color={isDark ? '#FFFFFF' : '#121715'} />
            </TouchableOpacity>
          </View>

          {/* Month & Year Navigation Row */}
          <View style={[styles.navRow, { backgroundColor: isDark ? '#1C2421' : '#F8FAFC', borderColor: isDark ? '#2A3732' : '#E2E8F0' }]}>
            {/* Prev Month */}
            <TouchableOpacity
              style={styles.navArrowBtn}
              onPress={handlePrevMonth}
              accessibilityLabel="Previous month"
            >
              <Ionicons name="chevron-back" size={18} color={isDark ? '#FFFFFF' : '#121715'} />
            </TouchableOpacity>

            {/* Current Month & Year */}
            <View style={styles.navLabelContainer}>
              <Text style={[styles.navMonthText, { color: isDark ? '#FFFFFF' : '#121715' }]}>
                {MONTH_NAMES[displayMonth - 1]} {displayYear}
              </Text>
              <View style={styles.yearArrowsRow}>
                <TouchableOpacity onPress={handlePrevYear} hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}>
                  <Text style={[styles.yearArrowText, { color: isDark ? '#A1B0AC' : '#64748B' }]}>-1 yr</Text>
                </TouchableOpacity>
                <Text style={{ color: isDark ? '#4A5B55' : '#CBD5E1', marginHorizontal: 6 }}>Â·</Text>
                <TouchableOpacity onPress={handleNextYear} hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}>
                  <Text style={[styles.yearArrowText, { color: isDark ? '#A1B0AC' : '#64748B' }]}>+1 yr</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Next Month */}
            <TouchableOpacity
              style={styles.navArrowBtn}
              onPress={handleNextMonth}
              accessibilityLabel="Next month"
            >
              <Ionicons name="chevron-forward" size={18} color={isDark ? '#FFFFFF' : '#121715'} />
            </TouchableOpacity>
          </View>

          {/* Weekday Labels Header */}
          <View style={styles.weekdaysRow}>
            {WEEKDAYS.map((w) => (
              <Text key={w} style={[styles.weekdayText, { color: isDark ? '#D9F15D' : '#121715' }]}>
                {w}
              </Text>
            ))}
          </View>

          {/* Days Grid */}
          <View style={styles.daysGrid}>
            {calendarCells.map((cell) => {
              if (!cell.day) {
                return <View key={cell.key} style={styles.daySlot} />;
              }

              const isSelected =
                selectedCivil &&
                selectedCivil.year === displayYear &&
                selectedCivil.month === displayMonth &&
                selectedCivil.day === cell.day;

              const isToday =
                today.year === displayYear &&
                today.month === displayMonth &&
                today.day === cell.day;

              return (
                <TouchableOpacity
                  key={cell.key}
                  style={[
                    styles.daySlot,
                    isSelected && [
                      styles.selectedDaySlot,
                      { backgroundColor: isDark ? '#D9F15D' : '#121715' },
                    ],
                    !isSelected && isToday && [
                      styles.todaySlot,
                      { borderColor: isDark ? '#D9F15D' : '#1658F4' },
                    ],
                  ]}
                  onPress={() => handleSelectDay(cell.day)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.dayText,
                      isSelected
                        ? { color: isDark ? '#121715' : '#FFFFFF', fontWeight: '900' }
                        : { color: isDark ? '#FFFFFF' : '#121715' },
                      !isSelected && isToday && {
                        color: isDark ? '#D9F15D' : '#1658F4',
                        fontWeight: '800',
                      },
                    ]}
                  >
                    {cell.day}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Footer Action Buttons */}
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={[styles.cancelBtn, { borderColor: isDark ? '#2E4952' : '#E2E8F0' }]}
              onPress={onClose}
              activeOpacity={0.7}
            >
              <Text style={[styles.cancelBtnText, { color: isDark ? '#FFFFFF' : '#64748B' }]}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.confirmBtn, { backgroundColor: isDark ? '#D9F15D' : '#121715' }]}
              onPress={handleApply}
              activeOpacity={0.8}
            >
              <Ionicons name="checkmark-sharp" size={18} color={isDark ? '#121715' : '#FFFFFF'} style={{ marginRight: 6 }} />
              <Text style={[styles.confirmBtnText, { color: isDark ? '#121715' : '#FFFFFF' }]}>Confirm Date</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 24,
    borderWidth: 2,
    padding: 20,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.25,
        shadowRadius: 20,
      },
      android: {
        elevation: 16,
      },
    }),
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 14,
  },
  navArrowBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navLabelContainer: {
    alignItems: 'center',
  },
  navMonthText: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  yearArrowsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  yearArrowText: {
    fontSize: 11,
    fontWeight: '700',
  },
  weekdaysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  weekdayText: {
    width: 40,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  daySlot: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 3,
  },
  selectedDaySlot: {
    borderRadius: 20,
  },
  todaySlot: {
    borderWidth: 1.5,
  },
  dayText: {
    fontSize: 14,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  cancelBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  confirmBtn: {
    flex: 2,
    height: 48,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnText: {
    fontSize: 14,
    fontWeight: '900',
  },
});
