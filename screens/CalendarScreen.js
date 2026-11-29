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
import { formatCompactMinorCurrency } from '../utils/currencyRegistry';
import { todayCivil, parseCivilDate } from '../utils/scheduleCalculator';
import ItemAvatar from '../components/ItemAvatar';
import ItemDetailModal from './ItemDetailModal';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL_WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export default function CalendarScreen({ go }) {
  const { theme, isDark } = useTheme();
  const { items = [], occurrences = [], primaryCurrency = 'INR', markPaid } = useItems();

  const today = new Date();
  const todayStr = todayCivil();
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonthIndex, setCurrentMonthIndex] = useState(today.getMonth());
  const [selectedDay, setSelectedDay] = useState(today.getDate());
  const [selectedItem, setSelectedItem] = useState(null);
  const [detailVisible, setDetailVisible] = useState(false);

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

  const currentMonthPrefix = `${currentYear}-${String(currentMonthIndex + 1).padStart(2, '0')}`;

  const monthOccurrences = useMemo(() => {
    if (!occurrences || occurrences.length === 0) return [];
    return occurrences
      .filter((occ) => occ.due_date && occ.due_date.startsWith(currentMonthPrefix))
      .sort((a, b) => a.due_date.localeCompare(b.due_date));
  }, [occurrences, currentMonthPrefix]);

  // Map day -> { count, hasUnpaid, hasOverdue }
  const dayStatsMap = useMemo(() => {
    const map = {};
    for (const occ of monthOccurrences) {
      if (!occ.due_date) continue;
      const parts = occ.due_date.split('-');
      const d = parseInt(parts[2], 10);
      if (isNaN(d)) continue;
      if (!map[d]) map[d] = { count: 0, hasUnpaid: false, hasOverdue: false };
      map[d].count += 1;
      const isPaid = occ.settlement_status === 'paid' || occ.settlement_status === 'overpaid';
      if (!isPaid) {
        map[d].hasUnpaid = true;
        if (occ.due_date < todayStr) map[d].hasOverdue = true;
      }
    }
    return map;
  }, [monthOccurrences, todayStr]);

  const calendarWeeks = useMemo(() => {
    const daysInMonth = new Date(currentYear, currentMonthIndex + 1, 0).getDate();
    let firstDayOfWeek = new Date(currentYear, currentMonthIndex, 1).getDay();
    firstDayOfWeek = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1; // Monday = 0

    const cells = [];
    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({ day: null, key: `empty-${i}` });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${currentYear}-${String(currentMonthIndex + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({
        day: d,
        dateStr,
        stats: dayStatsMap[d] || null,
        isToday: dateStr === todayStr,
        key: `day-${d}`,
      });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ day: null, key: `tail-${cells.length}` });
    }
    const weeks = [];
    for (let i = 0; i < cells.length; i += 7) {
      weeks.push(cells.slice(i, i + 7));
    }
    return weeks;
  }, [currentYear, currentMonthIndex, dayStatsMap, todayStr]);

  const selectedDateStr = useMemo(() => {
    return `${currentYear}-${String(currentMonthIndex + 1).padStart(2, '0')}-${String(selectedDay).padStart(2, '0')}`;
  }, [currentYear, currentMonthIndex, selectedDay]);

  const selectedDayTitle = useMemo(() => {
    const jsDate = new Date(currentYear, currentMonthIndex, selectedDay);
    const weekday = FULL_WEEKDAYS[jsDate.getDay()];
    return `${weekday}, ${selectedDay} ${MONTH_NAMES[currentMonthIndex]}`;
  }, [currentYear, currentMonthIndex, selectedDay]);

  // Selected day occurrences + any overdue items if viewing today
  const selectedDayItems = useMemo(() => {
    const exact = monthOccurrences.filter((occ) => occ.due_date === selectedDateStr);
    const combined = [...exact];

    // If viewing today, also include overdue unpaid occurrences so they are immediately visible
    if (selectedDateStr === todayStr) {
      for (const occ of occurrences) {
        if (
          occ.due_date &&
          occ.due_date < todayStr &&
          occ.settlement_status !== 'paid' &&
          occ.settlement_status !== 'overpaid' &&
          !combined.some((c) => (c.occurrence_id || c.id) === (occ.occurrence_id || occ.id))
        ) {
          combined.unshift(occ);
        }
      }
    }

    return combined.map((occ) => {
      const parentItem = items.find((it) => it.id === occ.item_id);
      const minor =
        occ.outstanding_balance_minor ??
        occ.nominal_amount_minor ??
        parentItem?.price_minor ??
        parentItem?.amount_minor ??
        0;
      const curr = (occ.currency || parentItem?.currency || primaryCurrency || 'INR').toUpperCase();
      const amountFormatted = minor > 0 ? formatCompactMinorCurrency(minor, curr) : '—';
      const isPaid = occ.settlement_status === 'paid' || occ.settlement_status === 'overpaid';
      const isOverdue = !isPaid && occ.due_date && occ.due_date < todayStr;

      let statusLabel = 'Scheduled';
      if (isPaid) {
        statusLabel = 'Paid';
      } else if (isOverdue) {
        try {
          const p = parseCivilDate(occ.due_date);
          statusLabel = `Overdue since ${p.day} ${SHORT_MONTHS[p.month - 1]}`;
        } catch {
          statusLabel = 'Overdue';
        }
      } else if (occ.due_date === todayStr) {
        statusLabel = 'Today';
      } else if (occ.due_date) {
        try {
          const p = parseCivilDate(occ.due_date);
          statusLabel = `Due ${p.day} ${SHORT_MONTHS[p.month - 1]}`;
        } catch {
          statusLabel = occ.due_date;
        }
      }

      const rawFreq = parentItem?.details?.billing_frequency || parentItem?.frequency || '';
      const freqLabel = rawFreq
        ? rawFreq.charAt(0).toUpperCase() + rawFreq.slice(1).replace('_', ' ')
        : '';

      return {
        id: occ.occurrence_id || occ.id,
        occurrenceId: occ.occurrence_id || occ.id,
        item: parentItem,
        title: parentItem?.title || occ.item_title || 'Scheduled Item',
        type: parentItem?.type || occ.item_type || 'bill',
        amountFormatted,
        statusLabel,
        isPaid,
        isOverdue,
        freqLabel,
      };
    });
  }, [monthOccurrences, occurrences, selectedDateStr, todayStr, items, primaryCurrency]);

  const handleOpenDetail = (entry) => {
    const resolved = entry.item
      ? {
          ...entry.item,
          occurrenceId: entry.occurrenceId,
          amountFormatted: entry.amountFormatted,
          dueText: entry.statusLabel,
        }
      : {
          title: entry.title,
          type: entry.type,
          amountFormatted: entry.amountFormatted,
          occurrenceId: entry.occurrenceId,
          dueText: entry.statusLabel,
        };
    setSelectedItem(resolved);
    setDetailVisible(true);
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Calendar</Text>
          <Text style={[styles.headerSubtitle, { color: theme.textMuted }]}>
            Dues & commitments
          </Text>
        </View>

        {/* Month Calendar Card */}
        <View style={[styles.calendarCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.monthNavRow}>
            <Text style={[styles.monthTitle, { color: theme.text }]}>
              {MONTH_NAMES[currentMonthIndex]}{' '}
              <Text style={{ color: theme.textMuted, fontWeight: '500' }}>{currentYear}</Text>
            </Text>

            <View style={styles.arrowControls}>
              <TouchableOpacity
                style={[styles.arrowBtn, { backgroundColor: isDark ? '#222429' : '#ECEEF2' }]}
                onPress={handlePrevMonth}
                activeOpacity={0.75}
              >
                <Ionicons name="chevron-back" size={16} color={theme.text} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.arrowBtn, { backgroundColor: isDark ? '#222429' : '#ECEEF2' }]}
                onPress={handleNextMonth}
                activeOpacity={0.75}
              >
                <Ionicons name="chevron-forward" size={16} color={theme.text} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Weekday Headers */}
          <View style={styles.weekdayRow}>
            {WEEKDAYS.map((wd, idx) => (
              <Text key={`${wd}-${idx}`} style={[styles.weekdayText, { color: theme.textMuted }]}>
                {wd}
              </Text>
            ))}
          </View>

          {/* Day Grid */}
          <View style={styles.gridWrap}>
            {calendarWeeks.map((week, wIdx) => (
              <View key={`week-${wIdx}`} style={styles.weekRow}>
                {week.map((cell) => {
                  if (!cell.day) {
                    return <View key={cell.key} style={styles.dayCellSpacer} />;
                  }

                  const isSelected = cell.day === selectedDay;
                  const stats = cell.stats;

                  let cellBg = isDark ? '#222429' : '#ECEEF2';
                  let textColor = theme.text;

                  if (stats) {
                    if (stats.hasOverdue || (stats.hasUnpaid && stats.count >= 2)) {
                      cellBg = isDark ? '#6E3621' : 'rgba(255, 107, 44, 0.28)';
                    } else if (stats.hasUnpaid) {
                      cellBg = isDark ? '#3A231B' : 'rgba(255, 107, 44, 0.14)';
                    } else {
                      cellBg = isDark ? '#1A2B24' : 'rgba(52, 199, 123, 0.16)';
                    }
                  }

                  if (cell.isToday && !isSelected) {
                    cellBg = '#FF6B2C';
                    textColor = '#121214';
                  }

                  return (
                    <TouchableOpacity
                      key={cell.key}
                      style={[
                        styles.dayCell,
                        { backgroundColor: cellBg },
                        isSelected && {
                          borderWidth: 2,
                          borderColor: isDark ? '#FFFFFF' : '#121316',
                        },
                      ]}
                      onPress={() => setSelectedDay(cell.day)}
                      activeOpacity={0.75}
                    >
                      <Text style={[styles.dayText, { color: textColor }]}>{cell.day}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
          </View>
        </View>

        {/* Selected Day Agenda */}
        <View style={styles.agendaHeader}>
          <Text style={[styles.agendaTitle, { color: theme.text }]}>{selectedDayTitle}</Text>
          <Text style={[styles.agendaCount, { color: theme.textMuted }]}>
            {selectedDayItems.length} {selectedDayItems.length === 1 ? 'item' : 'items'}
          </Text>
        </View>

        {selectedDayItems.length > 0 ? (
          <View style={[styles.groupedCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            {selectedDayItems.map((entry, idx) => (
              <TouchableOpacity
                key={entry.id || idx}
                style={[
                  styles.agendaRow,
                  idx > 0 && { borderTopWidth: 1, borderTopColor: theme.divider },
                ]}
                onPress={() => handleOpenDetail(entry)}
                activeOpacity={0.75}
              >
                <ItemAvatar
                  title={entry.title}
                  type={entry.type}
                  logoUrl={entry.item?.brand_logo_url}
                  domain={entry.item?.brand_domain}
                  size={40}
                  borderRadius={11}
                />
                <View style={styles.agendaInfo}>
                  <Text style={[styles.agendaItemTitle, { color: theme.text }]} numberOfLines={1}>
                    {entry.title}
                  </Text>
                  <Text
                    style={[
                      styles.agendaItemStatus,
                      {
                        color: entry.isOverdue
                          ? '#FF6B2C'
                          : entry.isPaid
                            ? '#34C77B'
                            : theme.textMuted,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {entry.statusLabel}
                  </Text>
                </View>

                <View style={styles.agendaRight}>
                  <Text style={[styles.agendaAmount, { color: theme.text }]}>
                    {entry.amountFormatted}
                  </Text>
                  {Boolean(entry.freqLabel) && (
                    <Text style={[styles.agendaFreq, { color: theme.textMuted }]}>
                      {entry.freqLabel}
                    </Text>
                  )}
                </View>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <View style={[styles.emptyCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.emptyText, { color: theme.textMuted }]}>
              No dues scheduled for {selectedDay} {MONTH_NAMES[currentMonthIndex]}.
            </Text>
          </View>
        )}

        <View style={{ height: 112 }} />
      </ScrollView>

      <ItemDetailModal
        visible={detailVisible}
        item={selectedItem}
        onClose={() => setDetailVisible(false)}
        onMarkPaid={markPaid}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  header: {
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.6,
    marginBottom: 3,
  },
  headerSubtitle: {
    fontSize: 13.5,
    fontWeight: '400',
  },
  calendarCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    marginBottom: 22,
  },
  monthNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  monthTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  arrowControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  arrowBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  weekdayText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11.5,
    fontWeight: '500',
  },
  gridWrap: {
    gap: 6,
  },
  weekRow: {
    flexDirection: 'row',
    gap: 6,
  },
  dayCellSpacer: {
    flex: 1,
    height: 40,
  },
  dayCell: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: {
    fontSize: 14,
    fontWeight: '600',
  },
  agendaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  agendaTitle: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  agendaCount: {
    fontSize: 13,
    fontWeight: '500',
  },
  groupedCard: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  agendaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 12,
  },
  agendaInfo: {
    flex: 1,
  },
  agendaItemTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  agendaItemStatus: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  agendaRight: {
    alignItems: 'flex-end',
  },
  agendaAmount: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  agendaFreq: {
    fontSize: 12,
    fontWeight: '400',
  },
  emptyCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 22,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13.5,
  },
});
