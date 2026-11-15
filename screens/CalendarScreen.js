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
import { formatMinorCurrency } from '../utils/currencyRegistry';
import { todayCivil, parseCivilDate } from '../utils/scheduleCalculator';
import ItemDetailModal from './ItemDetailModal';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const WEEKDAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

export default function CalendarScreen({ go }) {
  const { theme, isDark } = useTheme();
  const { items, occurrences, primaryCurrency } = useItems();

  const today = new Date();
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonthIndex, setCurrentMonthIndex] = useState(today.getMonth());
  const [selectedDay, setSelectedDay] = useState(today.getDate());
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

  const handleJumpToday = () => {
    const now = new Date();
    setCurrentYear(now.getFullYear());
    setCurrentMonthIndex(now.getMonth());
    setSelectedDay(now.getDate());
  };

  const currentMonthPrefix = `${currentYear}-${String(currentMonthIndex + 1).padStart(2, '0')}`;

  // Filter occurrences for currently displayed month
  const monthOccurrences = useMemo(() => {
    if (!occurrences || occurrences.length === 0) return [];
    return occurrences
      .filter((occ) => occ.due_date && occ.due_date.startsWith(currentMonthPrefix))
      .sort((a, b) => a.due_date.localeCompare(b.due_date));
  }, [occurrences, currentMonthPrefix]);

  // Set of day numbers that have an occurrence
  const eventDaysSet = useMemo(() => {
    const set = new Set();
    for (const occ of monthOccurrences) {
      if (occ.due_date) {
        const parts = occ.due_date.split('-');
        const d = parseInt(parts[2], 10);
        if (!isNaN(d)) set.add(d);
      }
    }
    return set;
  }, [monthOccurrences]);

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
      cells.push({ day: d, hasEvent: eventDaysSet.has(d), key: `day-${d}` });
    }
    return cells;
  }, [currentYear, currentMonthIndex, eventDaysSet]);

  // Real schedule items for this month mapped from SQLite occurrences
  const monthSchedule = useMemo(() => {
    const weekdayShort = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
    return monthOccurrences.map((occ) => {
      const parentItem = (items || []).find((it) => it.id === occ.item_id);
      let dayName = 'DAY';
      let dayNumber = '01';
      if (occ.due_date) {
        try {
          const parts = parseCivilDate(occ.due_date);
          const jsDate = new Date(parts.year, parts.month - 1, parts.day);
          dayName = weekdayShort[jsDate.getDay()] || 'DAY';
          dayNumber = String(parts.day).padStart(2, '0');
        } catch {
          const d = new Date();
          dayName = weekdayShort[d.getDay()] || 'DAY';
          dayNumber = String(d.getDate()).padStart(2, '0');
        }
      }
      const minor = occ.outstanding_balance_minor ?? occ.nominal_amount_minor
        ?? parentItem?.price_minor ?? parentItem?.amount_minor ?? 0;
      const curr = (occ.currency || parentItem?.currency || primaryCurrency || 'INR').toUpperCase();
      const formattedAmount = formatMinorCurrency(minor, curr);

      return {
        id: occ.occurrence_id || occ.id,
        occurrence: occ,
        item: parentItem,
        date: dayNumber,
        day: dayName,
        title: parentItem?.title || occ.item_title || 'Scheduled Item',
        category: parentItem?.category || occ.item_type || 'Schedule',
        amount: formattedAmount,
        type: parentItem?.type || occ.item_type || 'bill',
        settlementStatus: occ.settlement_status || 'unpaid',
        dueDate: occ.due_date,
      };
    });
  }, [monthOccurrences, items, primaryCurrency]);

  // Sum commitments for this month cleanly separated by currency
  const monthTotalFormatted = useMemo(() => {
    if (monthSchedule.length === 0) return formatMinorCurrency(0, primaryCurrency);
    const byCurr = {};
    for (const item of monthSchedule) {
      const minor = item.occurrence.outstanding_balance_minor ?? item.occurrence.nominal_amount_minor ?? 0;
      const c = (item.occurrence.currency || primaryCurrency).toUpperCase();
      byCurr[c] = (byCurr[c] || 0) + minor;
    }
    return Object.entries(byCurr)
      .map(([curr, min]) => formatMinorCurrency(min, curr))
      .join(' · ');
  }, [monthSchedule, primaryCurrency]);

  // Selected day civil date string (YYYY-MM-DD)
  const selectedDateStr = useMemo(() => {
    return `${currentYear}-${String(currentMonthIndex + 1).padStart(2, '0')}-${String(selectedDay).padStart(2, '0')}`;
  }, [currentYear, currentMonthIndex, selectedDay]);

  // Occurrences scheduled on the selected day
  const selectedDayItems = useMemo(() => {
    return monthSchedule.filter((item) => item.dueDate === selectedDateStr);
  }, [monthSchedule, selectedDateStr]);

  const getStatusBadge = (event) => {
    const isPaid = event.settlementStatus === 'paid' || event.settlementStatus === 'overpaid';
    const isOverdue = !isPaid && event.dueDate && event.dueDate < todayCivil();
    if (isPaid) {
      return {
        label: 'PAID',
        bg: isDark ? 'rgba(16, 185, 129, 0.2)' : 'rgba(16, 185, 129, 0.12)',
        color: '#10B981',
      };
    }
    if (isOverdue) {
      return {
        label: 'OVERDUE',
        bg: isDark ? 'rgba(233, 97, 64, 0.2)' : 'rgba(233, 97, 64, 0.12)',
        color: '#E96140',
      };
    }
    return {
      label: 'DUE',
      bg: isDark ? 'rgba(22, 88, 244, 0.2)' : 'rgba(22, 88, 244, 0.12)',
      color: '#1658F4',
    };
  };

  const handleOpenDetail = (event) => {
    if (event.item) {
      setSelectedItem({
        ...event.item,
        occurrenceId: event.id,
        amountFormatted: event.amount,
      });
    } else {
      setSelectedItem({
        title: event.title,
        subtitle: `${event.category} · ${event.amount}`,
        type: event.type,
        amountFormatted: event.amount,
        occurrenceId: event.id,
      });
    }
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
                {monthTotalFormatted}
              </Text>
            </View>
            <View style={[styles.commitmentChip, { backgroundColor: theme.surfaceSoft, borderColor: theme.borderSubtle }]}>
              <Text style={[styles.commitmentsCount, { color: isDark ? '#FFFFFF' : '#121715' }]}>
                {monthSchedule.length} commitment{monthSchedule.length === 1 ? '' : 's'}
              </Text>
            </View>
          </View>
        </View>

        {/* Day Focus Section */}
        <View style={styles.scheduleSection}>
          <View style={styles.scheduleHeader}>
            <View>
              <Text style={[styles.scheduleEyebrow, { color: isDark ? '#D9F15D' : '#121715' }]}>
                DAY SCHEDULE
              </Text>
              <Text style={[styles.scheduleTitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
                {selectedDay} {MONTH_NAMES[currentMonthIndex]}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.todayChip, { borderColor: theme.border }]}
              onPress={handleJumpToday}
              activeOpacity={0.7}
            >
              <Text style={[styles.todayLink, { color: isDark ? '#D9F15D' : '#121715' }]}>Today</Text>
            </TouchableOpacity>
          </View>

          {selectedDayItems.length === 0 ? (
            <View style={[styles.emptyDayCard, { backgroundColor: theme.surface, borderColor: isDark ? theme.border : '#121715' }]}>
              <Ionicons name="calendar-clear-outline" size={24} color={theme.textMuted} style={{ marginBottom: 4 }} />
              <Text style={[styles.emptyDayText, { color: theme.textMuted }]}>
                No payments or dues scheduled for this date.
              </Text>
            </View>
          ) : (
            selectedDayItems.map((event) => {
              const badge = getStatusBadge(event);
              return (
                <TouchableOpacity
                  key={`day-focus-${event.id}`}
                  style={[styles.ledgerRow, { borderBottomColor: theme.line }]}
                  onPress={() => handleOpenDetail(event)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.dateBlock, { backgroundColor: isDark ? '#202622' : '#EEF0EC', borderColor: theme.borderSubtle }]}>
                    <Text style={[styles.dateBlockNum, { color: theme.text }]}>{event.date}</Text>
                    <Text style={[styles.dateBlockDay, { color: theme.textMuted }]}>{event.day}</Text>
                  </View>

                  <View style={styles.ledgerInfoCol}>
                    <Text style={[styles.ledgerTitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
                      {event.title}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 }}>
                      <Text style={[styles.ledgerMeta, { color: isDark ? '#C7D6D3' : '#1E2B27' }]}>
                        {event.category}
                      </Text>
                      <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
                        <Text style={[styles.statusBadgeText, { color: badge.color }]}>{badge.label}</Text>
                      </View>
                    </View>
                  </View>

                  <View style={[styles.priceChip, { backgroundColor: isDark ? '#202622' : '#EEF0EC', borderColor: theme.borderSubtle }]}>
                    <Text style={[styles.priceChipText, { color: isDark ? '#FFFFFF' : '#121715' }]}>
                      {event.amount}
                    </Text>
                  </View>

                  <Ionicons name="chevron-forward" size={16} color={isDark ? '#8A9994' : '#121715'} />
                </TouchableOpacity>
              );
            })
          )}
        </View>

        {/* Full Month Overview Section */}
        <View style={styles.scheduleSection}>
          <View style={styles.scheduleHeader}>
            <View>
              <Text style={[styles.scheduleEyebrow, { color: isDark ? '#D9F15D' : '#121715' }]}>
                FULL MONTH SCHEDULE
              </Text>
              <Text style={[styles.scheduleTitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
                All dues in {MONTH_NAMES[currentMonthIndex]}
              </Text>
            </View>
          </View>

          {/* Clean Ledger Rows or Empty State */}
          {monthSchedule.length === 0 ? (
            <View style={[styles.emptyScheduleCard, { backgroundColor: theme.surface, borderColor: isDark ? theme.border : '#121715' }]}>
              <View style={[styles.emptyIconCircle, { backgroundColor: isDark ? 'rgba(217, 241, 93, 0.15)' : 'rgba(18, 23, 21, 0.08)' }]}>
                <Ionicons name="calendar-outline" size={24} color={isDark ? '#D9F15D' : '#121715'} />
              </View>
              <Text style={[styles.emptyTitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
                No scheduled dues
              </Text>
              <Text style={[styles.emptySubtitle, { color: isDark ? '#C7D6D3' : '#6A7874' }]}>
                Nothing is due in {MONTH_NAMES[currentMonthIndex]} {currentYear}.
              </Text>
            </View>
          ) : (
            monthSchedule.map((event) => {
              const badge = getStatusBadge(event);
              return (
                <TouchableOpacity
                  key={`all-month-${event.id || `${event.title}-${event.date}`}`}
                  style={[styles.ledgerRow, { borderBottomColor: theme.line }]}
                  onPress={() => handleOpenDetail(event)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.dateBlock, { backgroundColor: isDark ? '#202622' : '#EEF0EC', borderColor: theme.borderSubtle }]}>
                    <Text style={[styles.dateBlockNum, { color: theme.text }]}>{event.date}</Text>
                    <Text style={[styles.dateBlockDay, { color: theme.textMuted }]}>{event.day}</Text>
                  </View>

                  <View style={styles.ledgerInfoCol}>
                    <Text style={[styles.ledgerTitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
                      {event.title}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 }}>
                      <Text style={[styles.ledgerMeta, { color: isDark ? '#C7D6D3' : '#1E2B27' }]}>
                        {event.category}
                      </Text>
                      <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
                        <Text style={[styles.statusBadgeText, { color: badge.color }]}>{badge.label}</Text>
                      </View>
                    </View>
                  </View>

                  <View style={[styles.priceChip, { backgroundColor: isDark ? '#202622' : '#EEF0EC', borderColor: theme.borderSubtle }]}>
                    <Text style={[styles.priceChipText, { color: isDark ? '#FFFFFF' : '#121715' }]}>
                      {event.amount}
                    </Text>
                  </View>

                  <Ionicons name="chevron-forward" size={16} color={isDark ? '#8A9994' : '#121715'} />
                </TouchableOpacity>
              );
            })
          )}

          {/* Quiet Days Note */}
          <View style={[styles.quietBanner, { backgroundColor: isDark ? '#1C2420' : '#F1F7EE', borderColor: isDark ? '#2E3531' : '#121715' }]}>
            <View style={[styles.checkCircle, { backgroundColor: '#10B981' }]}>
              <Ionicons name="checkmark" size={14} color="#FFFFFF" />
            </View>
            <View style={styles.quietTextCol}>
              <Text style={[styles.quietTitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
                {monthSchedule.length > 0 ? `${monthSchedule.length} upcoming commitments` : 'Calendar is clear'}
              </Text>
              <Text style={[styles.quietSubtitle, { color: isDark ? '#C7D6D3' : '#1E2B27' }]}>
                {monthSchedule.length > 0
                  ? 'Tap any item to view its details or settle payments.'
                  : 'Zero bills or renewals due. Nothing needs your attention.'}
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
  emptyScheduleCard: {
    padding: 24,
    borderRadius: 18,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 12,
  },
  emptyIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '900',
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyDayCard: {
    padding: 18,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 8,
  },
  emptyDayText: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  statusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusBadgeText: {
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
});
