import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useItems } from '../context/ItemContext';
import ItemDetailModal from './ItemDetailModal';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const WEEKDAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

export default function CalendarScreen({ go }) {
  const { theme, isDark } = useTheme();
  const { items, monthlyCommitmentsTotal } = useItems();

  const [currentYear, setCurrentYear] = useState(2025);
  const [currentMonthIndex, setCurrentMonthIndex] = useState(5); // 0-indexed: 5 = June
  const [selectedDay, setSelectedDay] = useState(24);
  const [selectedItem, setSelectedItem] = useState(null);
  const [detailVisible, setDetailVisible] = useState(false);

  // Month navigation
  const handlePrevMonth = () => {
    if (currentMonthIndex === 0) {
      setCurrentMonthIndex(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonthIndex((m) => m - 1);
    }
    setSelectedDay(1);
  };

  const handleNextMonth = () => {
    if (currentMonthIndex === 11) {
      setCurrentMonthIndex(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonthIndex((m) => m + 1);
    }
    setSelectedDay(1);
  };

  // Build Full Month Grid
  const calendarGrid = useMemo(() => {
    const daysInMonth = new Date(currentYear, currentMonthIndex + 1, 0).getDate();
    // Monday as 0: Sunday is 6, Monday is 0
    let firstDayOfWeek = new Date(currentYear, currentMonthIndex, 1).getDay();
    firstDayOfWeek = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1;

    const cells = [];
    // Prefix empty slots
    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({ day: null, key: `empty-${i}` });
    }
    // Days
    for (let d = 1; d <= daysInMonth; d++) {
      // Check if day has event (e.g. days 25, 26, 28)
      const hasEvent = d === 25 || d === 26 || d === 28 || d === 6 || d === 9;
      cells.push({ day: d, hasEvent, key: `day-${d}` });
    }
    return cells;
  }, [currentYear, currentMonthIndex]);

  // Real schedule items for this month (Clean brutalist ledger, NO arbitrary AI colored lines)
  const monthSchedule = useMemo(() => {
    return [
      {
        date: '25',
        day: 'WED',
        title: 'Spotify Family',
        category: 'Subscription',
        amount: '$17.99',
        type: 'subscription',
      },
      {
        date: '26',
        day: 'THU',
        title: 'Electricity bill',
        category: 'Utility Bill',
        amount: '$86.40',
        type: 'bill',
      },
      {
        date: '28',
        day: 'SAT',
        title: 'Home insurance',
        category: 'Annual Renewal',
        amount: '$142.00',
        type: 'insurance',
      },
    ];
  }, [items]);

  const handleOpenDetail = (event) => {
    setSelectedItem({
      title: event.title,
      subtitle: `${event.category} · ${event.amount}`,
      type: event.type,
      amountFormatted: event.amount,
    });
    setDetailVisible(true);
  };

  return (
    <View style={styles.screen}>
      {/* Header - Heavy visibility typography & timeline badge */}
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={[styles.headerTitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
            Calendar<Text style={{ color: '#1658F4' }}>.</Text>
          </Text>
          <View style={[styles.titleBadge, { backgroundColor: isDark ? 'rgba(217, 241, 93, 0.15)' : 'rgba(22, 88, 244, 0.12)', borderColor: isDark ? '#D9F15D' : '#1658F4' }]}>
            <Text style={[styles.titleBadgeText, { color: isDark ? '#D9F15D' : '#1658F4' }]}>TIMELINE</Text>
          </View>
        </View>
        <Text style={[styles.headerSubtitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
          Scheduled dues, cycles & upcoming commitments
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Full Month Interactive Calendar Card - Brutalist */}
        <View style={[styles.fullCalendarCard, { backgroundColor: theme.surface, borderColor: isDark ? theme.border : '#121715' }]}>
          {/* Month & Year Navigation Row */}
          <View style={styles.monthNavRow}>
            <Text style={[styles.monthHeadline, { color: theme.text }]}>
              {MONTH_NAMES[currentMonthIndex]} <Text style={{ color: theme.textMuted }}>{currentYear}</Text>
            </Text>

            <View style={styles.arrowControls}>
              <TouchableOpacity
                style={[styles.arrowBtn, { borderColor: theme.border, backgroundColor: theme.surfaceSoft }]}
                onPress={handlePrevMonth}
                activeOpacity={0.7}
                accessibilityLabel="Previous Month"
              >
                <Ionicons name="chevron-back" size={16} color={theme.text} />
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.arrowBtn, { borderColor: theme.border, backgroundColor: theme.surfaceSoft }]}
                onPress={handleNextMonth}
                activeOpacity={0.7}
                accessibilityLabel="Next Month"
              >
                <Ionicons name="chevron-forward" size={16} color={theme.text} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Weekday Names Header */}
          <View style={styles.weekdayRow}>
            {WEEKDAYS.map((wd) => (
              <Text key={wd} style={[styles.weekdayText, { color: isDark ? '#D9F15D' : '#121715' }]}>
                {wd}
              </Text>
            ))}
          </View>

          {/* Full Month Day Grid */}
          <View style={styles.daysGrid}>
            {calendarGrid.map((cell) => {
              if (!cell.day) {
                return <View key={cell.key} style={styles.daySlot} />;
              }

              const isSelected = selectedDay === cell.day;

              return (
                <TouchableOpacity
                  key={cell.key}
                  style={[
                    styles.daySlot,
                    isSelected
                      ? [styles.selectedDaySlot, { backgroundColor: isDark ? '#D9F15D' : '#121715' }]
                      : null,
                  ]}
                  onPress={() => setSelectedDay(cell.day)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.dayNumberText,
                      isSelected
                        ? { color: isDark ? '#121715' : '#FFFFFF', fontWeight: '900' }
                        : { color: theme.text },
                    ]}
                  >
                    {cell.day}
                  </Text>
                  {cell.hasEvent && !isSelected && (
                    <View style={[styles.eventDot, { backgroundColor: '#1658F4' }]} />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Month Financial Balance Bar */}
          <View style={[styles.balanceRow, { borderTopColor: theme.line }]}>
            <View>
              <Text style={[styles.balanceEyebrow, { color: isDark ? '#D9F15D' : '#121715' }]}>
                REST OF {MONTH_NAMES[currentMonthIndex].toUpperCase()}
              </Text>
              <Text style={[styles.balanceAmount, { color: isDark ? '#FFFFFF' : '#121715' }]}>
                ${monthlyCommitmentsTotal.toFixed(2)}
              </Text>
            </View>
            <View style={[styles.commitmentChip, { backgroundColor: theme.surfaceSoft, borderColor: theme.borderSubtle }]}>
              <Text style={[styles.commitmentsCount, { color: isDark ? '#FFFFFF' : '#121715' }]}>
                {monthSchedule.length} commitments
              </Text>
            </View>
          </View>
        </View>

        {/* What's ahead Section - Clean Brutalist Ledger (NO AI colored stripes) */}
        <View style={styles.scheduleSection}>
          <View style={styles.scheduleHeader}>
            <View>
              <Text style={[styles.scheduleEyebrow, { color: isDark ? '#D9F15D' : '#121715' }]}>
                YOUR SCHEDULE
              </Text>
              <Text style={[styles.scheduleTitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
                What’s ahead
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.todayChip, { borderColor: theme.border }]}
              onPress={() => setSelectedDay(24)}
              activeOpacity={0.7}
            >
              <Text style={[styles.todayLink, { color: isDark ? '#D9F15D' : '#121715' }]}>Today</Text>
            </TouchableOpacity>
          </View>

          {/* Clean Ledger Rows */}
          {monthSchedule.map((event) => (
            <TouchableOpacity
              key={event.title}
              style={[styles.ledgerRow, { borderBottomColor: theme.line }]}
              onPress={() => handleOpenDetail(event)}
              activeOpacity={0.7}
            >
              {/* Bold Brutalist Date Badge */}
              <View style={[styles.dateBlock, { backgroundColor: isDark ? '#202622' : '#EEF0EC', borderColor: theme.borderSubtle }]}>
                <Text style={[styles.dateBlockNum, { color: theme.text }]}>{event.date}</Text>
                <Text style={[styles.dateBlockDay, { color: theme.textMuted }]}>{event.day}</Text>
              </View>

              {/* Title & Category Info */}
              <View style={styles.ledgerInfoCol}>
                <Text style={[styles.ledgerTitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
                  {event.title}
                </Text>
                <Text style={[styles.ledgerMeta, { color: isDark ? '#C7D6D3' : '#1E2B27' }]}>
                  {event.category}
                </Text>
              </View>

              {/* Price Chip */}
              <View style={[styles.priceChip, { backgroundColor: isDark ? '#202622' : '#EEF0EC', borderColor: theme.borderSubtle }]}>
                <Text style={[styles.priceChipText, { color: isDark ? '#FFFFFF' : '#121715' }]}>
                  {event.amount}
                </Text>
              </View>

              <Ionicons name="chevron-forward" size={16} color={isDark ? '#8A9994' : '#121715'} />
            </TouchableOpacity>
          ))}

          {/* Clear Day Banner - NO star icon, Brutalist Tag */}
          <View style={[styles.quietBanner, { backgroundColor: isDark ? '#1C2420' : '#F1F7EE', borderColor: isDark ? '#2E3531' : '#121715' }]}>
            <View style={[styles.checkCircle, { backgroundColor: '#10B981' }]}>
              <Ionicons name="checkmark" size={14} color="#FFFFFF" />
            </View>
            <View style={styles.quietTextCol}>
              <Text style={[styles.quietTitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
                Sunday is clear
              </Text>
              <Text style={[styles.quietSubtitle, { color: isDark ? '#C7D6D3' : '#1E2B27' }]}>
                Zero bills or renewals due. Nothing needs your attention.
              </Text>
            </View>
          </View>
        </View>

        <View style={{ height: 110 }} />
      </ScrollView>

      {/* Item Detail Modal */}
      <ItemDetailModal
        visible={detailVisible}
        item={selectedItem}
        onClose={() => setDetailVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerTitle: {
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: -0.8,
  },
  titleBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1.5,
  },
  titleBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },
  headerSubtitle: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 4,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 4,
  },
  fullCalendarCard: {
    borderRadius: 22,
    borderWidth: 2,
    padding: 18,
    marginVertical: 10,
    shadowColor: '#121715',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  monthNavRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  monthHeadline: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  arrowControls: {
    flexDirection: 'row',
    gap: 8,
  },
  arrowBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekdayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  weekdayText: {
    width: 38,
    textAlign: 'center',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  daySlot: {
    width: 38,
    height: 38,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 3,
    position: 'relative',
  },
  selectedDaySlot: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  dayNumberText: {
    fontSize: 14,
    fontWeight: '700',
  },
  eventDot: {
    position: 'absolute',
    bottom: 3,
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  balanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    borderTopWidth: 1,
    marginTop: 16,
    paddingTop: 14,
  },
  balanceEyebrow: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 3,
  },
  balanceAmount: {
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  commitmentChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
  },
  commitmentsCount: {
    fontSize: 11,
    fontWeight: '700',
  },
  scheduleSection: {
    marginTop: 20,
  },
  scheduleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 14,
  },
  scheduleEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 4,
  },
  scheduleTitle: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  todayChip: {
    borderWidth: 1.5,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  todayLink: {
    fontSize: 12,
    fontWeight: '800',
  },
  ledgerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 66,
    borderBottomWidth: 1,
    gap: 12,
  },
  dateBlock: {
    width: 46,
    height: 46,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateBlockNum: {
    fontSize: 16,
    fontWeight: '900',
    lineHeight: 18,
  },
  dateBlockDay: {
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  ledgerInfoCol: {
    flex: 1,
  },
  ledgerTitle: {
    fontSize: 15,
    fontWeight: '900',
    marginBottom: 2,
  },
  ledgerMeta: {
    fontSize: 12,
    fontWeight: '700',
  },
  priceChip: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  priceChipText: {
    fontSize: 13,
    fontWeight: '800',
  },
  quietBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    marginTop: 18,
    gap: 12,
  },
  checkCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quietTextCol: {
    flex: 1,
  },
  quietTitle: {
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 2,
  },
  quietSubtitle: {
    fontSize: 11,
    fontWeight: '500',
  },
});
