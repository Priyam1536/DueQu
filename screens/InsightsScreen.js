import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Pressable,
  Dimensions,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useItems } from '../context/ItemContext';
import {
  getPeriodDateRange,
  calculateFinancialOverview,
  calculateSpendingBreakdown,
  calculateMonthlyComparison,
  calculate30DayOutlook,
  calculateRecentTransactions,
  MONTH_NAMES,
} from '../services/insightsService';
import {
  todayCivil,
  parseCivilDate,
} from '../utils/scheduleCalculator';
import ItemDetailModal from './ItemDetailModal';

const { width } = Dimensions.get('window');

export default function InsightsScreen({ go }) {
  const { theme, isDark } = useTheme();
  const {
    items = [],
    occurrences = [],
    payments = [],
    primaryCurrency = 'INR',
    accountRegion = 'IN',
    refreshItems,
  } = useItems();

  const [selectedPeriod, setSelectedPeriod] = useState('this_month');
  const [periodModalVisible, setPeriodModalVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [detailVisible, setDetailVisible] = useState(false);

  // Standard predefined period options
  const STANDARD_PERIOD_OPTIONS = [
    { id: 'this_month', label: 'This Month' },
    { id: 'prev_month', label: 'Previous Month' },
    { id: 'last_3_months', label: 'Last 3 Months' },
    { id: 'last_6_months', label: 'Last 6 Months' },
    { id: 'last_12_months', label: 'Last 12 Months' },
    {
      id: 'financial_year',
      label: accountRegion === 'IN' ? 'This Financial Year (Apr-Mar)' : 'This Fiscal Year (Jan-Dec)',
    },
  ];

  // Dynamically generate the past 12 individual months from today
  const dynamicMonthOptions = useMemo(() => {
    const today = parseCivilDate(todayCivil());
    const options = [];
    for (let i = 0; i < 12; i++) {
      let y = today.year;
      let m = today.month - i;
      while (m <= 0) {
        m += 12;
        y -= 1;
      }
      const id = `month_${y}_${String(m).padStart(2, '0')}`;
      const label = `${MONTH_NAMES[m - 1]} ${y}`;
      options.push({ id, label, year: y, month: m });
    }
    return options;
  }, []);

  // Compute selected period start & end dates
  const periodDates = useMemo(() => {
    return getPeriodDateRange(selectedPeriod, accountRegion, todayCivil());
  }, [selectedPeriod, accountRegion]);

  // Section 1: Financial Overview (Total Spent, Upcoming Dues, Completed, Remaining)
  const overview = useMemo(() => {
    return calculateFinancialOverview({
      payments,
      occurrences,
      periodDates,
      primaryCurrency,
      today: todayCivil(),
    });
  }, [payments, occurrences, periodDates, primaryCurrency]);

  // Section 2: Spending Breakdown by Category & Currency
  const breakdownByCurrency = useMemo(() => {
    return calculateSpendingBreakdown({
      payments,
      occurrences,
      items,
      periodDates,
      primaryCurrency,
    });
  }, [payments, occurrences, items, periodDates, primaryCurrency]);

  // Section 3: Monthly Comparison (Current vs Previous Month)
  const monthlyComparisonList = useMemo(() => {
    return calculateMonthlyComparison({
      payments,
      occurrences,
      targetYear: periodDates.targetYear,
      targetMonth: periodDates.targetMonth,
      primaryCurrency,
      today: todayCivil(),
    });
  }, [payments, occurrences, periodDates.targetYear, periodDates.targetMonth, primaryCurrency]);

  // Section 4: 30-Day Outlook (Forward-looking, next 30 days)
  const outlook = useMemo(() => {
    return calculate30DayOutlook({
      occurrences,
      items,
      primaryCurrency,
      today: todayCivil(),
      limit: 5,
    });
  }, [occurrences, items, primaryCurrency]);

  // Section 5: Recent Transactions (Latest 5 ledger transactions)
  const recentTransactions = useMemo(() => {
    return calculateRecentTransactions({
      payments,
      items,
      primaryCurrency,
      limit: 5,
    });
  }, [payments, items, primaryCurrency]);

  // Handler to open item details
  const handleOpenDetail = (itemOrOcc) => {
    if (!itemOrOcc) return;
    const resolved = itemOrOcc.item
      ? {
          ...itemOrOcc.item,
          amountFormatted: itemOrOcc.amountFormatted || itemOrOcc.item.amountFormatted,
          dueText: itemOrOcc.dueText || itemOrOcc.dateFormatted,
          occurrenceId: itemOrOcc.occurrenceId,
        }
      : itemOrOcc;
    setSelectedItem(resolved);
    setDetailVisible(true);
  };

  return (
    <View style={styles.screen}>
      {/* 1. Header — Brutalist typography & analytics badge */}
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={[styles.headerTitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
            Insights<Text style={{ color: '#1658F4' }}>.</Text>
          </Text>
          <View
            style={[
              styles.titleBadge,
              {
                backgroundColor: isDark ? 'rgba(217, 241, 93, 0.15)' : 'rgba(22, 88, 244, 0.12)',
                borderColor: isDark ? '#D9F15D' : '#1658F4',
              },
            ]}
          >
            <Text style={[styles.titleBadgeText, { color: isDark ? '#D9F15D' : '#1658F4' }]}>
              FINANCIAL INTELLIGENCE
            </Text>
          </View>
        </View>
        <Text style={[styles.headerSubtitle, { color: isDark ? '#A1B0AC' : '#64748B' }]}>
          Cash burn, spending breakdown & payment ledger
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Period Selector Bar */}
        <View style={styles.periodRow}>
          <TouchableOpacity
            style={[
              styles.periodButton,
              { backgroundColor: theme.surface, borderColor: isDark ? theme.border : '#121715' },
            ]}
            onPress={() => setPeriodModalVisible(true)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Select analytics period"
          >
            <Ionicons name="calendar-outline" size={15} color={theme.text} />
            <Text style={[styles.periodText, { color: theme.text }]}>
              {periodDates.displayTitle}
            </Text>
            <Ionicons name="chevron-down" size={14} color={theme.text} />
          </TouchableOpacity>

          <View style={[styles.liveTag, { backgroundColor: theme.surfaceSoft }]}>
            <View
              style={[
                styles.greenPulseDot,
                { backgroundColor: periodDates.isHistorical ? '#F59E0B' : '#10B981' },
              ]}
            />
            <Text style={[styles.updatedText, { color: theme.textMuted }]}>
              {periodDates.isHistorical ? 'HISTORICAL' : 'LIVE LEDGER'}
            </Text>
          </View>
        </View>

        {/* ========================================================
            SECTION 1 — FINANCIAL OVERVIEW (2x2 Responsive Grid)
        ======================================================== */}
        <View style={styles.sectionHeaderWrap}>
          <Text style={[styles.sectionEyebrow, { color: isDark ? '#D9F15D' : '#1658F4' }]}>
            FINANCIAL OVERVIEW
          </Text>
          <Text style={[styles.sectionTitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
            Executive metrics
          </Text>
        </View>

        <View style={styles.overviewGrid}>
          {/* Card A: Total Spent */}
          <View
            style={[
              styles.metricCard,
              { backgroundColor: theme.surface, borderColor: isDark ? theme.border : '#121715' },
            ]}
          >
            <View style={styles.metricCardHeader}>
              <Text style={[styles.metricCardEyebrow, { color: theme.textMuted }]}>
                TOTAL SPENT
              </Text>
              <View style={[styles.metricIconWrap, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
                <Ionicons name="wallet-outline" size={16} color="#10B981" />
              </View>
            </View>
            <Text
              style={[styles.metricCardValue, { color: theme.text }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
            >
              {overview.totalSpentCompact || overview.totalSpentFormatted}
            </Text>
            <Text style={[styles.metricCardCaption, { color: theme.textMuted }]}>
              Settled in {periodDates.displayTitle}
            </Text>
          </View>

          {/* Card B: Upcoming Dues */}
          <View
            style={[
              styles.metricCard,
              { backgroundColor: theme.surface, borderColor: isDark ? theme.border : '#121715' },
            ]}
          >
            <View style={styles.metricCardHeader}>
              <Text style={[styles.metricCardEyebrow, { color: theme.textMuted }]}>
                UPCOMING DUES
              </Text>
              <View style={[styles.metricIconWrap, { backgroundColor: 'rgba(245, 158, 11, 0.15)' }]}>
                <Ionicons name="calendar-outline" size={16} color="#F59E0B" />
              </View>
            </View>
            <Text
              style={[styles.metricCardValue, { color: theme.text }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
            >
              {overview.upcomingDuesCompact || overview.upcomingDuesFormatted}
            </Text>
            <Text style={[styles.metricCardCaption, { color: overview.overdueCount > 0 ? '#E96140' : theme.textMuted }]}>
              {overview.overdueCount > 0
                ? `${overview.overdueCount} overdue · Next 30 days`
                : 'Next 30 days outlook'}
            </Text>
          </View>

          {/* Card C: Payments Completed */}
          <View
            style={[
              styles.metricCard,
              { backgroundColor: theme.surface, borderColor: isDark ? theme.border : '#121715' },
            ]}
          >
            <View style={styles.metricCardHeader}>
              <Text style={[styles.metricCardEyebrow, { color: theme.textMuted }]}>
                COMPLETED
              </Text>
              <View style={[styles.metricIconWrap, { backgroundColor: isDark ? 'rgba(217, 241, 93, 0.15)' : 'rgba(22, 88, 244, 0.12)' }]}>
                <Ionicons name="checkmark-circle-outline" size={16} color={isDark ? '#D9F15D' : '#1658F4'} />
              </View>
            </View>
            <Text style={[styles.metricCardValue, { color: theme.text }]}>
              {overview.paymentsCompletedCount}
            </Text>
            <Text style={[styles.metricCardCaption, { color: theme.textMuted }]}>
              Settled payments in period
            </Text>
          </View>

          {/* Card D: Payments Remaining */}
          <View
            style={[
              styles.metricCard,
              { backgroundColor: theme.surface, borderColor: isDark ? theme.border : '#121715' },
            ]}
          >
            <View style={styles.metricCardHeader}>
              <Text style={[styles.metricCardEyebrow, { color: theme.textMuted }]}>
                REMAINING
              </Text>
              <View style={[styles.metricIconWrap, { backgroundColor: 'rgba(233, 97, 64, 0.15)' }]}>
                <Ionicons name="hourglass-outline" size={16} color="#E96140" />
              </View>
            </View>
            <Text style={[styles.metricCardValue, { color: theme.text }]}>
              {overview.paymentsRemainingCount}
            </Text>
            <Text style={[styles.metricCardCaption, { color: theme.textMuted }]}>
              Scheduled unpaid in period
            </Text>
          </View>
        </View>

        {/* ========================================================
            SECTION 2 — SPENDING BREAKDOWN (Grouped by Currency)
        ======================================================== */}
        <View style={styles.sectionHeaderWrap}>
          <Text style={[styles.sectionEyebrow, { color: isDark ? '#D9F15D' : '#1658F4' }]}>
            SPENDING BREAKDOWN
          </Text>
          <Text style={[styles.sectionTitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
            Where it went
          </Text>
        </View>

        {breakdownByCurrency.length === 0 ? (
          <View
            style={[
              styles.emptyStateCard,
              { backgroundColor: theme.surface, borderColor: isDark ? theme.border : '#121715' },
            ]}
          >
            <View style={[styles.emptyIconCircle, { backgroundColor: isDark ? '#263430' : '#F1F5F9' }]}>
              <Ionicons name="pie-chart-outline" size={28} color={theme.textMuted} />
            </View>
            <Text style={[styles.emptyStateTitle, { color: theme.text }]}>
              No spending recorded
            </Text>
            <Text style={[styles.emptyStateSubtitle, { color: theme.textMuted }]}>
              {periodDates.isHistorical
                ? `No settled payments found for ${periodDates.displayTitle}.`
                : 'Settled payments and marked dues will categorize automatically here.'}
            </Text>
          </View>
        ) : (
          breakdownByCurrency.map((group) => (
            <View
              key={group.currency}
              style={[
                styles.breakdownCard,
                { backgroundColor: theme.surface, borderColor: isDark ? theme.border : '#121715' },
              ]}
            >
              {/* Currency Header */}
              <View style={styles.currencyHeaderRow}>
                <Text style={[styles.currencyHeaderTitle, { color: theme.text }]}>
                  {group.currencyLabel}
                </Text>
                <View style={[styles.currencyTotalBadge, { backgroundColor: isDark ? '#2A3732' : '#F1F5F9' }]}>
                  <Text style={[styles.currencyTotalBadgeText, { color: isDark ? '#D9F15D' : '#121715' }]}>
                    {group.totalCompact || group.totalFormatted}
                  </Text>
                </View>
              </View>

              {/* Category Rows with Proportional Progress Bars */}
              <View style={styles.categoriesList}>
                {group.categories.map((row) => (
                  <View key={row.key} style={styles.categoryRowItem}>
                    {/* Top Row: Icon, Name, Amount, Percentage */}
                    <View style={styles.catTopRow}>
                      <View style={styles.catLeftCol}>
                        <View style={[styles.catIconCircle, { backgroundColor: `${row.color}20` }]}>
                          <Ionicons name={row.icon} size={15} color={row.color} />
                        </View>
                        <Text style={[styles.catName, { color: theme.text }]} numberOfLines={1}>
                          {row.label}
                        </Text>
                      </View>
                      <View style={styles.catRightCol}>
                        <Text style={[styles.catAmount, { color: theme.text }]}>
                          {row.amountCompact || row.amountFormatted}
                        </Text>
                        <View style={[styles.catPercentBadge, { backgroundColor: isDark ? '#2A3732' : '#F1F5F9' }]}>
                          <Text style={[styles.catPercentText, { color: theme.textMuted }]}>
                            {row.percent}
                          </Text>
                        </View>
                      </View>
                    </View>

                    {/* Progress Bar */}
                    <View style={[styles.progressTrack, { backgroundColor: isDark ? '#263430' : '#E2E8F0' }]}>
                      <View
                        style={[
                          styles.progressFill,
                          {
                            backgroundColor: row.color,
                            width: `${Math.min(100, Math.max(4, Math.round(row.progressRatio * 100)))}%`,
                          },
                        ]}
                      />
                    </View>
                  </View>
                ))}
              </View>
            </View>
          ))
        )}

        {/* ========================================================
            SECTION 3 — MONTHLY COMPARISON (Current vs Previous)
        ======================================================== */}
        <View style={styles.sectionHeaderWrap}>
          <Text style={[styles.sectionEyebrow, { color: isDark ? '#D9F15D' : '#1658F4' }]}>
            MONTHLY COMPARISON
          </Text>
          <Text style={[styles.sectionTitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
            Period velocity
          </Text>
        </View>

        {monthlyComparisonList.map((comp) => (
          <View
            key={comp.currency}
            style={[
              styles.comparisonCard,
              { backgroundColor: theme.surface, borderColor: isDark ? theme.border : '#121715' },
            ]}
          >
            {/* Header with Trend Badge */}
            <View style={styles.comparisonHeaderRow}>
              <View>
                <Text style={[styles.comparisonCurrencyTitle, { color: theme.text }]}>
                  {comp.currency} Comparison
                </Text>
                <Text style={[styles.comparisonSubtitle, { color: theme.textMuted }]}>
                  {comp.rangeCaption}
                </Text>
              </View>

              <View
                style={[
                  styles.trendBadge,
                  {
                    backgroundColor:
                      comp.trendDirection === 'increase'
                        ? 'rgba(245, 158, 11, 0.15)'
                        : comp.trendDirection === 'decrease'
                        ? 'rgba(16, 185, 129, 0.15)'
                        : (isDark ? '#2A3732' : '#F1F5F9'),
                  },
                ]}
              >
                <Text
                  style={[
                    styles.trendBadgeText,
                    {
                      color:
                        comp.trendDirection === 'increase'
                          ? '#F59E0B'
                          : comp.trendDirection === 'decrease'
                          ? '#10B981'
                          : theme.textMuted,
                    },
                  ]}
                >
                  {comp.trendBadgeText}
                </Text>
              </View>
            </View>

            {/* Current Month Comparison Bar */}
            <View style={styles.barBlock}>
              <View style={styles.barLabelRow}>
                <Text style={[styles.barLabelText, { color: theme.text }]}>
                  {comp.currentMonthLabel}
                </Text>
                <Text style={[styles.barAmountText, { color: theme.text }]}>
                  {comp.currentCompact || comp.currentFormatted}
                </Text>
              </View>
              <View style={[styles.barTrack, { backgroundColor: isDark ? '#263430' : '#E2E8F0' }]}>
                <View
                  style={[
                    styles.barFill,
                    {
                      backgroundColor: '#1658F4',
                      width: `${Math.round(comp.currentBarRatio * 100)}%`,
                    },
                  ]}
                />
              </View>
            </View>

            {/* Previous Month Comparison Bar */}
            <View style={styles.barBlock}>
              <View style={styles.barLabelRow}>
                <Text style={[styles.barLabelText, { color: theme.textMuted }]}>
                  {comp.prevMonthLabel}
                </Text>
                <Text style={[styles.barAmountText, { color: theme.textMuted }]}>
                  {comp.prevCompact || comp.prevFormatted}
                </Text>
              </View>
              <View style={[styles.barTrack, { backgroundColor: isDark ? '#263430' : '#E2E8F0' }]}>
                <View
                  style={[
                    styles.barFill,
                    {
                      backgroundColor: '#64748B',
                      width: `${Math.round(comp.prevBarRatio * 100)}%`,
                    },
                  ]}
                />
              </View>
            </View>

            {/* Footer Summary */}
            <View style={[styles.compFooterDivider, { backgroundColor: isDark ? theme.border : '#E2E8F0' }]} />
            <View style={styles.compFooterRow}>
              <Text style={[styles.compFooterLabel, { color: theme.textMuted }]}>
                Net Difference
              </Text>
              <Text style={[styles.compFooterValue, { color: theme.text }]}>
                {comp.diffCompact || comp.diffFormatted}
              </Text>
            </View>
          </View>
        ))}

        {/* ========================================================
            SECTION 4 — 30-DAY OUTLOOK
        ======================================================== */}
        <View style={styles.sectionHeaderWrap}>
          <Text style={[styles.sectionEyebrow, { color: isDark ? '#D9F15D' : '#1658F4' }]}>
            30-DAY OUTLOOK
          </Text>
          <Text style={[styles.sectionTitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
            Upcoming commitments
          </Text>
        </View>

        <View
          style={[
            styles.outlookCard,
            { backgroundColor: theme.surface, borderColor: isDark ? theme.border : '#121715' },
          ]}
        >
          {/* Header */}
          <View style={styles.outlookHeader}>
            <View style={{ flex: 1, marginRight: 10 }}>
              <Text style={[styles.outlookEyebrow, { color: theme.textMuted }]}>
                NEXT 30 DAYS
              </Text>
              <Text style={[styles.outlookNote, { color: theme.textMuted }]}>
                {outlook.upcomingCount > 0
                  ? `${outlook.upcomingCount} obligation${outlook.upcomingCount === 1 ? '' : 's'} scheduled (${outlook.overdueCount > 0 ? `${outlook.overdueCount} overdue` : 'all on schedule'})`
                  : 'Zero commitments due in the next 30 days.'}
              </Text>
            </View>
            <Text
              style={[styles.outlookTotal, { color: theme.text }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
            >
              {outlook.totalUpcomingCompact || outlook.totalUpcomingFormatted}
            </Text>
          </View>

          {/* Next 5 Scheduled Items */}
          {outlook.scheduledItems.length > 0 ? (
            <View style={styles.outlookItemsList}>
              <View style={[styles.outlookDivider, { backgroundColor: isDark ? theme.border : '#E2E8F0' }]} />
              {outlook.scheduledItems.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.outlookItemRow}
                  onPress={() => handleOpenDetail(item)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.catIconCircle, { backgroundColor: `${item.categoryColor}20` }]}>
                    <Ionicons name={item.iconName} size={16} color={item.categoryColor} />
                  </View>
                  <View style={styles.outlookItemCenter}>
                    <Text style={[styles.outlookItemTitle, { color: theme.text }]} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text style={[styles.outlookItemDue, { color: item.status === 'OVERDUE' ? '#E96140' : theme.textMuted }]}>
                      {item.dueText} · {item.dueDate}
                    </Text>
                  </View>
                  <View style={styles.outlookItemRight}>
                    <Text style={[styles.outlookItemAmount, { color: theme.text }]}>
                      {item.amountCompact || item.amountFormatted}
                    </Text>
                    <View
                      style={[
                        styles.statusPill,
                        {
                          backgroundColor:
                            item.status === 'OVERDUE'
                              ? 'rgba(233, 97, 64, 0.15)'
                              : item.status === 'PARTIAL'
                              ? 'rgba(245, 158, 11, 0.15)'
                              : 'rgba(22, 88, 244, 0.12)',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusPillText,
                          {
                            color:
                              item.status === 'OVERDUE'
                                ? '#E96140'
                                : item.status === 'PARTIAL'
                                ? '#F59E0B'
                                : '#1658F4',
                          },
                        ]}
                      >
                        {item.status}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <View style={styles.outlookEmptyWrap}>
              <Text style={[styles.outlookEmptyText, { color: theme.textMuted }]}>
                No upcoming obligations due in the next 30 days.
              </Text>
            </View>
          )}

          {/* Action to View Full Calendar */}
          <TouchableOpacity
            style={[
              styles.viewCalendarBtn,
              { backgroundColor: isDark ? '#263430' : '#F1F5F9', borderColor: isDark ? theme.border : '#E2E8F0' },
            ]}
            onPress={() => go && go('calendar')}
            activeOpacity={0.8}
          >
            <Ionicons name="calendar-outline" size={16} color={theme.text} />
            <Text style={[styles.viewCalendarBtnText, { color: theme.text }]}>
              View Full Calendar
            </Text>
            <Ionicons name="arrow-forward" size={15} color={theme.text} />
          </TouchableOpacity>
        </View>

        {/* ========================================================
            SECTION 5 — RECENT TRANSACTIONS (Financial Ledger)
        ======================================================== */}
        <View style={styles.sectionHeaderWrap}>
          <Text style={[styles.sectionEyebrow, { color: isDark ? '#D9F15D' : '#1658F4' }]}>
            RECENT ACTIVITY
          </Text>
          <Text style={[styles.sectionTitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
            Ledger transactions
          </Text>
        </View>

        {recentTransactions.length === 0 ? (
          <View
            style={[
              styles.emptyStateCard,
              { backgroundColor: theme.surface, borderColor: isDark ? theme.border : '#121715' },
            ]}
          >
            <View style={[styles.emptyIconCircle, { backgroundColor: isDark ? '#263430' : '#F1F5F9' }]}>
              <Ionicons name="receipt-outline" size={28} color={theme.textMuted} />
            </View>
            <Text style={[styles.emptyStateTitle, { color: theme.text }]}>
              No payment transactions yet
            </Text>
            <Text style={[styles.emptyStateSubtitle, { color: theme.textMuted }]}>
              When you mark scheduled items as paid, your ledger entries will appear here.
            </Text>
          </View>
        ) : (
          <View
            style={[
              styles.transactionsCard,
              { backgroundColor: theme.surface, borderColor: isDark ? theme.border : '#121715' },
            ]}
          >
            {recentTransactions.map((tx, idx) => (
              <React.Fragment key={tx.id}>
                {idx > 0 && (
                  <View style={[styles.txDivider, { backgroundColor: isDark ? theme.border : '#E2E8F0' }]} />
                )}
                <TouchableOpacity
                  style={styles.txRow}
                  onPress={() => handleOpenDetail(tx)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.catIconCircle, { backgroundColor: `${tx.color}20` }]}>
                    <Ionicons name={tx.iconName} size={16} color={tx.color} />
                  </View>
                  <View style={styles.txCenterCol}>
                    <Text style={[styles.txTitle, { color: theme.text }]} numberOfLines={1}>
                      {tx.title}
                    </Text>
                    <Text style={[styles.txSubtitle, { color: theme.textMuted }]}>
                      {tx.categoryLabel} · {tx.dateFormatted}
                    </Text>
                  </View>
                  <View style={styles.txRightCol}>
                    <Text
                      style={[
                        styles.txAmount,
                        { color: tx.transactionType === 'refund' ? '#10B981' : theme.text },
                      ]}
                    >
                      {tx.amountCompact || tx.amountFormatted}
                    </Text>
                    <View
                      style={[
                        styles.txStatusPill,
                        {
                          backgroundColor:
                            tx.status === 'succeeded'
                              ? 'rgba(16, 185, 129, 0.15)'
                              : 'rgba(245, 158, 11, 0.15)',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.txStatusPillText,
                          { color: tx.status === 'succeeded' ? '#10B981' : '#F59E0B' },
                        ]}
                      >
                        {tx.transactionType === 'refund' ? 'REFUND' : 'PAID'}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              </React.Fragment>
            ))}
          </View>
        )}

        <View style={{ height: 110 }} />
      </ScrollView>

      {/* ========================================================
          INTERACTIVE PERIOD SELECTION BOTTOM SHEET MODAL
      ======================================================== */}
      <Modal
        visible={periodModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setPeriodModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setPeriodModalVisible(false)} />
          <View style={[styles.modalContent, { backgroundColor: isDark ? '#1C2421' : '#FFFFFF' }]}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={[styles.modalTitle, { color: isDark ? '#FFFFFF' : '#0F172A' }]}>
                  Select Analytics Period
                </Text>
                <Text style={[styles.modalSubtitle, { color: isDark ? '#A1B0AC' : '#64748B' }]}>
                  Filter historical burn & spending breakdown
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.modalCloseBtn, { backgroundColor: isDark ? '#2A3732' : '#F1F5F9' }]}
                onPress={() => setPeriodModalVisible(false)}
              >
                <Ionicons name="close" size={20} color={isDark ? '#FFFFFF' : '#0F172A'} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.modalScroll}
              contentContainerStyle={styles.periodOptionsList}
              showsVerticalScrollIndicator={false}
            >
              {/* Standard Options Section */}
              <Text style={[styles.modalSectionLabel, { color: isDark ? '#D9F15D' : '#1658F4' }]}>
                STANDARD PERIODS
              </Text>
              {STANDARD_PERIOD_OPTIONS.map((opt) => {
                const isSelected = selectedPeriod === opt.id;
                return (
                  <TouchableOpacity
                    key={opt.id}
                    style={[
                      styles.periodOptionRow,
                      isSelected && {
                        backgroundColor: isDark ? 'rgba(217, 241, 93, 0.12)' : 'rgba(22, 88, 244, 0.08)',
                        borderColor: isDark ? '#D9F15D' : '#1658F4',
                      },
                    ]}
                    onPress={() => {
                      setSelectedPeriod(opt.id);
                      setPeriodModalVisible(false);
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={styles.periodOptionLeft}>
                      <View
                        style={[
                          styles.radioCircle,
                          isSelected && { borderColor: isDark ? '#D9F15D' : '#1658F4' },
                        ]}
                      >
                        {isSelected && (
                          <View
                            style={[
                              styles.radioDot,
                              { backgroundColor: isDark ? '#D9F15D' : '#1658F4' },
                            ]}
                          />
                        )}
                      </View>
                      <Text
                        style={[
                          styles.periodOptionText,
                          { color: isDark ? '#FFFFFF' : '#0F172A' },
                          isSelected && { fontWeight: '700' },
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </View>
                    {isSelected && (
                      <Ionicons
                        name="checkmark-circle"
                        size={18}
                        color={isDark ? '#D9F15D' : '#1658F4'}
                      />
                    )}
                  </TouchableOpacity>
                );
              })}

              {/* Individual Months Section */}
              <Text
                style={[
                  styles.modalSectionLabel,
                  { color: isDark ? '#D9F15D' : '#1658F4', marginTop: 16 },
                ]}
              >
                INDIVIDUAL MONTHS
              </Text>
              {dynamicMonthOptions.map((opt) => {
                const isSelected = selectedPeriod === opt.id;
                return (
                  <TouchableOpacity
                    key={opt.id}
                    style={[
                      styles.periodOptionRow,
                      isSelected && {
                        backgroundColor: isDark ? 'rgba(217, 241, 93, 0.12)' : 'rgba(22, 88, 244, 0.08)',
                        borderColor: isDark ? '#D9F15D' : '#1658F4',
                      },
                    ]}
                    onPress={() => {
                      setSelectedPeriod(opt.id);
                      setPeriodModalVisible(false);
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={styles.periodOptionLeft}>
                      <View
                        style={[
                          styles.radioCircle,
                          isSelected && { borderColor: isDark ? '#D9F15D' : '#1658F4' },
                        ]}
                      >
                        {isSelected && (
                          <View
                            style={[
                              styles.radioDot,
                              { backgroundColor: isDark ? '#D9F15D' : '#1658F4' },
                            ]}
                          />
                        )}
                      </View>
                      <Text
                        style={[
                          styles.periodOptionText,
                          { color: isDark ? '#FFFFFF' : '#0F172A' },
                          isSelected && { fontWeight: '700' },
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </View>
                    {isSelected && (
                      <Ionicons
                        name="checkmark-circle"
                        size={18}
                        color={isDark ? '#D9F15D' : '#1658F4'}
                      />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Item Detail Modal */}
      <ItemDetailModal
        visible={detailVisible}
        item={selectedItem}
        onClose={() => setDetailVisible(false)}
        onMarkPaid={async () => {
          if (refreshItems) await refreshItems();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 12 : 16,
    paddingBottom: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: -0.8,
  },
  titleBadge: {
    borderWidth: 1.5,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  titleBadgeText: {
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 1,
  },
  headerSubtitle: {
    fontSize: 13,
    marginTop: 3,
    fontWeight: '500',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 30,
  },

  /* Period Selector */
  periodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
    gap: 12,
  },
  periodButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    gap: 8,
    flex: 1,
  },
  periodText: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.5,
    flex: 1,
  },
  liveTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    gap: 6,
  },
  greenPulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  updatedText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },

  /* Section Headers */
  sectionHeaderWrap: {
    marginTop: 8,
    marginBottom: 12,
  },
  sectionEyebrow: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.2,
    marginBottom: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.4,
  },

  /* Section 1: Financial Overview Grid */
  overviewGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  metricCard: {
    width: (width - 52) / 2,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1.5,
    justifyContent: 'space-between',
  },
  metricCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  metricCardEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  metricIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricCardValue: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  metricCardCaption: {
    fontSize: 11,
    fontWeight: '500',
  },

  /* Section 2: Spending Breakdown */
  breakdownCard: {
    padding: 18,
    borderRadius: 18,
    borderWidth: 1.5,
    marginBottom: 16,
  },
  currencyHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(150, 150, 150, 0.15)',
  },
  currencyHeaderTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  currencyTotalBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  currencyTotalBadgeText: {
    fontSize: 13,
    fontWeight: '900',
  },
  categoriesList: {
    gap: 14,
  },
  categoryRowItem: {
    gap: 6,
  },
  catTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  catLeftCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    marginRight: 10,
  },
  catIconCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catName: {
    fontSize: 13,
    fontWeight: '700',
  },
  catRightCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  catAmount: {
    fontSize: 13,
    fontWeight: '800',
  },
  catPercentBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  catPercentText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },

  /* Section 3: Monthly Comparison */
  comparisonCard: {
    padding: 18,
    borderRadius: 18,
    borderWidth: 1.5,
    marginBottom: 16,
    gap: 14,
  },
  comparisonHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  comparisonCurrencyTitle: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  comparisonSubtitle: {
    fontSize: 11.5,
    marginTop: 2,
    fontWeight: '500',
  },
  trendBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  trendBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  barBlock: {
    gap: 6,
  },
  barLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  barLabelText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  barAmountText: {
    fontSize: 13,
    fontWeight: '800',
  },
  barTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
  compFooterDivider: {
    height: 1,
    marginTop: 4,
  },
  compFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  compFooterLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  compFooterValue: {
    fontSize: 13,
    fontWeight: '800',
  },

  /* Section 4: 30-Day Outlook */
  outlookCard: {
    padding: 18,
    borderRadius: 18,
    borderWidth: 1.5,
    marginBottom: 16,
  },
  outlookHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  outlookEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  outlookNote: {
    fontSize: 12,
    fontWeight: '500',
  },
  outlookTotal: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  outlookDivider: {
    height: 1,
    marginBottom: 10,
  },
  outlookItemsList: {
    gap: 10,
    marginBottom: 14,
  },
  outlookItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  outlookItemCenter: {
    flex: 1,
    marginLeft: 10,
    marginRight: 10,
  },
  outlookItemTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  outlookItemDue: {
    fontSize: 11,
    marginTop: 2,
    fontWeight: '500',
  },
  outlookItemRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  outlookItemAmount: {
    fontSize: 13,
    fontWeight: '800',
  },
  statusPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  statusPillText: {
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  outlookEmptyWrap: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  outlookEmptyText: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  viewCalendarBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  viewCalendarBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
  },

  /* Section 5: Recent Transactions */
  transactionsCard: {
    padding: 16,
    borderRadius: 18,
    borderWidth: 1.5,
    marginBottom: 16,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  txCenterCol: {
    flex: 1,
    marginLeft: 10,
    marginRight: 10,
  },
  txTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  txSubtitle: {
    fontSize: 11,
    marginTop: 2,
    fontWeight: '500',
  },
  txRightCol: {
    alignItems: 'flex-end',
    gap: 4,
  },
  txAmount: {
    fontSize: 13,
    fontWeight: '800',
  },
  txStatusPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  txStatusPillText: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  txDivider: {
    height: 1,
    marginVertical: 6,
  },

  /* Empty States */
  emptyStateCard: {
    padding: 24,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emptyStateTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    marginBottom: 4,
  },
  emptyStateSubtitle: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 17,
    paddingHorizontal: 16,
  },

  /* Period Modal */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  modalSubtitle: {
    fontSize: 12.5,
    marginTop: 2,
    fontWeight: '500',
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalScroll: {
    maxHeight: 400,
  },
  periodOptionsList: {
    paddingBottom: 20,
  },
  modalSectionLabel: {
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  periodOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: 'transparent',
    marginBottom: 6,
  },
  periodOptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  radioCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: '#94A3B8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  periodOptionText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
});
