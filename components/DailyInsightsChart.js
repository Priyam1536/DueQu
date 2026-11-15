// LifeOS Unified Life Item Engine — Dynamic Daily Insights Chart
// Calculates exact daily commitments from SQLite occurrences for individual months.
// Handles leap years, multi-currency datasets, interactive day inspection, and adaptive scales.

import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  formatMinorCurrency,
  formatCompactMinorCurrency,
  getCurrencySymbol,
} from '../utils/currencyRegistry';
import {
  getDaysInMonth,
  formatCivilDate,
  parseCivilDate,
  todayCivil,
} from '../utils/scheduleCalculator';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export default function DailyInsightsChart({
  occurrences = [],
  items = [],
  year,
  month,
  isHistorical = false,
  primaryCurrency = 'INR',
  isDark = true,
}) {
  const currentToday = parseCivilDate(todayCivil());
  const daysInMonth = useMemo(() => getDaysInMonth(year, month), [year, month]);

  // Isolate distinct currencies present in this period
  const currenciesPresent = useMemo(() => {
    const set = new Set();
    for (const occ of occurrences) {
      if (occ.currency) {
        set.add(occ.currency.toUpperCase());
      }
    }
    if (set.size === 0) {
      set.add((primaryCurrency || 'INR').toUpperCase());
    }
    return Array.from(set);
  }, [occurrences, primaryCurrency]);

  const [activeCurrency, setActiveCurrency] = useState(
    currenciesPresent[0] || (primaryCurrency || 'INR').toUpperCase()
  );

  useEffect(() => {
    if (!currenciesPresent.includes(activeCurrency)) {
      setActiveCurrency(currenciesPresent[0] || (primaryCurrency || 'INR').toUpperCase());
    }
  }, [currenciesPresent, activeCurrency, primaryCurrency]);

  // Group occurrences strictly by civil date for the active currency
  const { daysList, maxDayMinor, totalMonthMinor } = useMemo(() => {
    const dayMap = {};
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = formatCivilDate(year, month, d);
      dayMap[dateStr] = {
        day: d,
        dateStr,
        totalMinor: 0,
        items: [],
      };
    }

    let total = 0;
    for (const occ of occurrences) {
      const c = (occ.currency || primaryCurrency || 'INR').toUpperCase();
      if (c !== activeCurrency) continue;
      if (!occ.due_date || !dayMap[occ.due_date]) continue;

      const minor = isHistorical
        ? (occ.settled_amount_minor ?? occ.nominal_amount_minor ?? 0)
        : (occ.outstanding_balance_minor ?? occ.nominal_amount_minor ?? 0);

      const parent = (items || []).find((it) => it.id === occ.item_id);
      const title = occ.item_title || parent?.title || 'Obligation';

      dayMap[occ.due_date].totalMinor += minor;
      total += minor;

      if (minor > 0) {
        dayMap[occ.due_date].items.push({
          title,
          amountMinor: minor,
          amountFormatted: formatMinorCurrency(minor, activeCurrency),
        });
      }
    }

    const list = [];
    let max = 0;
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = formatCivilDate(year, month, d);
      const entry = dayMap[dateStr];
      if (entry.totalMinor > max) max = entry.totalMinor;
      list.push(entry);
    }

    return { daysList: list, maxDayMinor: max, totalMonthMinor: total };
  }, [occurrences, items, year, month, daysInMonth, activeCurrency, isHistorical, primaryCurrency]);

  // Default selected day: today (if in current month) or first day with commitments or Day 1
  const [selectedDay, setSelectedDay] = useState(1);

  useEffect(() => {
    if (year === currentToday.year && month === currentToday.month) {
      setSelectedDay(currentToday.day);
    } else {
      // Pick the first day with an obligation or day 1
      const firstActive = daysList.find((d) => d.totalMinor > 0);
      setSelectedDay(firstActive ? firstActive.day : 1);
    }
  }, [year, month, daysInMonth]);

  const selectedEntry = daysList[selectedDay - 1] || daysList[0] || {
    day: 1,
    totalMinor: 0,
    items: [],
  };

  // Adaptive Y-axis scale
  const yAxisMax = maxDayMinor > 0 ? maxDayMinor : 100000;
  const yAxisMid = Math.round(yAxisMax / 2);

  const monthName = MONTH_NAMES[month - 1] || 'Month';

  return (
    <View style={styles.container}>
      {/* Chart Top Row: Mode label and Currency Selector Tabs */}
      <View style={styles.topControlRow}>
        <View style={styles.modeBadgeWrap}>
          <View style={[styles.pulseDot, { backgroundColor: isHistorical ? '#10B981' : '#D9F15D' }]} />
          <Text style={[styles.modeLabel, { color: isDark ? '#FFFFFF' : '#121715' }]}>
            {isHistorical ? 'HISTORICAL SETTLED SPEND' : 'DAILY SCHEDULED DUES'}
          </Text>
        </View>

        {currenciesPresent.length > 1 && (
          <View style={styles.currencyPillGroup}>
            {currenciesPresent.map((curr) => {
              const isSelected = curr === activeCurrency;
              return (
                <TouchableOpacity
                  key={curr}
                  style={[
                    styles.currencyPill,
                    isSelected && {
                      backgroundColor: isDark ? '#D9F15D' : '#121715',
                      borderColor: isDark ? '#D9F15D' : '#121715',
                    },
                  ]}
                  onPress={() => setActiveCurrency(curr)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.currencyPillText,
                      { color: isSelected ? (isDark ? '#121715' : '#FFFFFF') : (isDark ? '#A1B0AC' : '#64748B') },
                    ]}
                  >
                    {curr}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>

      {/* Interactive Detail Inspector Banner */}
      <View
        style={[
          styles.inspectorBanner,
          {
            backgroundColor: isDark ? '#162320' : '#F1F5F9',
            borderColor: isDark ? '#2E4952' : '#CBD5E1',
          },
        ]}
      >
        <View style={styles.inspectorLeft}>
          <Text style={[styles.inspectorDate, { color: isDark ? '#A1B0AC' : '#64748B' }]}>
            {selectedEntry.day} {monthName} {year}
          </Text>
          <Text style={[styles.inspectorAmount, { color: isDark ? '#FFFFFF' : '#121715' }]}>
            {formatMinorCurrency(selectedEntry.totalMinor, activeCurrency)}
          </Text>
        </View>

        <View style={styles.inspectorRight}>
          {selectedEntry.items.length > 0 ? (
            <ScrollView
              style={{ maxHeight: 42 }}
              showsVerticalScrollIndicator={false}
            >
              {selectedEntry.items.map((it, idx) => (
                <Text
                  key={idx}
                  style={[styles.inspectorItemText, { color: isDark ? '#D9F15D' : '#1658F4' }]}
                  numberOfLines={1}
                >
                  • {it.title} ({it.amountFormatted})
                </Text>
              ))}
            </ScrollView>
          ) : (
            <Text style={[styles.inspectorEmptyText, { color: isDark ? '#7E918B' : '#94A3B8' }]}>
              No commitments scheduled
            </Text>
          )}
        </View>
      </View>

      {/* Main Bar Chart with Y-Axis and Interactive Bars */}
      <View style={styles.chartMain}>
        {/* Y Axis Guide */}
        <View style={styles.yAxisGuide}>
          <Text style={[styles.yAxisText, { color: isDark ? 'rgba(255, 255, 255, 0.45)' : '#64748B' }]}>
            {formatCompactMinorCurrency(yAxisMax, activeCurrency)}
          </Text>
          <Text style={[styles.yAxisText, { color: isDark ? 'rgba(255, 255, 255, 0.45)' : '#64748B' }]}>
            {formatCompactMinorCurrency(yAxisMid, activeCurrency)}
          </Text>
          <Text style={[styles.yAxisText, { color: isDark ? 'rgba(255, 255, 255, 0.45)' : '#64748B' }]}>
            0
          </Text>
        </View>

        {/* Scrollable Bars Track */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.barsScrollTrack}
        >
          {daysList.map((entry) => {
            const isSelected = entry.day === selectedDay;
            const hasAmount = entry.totalMinor > 0;
            // Calculate proportional bar height between 8px and 88px
            const barHeight = hasAmount
              ? Math.max(10, Math.round((entry.totalMinor / yAxisMax) * 88))
              : 4;

            const isToday =
              year === currentToday.year &&
              month === currentToday.month &&
              entry.day === currentToday.day;

            return (
              <TouchableOpacity
                key={entry.day}
                style={styles.barColumn}
                onPress={() => setSelectedDay(entry.day)}
                activeOpacity={0.7}
              >
                {/* Active Day Top Pip */}
                <View style={styles.barIndicatorSlot}>
                  {isSelected && (
                    <View
                      style={[
                        styles.selectedDayPip,
                        { backgroundColor: isDark ? '#D9F15D' : '#1658F4' },
                      ]}
                    />
                  )}
                </View>

                {/* Bar Slot */}
                <View style={styles.barSlot}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        height: barHeight,
                        backgroundColor: hasAmount
                          ? isSelected
                            ? isDark ? '#D9F15D' : '#1658F4'
                            : isDark ? 'rgba(217, 241, 93, 0.7)' : 'rgba(22, 88, 244, 0.65)'
                          : isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 23, 42, 0.12)',
                      },
                    ]}
                  />
                </View>

                {/* Day Number Label */}
                <Text
                  style={[
                    styles.dayLabelText,
                    {
                      color: isSelected
                        ? isDark ? '#D9F15D' : '#1658F4'
                        : isToday
                        ? isDark ? '#FFFFFF' : '#0F172A'
                        : isDark ? 'rgba(255, 255, 255, 0.5)' : '#64748B',
                      fontWeight: isSelected || isToday ? '900' : '600',
                    },
                  ]}
                >
                  {entry.day}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 14,
    marginBottom: 4,
  },
  topControlRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  modeBadgeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  modeLabel: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  currencyPillGroup: {
    flexDirection: 'row',
    gap: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    padding: 2,
    borderRadius: 8,
  },
  currencyPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  currencyPillText: {
    fontSize: 10,
    fontWeight: '900',
  },
  inspectorBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    marginBottom: 12,
  },
  inspectorLeft: {
    minWidth: 110,
  },
  inspectorDate: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  inspectorAmount: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.4,
    marginTop: 1,
  },
  inspectorRight: {
    flex: 1,
    paddingLeft: 12,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  inspectorItemText: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 2,
  },
  inspectorEmptyText: {
    fontSize: 11,
    fontWeight: '500',
    fontStyle: 'italic',
  },
  chartMain: {
    flexDirection: 'row',
    height: 130,
    alignItems: 'flex-end',
  },
  yAxisGuide: {
    width: 44,
    height: 108,
    justifyContent: 'space-between',
    paddingBottom: 20,
    paddingRight: 6,
    alignItems: 'flex-end',
  },
  yAxisText: {
    fontSize: 9,
    fontWeight: '700',
  },
  barsScrollTrack: {
    paddingRight: 16,
    alignItems: 'flex-end',
  },
  barColumn: {
    width: 22,
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginHorizontal: 2,
  },
  barIndicatorSlot: {
    height: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 3,
  },
  selectedDayPip: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  barSlot: {
    height: 90,
    width: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  barFill: {
    width: 10,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  dayLabelText: {
    fontSize: 9,
    marginTop: 6,
  },
});
