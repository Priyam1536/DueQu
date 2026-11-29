import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Pressable,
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
  MONTH_NAMES,
  resolveCategoryKey,
} from '../services/insightsService';
import { todayCivil, parseCivilDate } from '../utils/scheduleCalculator';
import { formatCompactMinorCurrency } from '../utils/currencyRegistry';
import ItemAvatar from '../components/ItemAvatar';
import ItemDetailModal from './ItemDetailModal';

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const CATEGORY_COLORS = {
  bills: '#4ADE80',
  subscriptions: '#FF6B2C',
  insurance: '#8474F6',
  emi: '#F59E0B',
  warranties: '#E96140',
  other: '#94A3B8',
};

const CATEGORY_LABELS = {
  bills: 'Bills & utilities',
  subscriptions: 'Subscriptions',
  insurance: 'Insurance',
  emi: 'Loans & EMI',
  warranties: 'Warranties',
  other: 'Other',
};

export default function InsightsScreen({ go }) {
  const { theme, isDark } = useTheme();
  const {
    items = [],
    occurrences = [],
    payments = [],
    primaryCurrency = 'INR',
    accountRegion = 'IN',
    markPaid,
  } = useItems();

  const [selectedPeriod, setSelectedPeriod] = useState('this_month');
  const [periodModalVisible, setPeriodModalVisible] = useState(false);
  const [ledgerTab, setLedgerTab] = useState('All'); // 'All' | 'Paid' | 'Due'
  const [selectedItem, setSelectedItem] = useState(null);
  const [detailVisible, setDetailVisible] = useState(false);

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
      options.push({
        id: `month_${y}_${String(m).padStart(2, '0')}`,
        label: `${MONTH_NAMES[m - 1]} ${y}`,
      });
    }
    return options;
  }, []);

  const periodDates = useMemo(
    () => getPeriodDateRange(selectedPeriod, accountRegion, todayCivil()),
    [selectedPeriod, accountRegion]
  );

  const overview = useMemo(
    () =>
      calculateFinancialOverview({
        payments,
        occurrences,
        periodDates,
        primaryCurrency,
        today: todayCivil(),
      }),
    [payments, occurrences, periodDates, primaryCurrency]
  );

  const breakdownByCurrency = useMemo(
    () =>
      calculateSpendingBreakdown({
        payments,
        occurrences,
        items,
        periodDates,
        primaryCurrency,
      }),
    [payments, occurrences, items, periodDates, primaryCurrency]
  );

  const monthlyComparisonList = useMemo(
    () =>
      calculateMonthlyComparison({
        payments,
        occurrences,
        targetYear: periodDates.targetYear,
        targetMonth: periodDates.targetMonth,
        primaryCurrency,
        today: todayCivil(),
      }),
    [payments, occurrences, periodDates.targetYear, periodDates.targetMonth, primaryCurrency]
  );

  const outlook = useMemo(
    () =>
      calculate30DayOutlook({
        occurrences,
        items,
        primaryCurrency,
        today: todayCivil(),
        limit: 20,
      }),
    [occurrences, items, primaryCurrency]
  );

  // Primary breakdown group (matching primaryCurrency or first available)
  const primaryBreakdown = useMemo(() => {
    if (!breakdownByCurrency || breakdownByCurrency.length === 0) return null;
    return (
      breakdownByCurrency.find((b) => b.currency === primaryCurrency) ||
      breakdownByCurrency[0]
    );
  }, [breakdownByCurrency, primaryCurrency]);

  const secondarySpendList = useMemo(() => {
    if (!breakdownByCurrency || breakdownByCurrency.length <= 1) return [];
    const primaryCode = primaryBreakdown?.currency || primaryCurrency;
    return breakdownByCurrency.filter((b) => b.currency !== primaryCode && b.totalMinor > 0);
  }, [breakdownByCurrency, primaryBreakdown, primaryCurrency]);

  const primaryComparison = useMemo(() => {
    if (!monthlyComparisonList || monthlyComparisonList.length === 0) return null;
    return (
      monthlyComparisonList.find((m) => m.currency === primaryCurrency) ||
      monthlyComparisonList[0]
    );
  }, [monthlyComparisonList, primaryCurrency]);

  // Build Ledger entries (Paid from payments + Due from open occurrences) grouped by date
  const ledgerGroups = useMemo(() => {
    const entries = [];

    if (ledgerTab === 'All' || ledgerTab === 'Paid') {
      for (const p of payments) {
        if (p.is_deleted || p.payment_status === 'failed') continue;
        const dateStr = (p.paid_at || p.created_at || todayCivil()).slice(0, 10);
        const parentItem = items.find((it) => it.id === p.item_id);
        const catKey = resolveCategoryKey(
          parentItem?.type || p.item_type,
          parentItem?.category,
          parentItem?.details?.bill_type
        );
        const curr = (p.currency || parentItem?.currency || primaryCurrency || 'INR').toUpperCase();
        const minor = p.amount_minor || 0;
        entries.push({
          id: `pay-${p.id}`,
          dateStr,
          title: parentItem?.title || p.item_title || 'Payment',
          type: parentItem?.type || p.item_type || 'bill',
          categoryLabel: CATEGORY_LABELS[catKey] || 'Other',
          amountText: `-${formatCompactMinorCurrency(minor, curr)}`,
          status: 'Paid',
          item: parentItem,
          occurrenceId: p.occurrence_id,
        });
      }
    }

    if (ledgerTab === 'All' || ledgerTab === 'Due') {
      const dueList = outlook?.items || [];
      for (const d of dueList) {
        entries.push({
          id: `due-${d.occurrenceId || d.id}`,
          dateStr: d.dueDate || todayCivil(),
          title: d.title,
          type: d.item?.type || 'bill',
          categoryLabel: d.categoryLabel || 'Upcoming',
          amountText: d.amountCompact || d.amountFormatted || '—',
          status: 'Due',
          item: d.item,
          occurrenceId: d.occurrenceId,
        });
      }
    }

    entries.sort((a, b) => b.dateStr.localeCompare(a.dateStr));

    const groupsMap = {};
    for (const e of entries) {
      if (!groupsMap[e.dateStr]) groupsMap[e.dateStr] = [];
      groupsMap[e.dateStr].push(e);
    }

    return Object.entries(groupsMap).map(([dateStr, list]) => {
      let dateHeader = dateStr;
      try {
        const p = parseCivilDate(dateStr);
        dateHeader = `${p.day} ${SHORT_MONTHS[p.month - 1]}`;
      } catch {
        // keep dateStr
      }
      return {
        dateStr,
        dateHeader,
        items: list,
      };
    });
  }, [payments, outlook, items, primaryCurrency, ledgerTab]);

  const handleOpenDetail = (entry) => {
    if (!entry) return;
    const resolved = entry.item
      ? {
          ...entry.item,
          occurrenceId: entry.occurrenceId || entry.item.occurrenceId,
          amountFormatted: entry.amountText.replace(/^-/, ''),
          dueText: entry.status,
        }
      : {
          title: entry.title,
          type: entry.type,
          amountFormatted: entry.amountText.replace(/^-/, ''),
          occurrenceId: entry.occurrenceId,
          dueText: entry.status,
        };
    setSelectedItem(resolved);
    setDetailVisible(true);
  };

  const prevMonthShort = primaryComparison?.prevMonthLabel
    ? primaryComparison.prevMonthLabel.split(' ')[0]
    : 'Previous';
  const currMonthShort = primaryComparison?.currentMonthLabel
    ? primaryComparison.currentMonthLabel.split(' ')[0]
    : 'Current';

  const deltaLabel = useMemo(() => {
    if (!primaryComparison) return '0%';
    if (primaryComparison.trendDirection === 'increase') {
      return `+${primaryComparison.percentChange}%`;
    }
    if (primaryComparison.trendDirection === 'decrease') {
      return `${primaryComparison.percentChange}%`;
    }
    return '0%';
  }, [primaryComparison]);

  const secondaryMetric = secondarySpendList[0];

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header with Circular Back Button */}
        <View style={styles.headerRow}>
          <TouchableOpacity
            style={[styles.backBtn, { backgroundColor: isDark ? '#222429' : '#ECEEF2' }]}
            onPress={() => go && go('home')}
            activeOpacity={0.75}
            accessibilityLabel="Back to Home"
          >
            <Ionicons name="chevron-back" size={20} color={theme.text} />
          </TouchableOpacity>
          <View>
            <Text style={[styles.headerTitle, { color: theme.text }]}>Insights</Text>
            <Text style={[styles.headerSubtitle, { color: theme.textMuted }]}>
              Spending & payment ledger
            </Text>
          </View>
        </View>

        {/* Period Dropdown Selector */}
        <TouchableOpacity
          style={styles.periodSelector}
          onPress={() => setPeriodModalVisible(true)}
          activeOpacity={0.75}
        >
          <Text style={[styles.periodText, { color: theme.text }]}>
            {periodDates.displayTitle}
          </Text>
          <Ionicons name="chevron-down" size={16} color={theme.textMuted} />
        </TouchableOpacity>

        {/* Card 1: Total spent & Category Breakdown */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.cardEyebrow, { color: theme.textMuted }]}>Total spent</Text>
          <View style={styles.totalRow}>
            <Text style={[styles.totalValue, { color: theme.text }]}>
              {primaryBreakdown?.totalCompact || overview.totalSpentCompact || '₹0'}
            </Text>
            {secondarySpendList.map((sec) => (
              <Text key={sec.currency} style={[styles.secondaryInline, { color: theme.textMuted }]}>
                + {sec.totalCompact}
              </Text>
            ))}
          </View>

          {/* Segmented Horizontal Progress Bar */}
          {primaryBreakdown && primaryBreakdown.categories.length > 0 ? (
            <>
              <View style={styles.segmentTrack}>
                {primaryBreakdown.categories.map((cat) => (
                  <View
                    key={cat.key}
                    style={[
                      styles.segmentBar,
                      {
                        flex: Math.max(cat.progressRatio, 0.04),
                        backgroundColor: CATEGORY_COLORS[cat.key] || cat.color || '#FF6B2C',
                      },
                    ]}
                  />
                ))}
              </View>

              <View style={styles.catList}>
                {primaryBreakdown.categories.map((cat) => (
                  <View key={cat.key} style={styles.catRow}>
                    <View style={styles.catLeft}>
                      <View
                        style={[
                          styles.catDot,
                          { backgroundColor: CATEGORY_COLORS[cat.key] || cat.color || '#FF6B2C' },
                        ]}
                      />
                      <Text style={[styles.catLabel, { color: theme.text }]}>
                        {CATEGORY_LABELS[cat.key] || cat.label}
                      </Text>
                    </View>
                    <View style={styles.catRight}>
                      <Text style={[styles.catAmount, { color: theme.text }]}>
                        {cat.amountCompact}
                      </Text>
                      <Text style={[styles.catPct, { color: theme.textMuted }]}>
                        {cat.percent}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            </>
          ) : (
            <Text style={[styles.noSpendNote, { color: theme.textMuted }]}>
              No settled spending recorded in this period.
            </Text>
          )}
        </View>

        {/* Card 2: 2x2 Metrics Grid */}
        <View style={[styles.gridCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.gridRow}>
            <View style={[styles.gridCell, { borderRightWidth: 1, borderRightColor: theme.divider }]}>
              <Text style={[styles.gridLabel, { color: theme.textMuted }]}>Upcoming dues</Text>
              <Text style={[styles.gridValue, { color: theme.text }]}>
                {overview.upcomingDuesCompact || '₹0'}
              </Text>
            </View>
            <View style={styles.gridCell}>
              <Text style={[styles.gridLabel, { color: theme.textMuted }]}>Completed</Text>
              <Text style={[styles.gridValue, { color: theme.text }]}>
                {overview.paymentsCompletedCount ?? 0}
              </Text>
            </View>
          </View>

          <View style={[styles.gridRow, { borderTopWidth: 1, borderTopColor: theme.divider }]}>
            <View style={[styles.gridCell, { borderRightWidth: 1, borderRightColor: theme.divider }]}>
              <Text style={[styles.gridLabel, { color: theme.textMuted }]}>Remaining</Text>
              <Text style={[styles.gridValue, { color: theme.text }]}>
                {overview.paymentsRemainingCount ?? 0}
              </Text>
            </View>
            <View style={styles.gridCell}>
              <Text style={[styles.gridLabel, { color: theme.textMuted }]}>
                {secondaryMetric ? `${secondaryMetric.currency} spend` : 'Active items'}
              </Text>
              <Text style={[styles.gridValue, { color: theme.text }]}>
                {secondaryMetric ? secondaryMetric.totalCompact : items.length}
              </Text>
            </View>
          </View>
        </View>

        {/* Card 3: Compared with Previous Month */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.compareHeader}>
            <Text style={[styles.compareTitle, { color: theme.text }]}>
              Compared with {prevMonthShort}
            </Text>
            <Text
              style={[
                styles.compareDelta,
                {
                  color:
                    primaryComparison?.trendDirection === 'decrease' ? '#34C77B' : '#FF6B2C',
                },
              ]}
            >
              {deltaLabel}
            </Text>
          </View>

          {/* Current Month Bar */}
          <View style={styles.compareBarBlock}>
            <View style={styles.compareLabelRow}>
              <Text style={[styles.compareMonth, { color: theme.text }]}>{currMonthShort}</Text>
              <Text style={[styles.compareAmount, { color: theme.text }]}>
                {primaryComparison?.currentCompact || '₹0'}
              </Text>
            </View>
            <View style={[styles.barTrack, { backgroundColor: isDark ? '#25262B' : '#ECEEF2' }]}>
              <View
                style={[
                  styles.barFill,
                  {
                    width: `${Math.round((primaryComparison?.currentBarRatio || 0) * 100)}%`,
                    backgroundColor: '#FF6B2C',
                  },
                ]}
              />
            </View>
          </View>

          {/* Previous Month Bar */}
          <View style={styles.compareBarBlock}>
            <View style={styles.compareLabelRow}>
              <Text style={[styles.compareMonth, { color: theme.textMuted }]}>
                {prevMonthShort}
              </Text>
              <Text style={[styles.compareAmount, { color: theme.textMuted }]}>
                {primaryComparison?.prevCompact || '₹0'}
              </Text>
            </View>
            <View style={[styles.barTrack, { backgroundColor: isDark ? '#25262B' : '#ECEEF2' }]}>
              <View
                style={[
                  styles.barFill,
                  {
                    width: `${Math.round((primaryComparison?.prevBarRatio || 0) * 100)}%`,
                    backgroundColor: isDark ? '#5A5E68' : '#94A3B8',
                  },
                ]}
              />
            </View>
          </View>
        </View>

        {/* Section 4: Ledger */}
        <View style={styles.ledgerHeader}>
          <Text style={[styles.ledgerTitle, { color: theme.text }]}>Ledger</Text>
          <Text style={[styles.ledgerCount, { color: theme.textMuted }]}>
            {overview.paymentsCompletedCount ?? 0} settled
          </Text>
        </View>

        {/* Ledger Filter Tabs */}
        <View style={styles.ledgerTabsRow}>
          {['All', 'Paid', 'Due'].map((tab) => {
            const active = ledgerTab === tab;
            return (
              <TouchableOpacity
                key={tab}
                style={styles.ledgerTabBtn}
                onPress={() => setLedgerTab(tab)}
                activeOpacity={0.75}
              >
                <Text
                  style={[
                    styles.ledgerTabText,
                    {
                      color: active ? theme.text : theme.textMuted,
                      fontWeight: active ? '600' : '500',
                    },
                  ]}
                >
                  {tab}
                </Text>
                {active && <View style={styles.tabUnderline} />}
              </TouchableOpacity>
            );
          })}
        </View>

        {ledgerGroups.length === 0 ? (
          <View style={[styles.emptyLedgerCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.noSpendNote, { color: theme.textMuted }]}>
              No ledger entries for this filter.
            </Text>
          </View>
        ) : (
          ledgerGroups.map((group) => (
            <View key={group.dateStr} style={styles.ledgerGroup}>
              <View style={styles.ledgerGroupHeader}>
                <Text style={[styles.ledgerDateText, { color: theme.textMuted }]}>
                  {group.dateHeader}
                </Text>
                <Text style={[styles.ledgerGroupCount, { color: theme.textMuted }]}>
                  {group.items.length} {group.items.length === 1 ? 'payment' : 'payments'}
                </Text>
              </View>

              <View style={[styles.groupedCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                {group.items.map((entry, idx) => (
                  <TouchableOpacity
                    key={entry.id}
                    style={[
                      styles.ledgerRow,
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
                    <View style={styles.ledgerInfo}>
                      <Text style={[styles.ledgerItemTitle, { color: theme.text }]} numberOfLines={1}>
                        {entry.title}
                      </Text>
                      <Text style={[styles.ledgerItemCat, { color: theme.textMuted }]} numberOfLines={1}>
                        {entry.categoryLabel}
                      </Text>
                    </View>
                    <View style={styles.ledgerRight}>
                      <Text style={[styles.ledgerAmount, { color: theme.text }]}>
                        {entry.amountText}
                      </Text>
                      <Text
                        style={[
                          styles.ledgerStatus,
                          { color: entry.status === 'Paid' ? '#34C77B' : '#FF6B2C' },
                        ]}
                      >
                        {entry.status}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ))
        )}

        <View style={{ height: 112 }} />
      </ScrollView>

      {/* Period Selector Modal */}
      <Modal
        visible={periodModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setPeriodModalVisible(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setPeriodModalVisible(false)}>
          <View
            style={[styles.modalSheet, { backgroundColor: theme.surface, borderColor: theme.border }]}
            onStartShouldSetResponder={() => true}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Select Period</Text>
              <TouchableOpacity onPress={() => setPeriodModalVisible(false)}>
                <Ionicons name="close" size={20} color={theme.textMuted} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
              {[...STANDARD_PERIOD_OPTIONS, ...dynamicMonthOptions].map((opt, idx) => {
                const active = selectedPeriod === opt.id;
                return (
                  <TouchableOpacity
                    key={opt.id}
                    style={[
                      styles.periodOptionRow,
                      idx > 0 && { borderTopWidth: 1, borderTopColor: theme.divider },
                    ]}
                    onPress={() => {
                      setSelectedPeriod(opt.id);
                      setPeriodModalVisible(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.periodOptionText,
                        { color: active ? '#FF6B2C' : theme.text, fontWeight: active ? '600' : '400' },
                      ]}
                    >
                      {opt.label}
                    </Text>
                    {active && <Ionicons name="checkmark" size={18} color="#FF6B2C" />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>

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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 16,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 13,
    fontWeight: '400',
  },
  periodSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  periodText: {
    fontSize: 16,
    fontWeight: '600',
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    marginBottom: 14,
  },
  cardEyebrow: {
    fontSize: 13,
    fontWeight: '400',
    marginBottom: 6,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  totalValue: {
    fontSize: 32,
    fontWeight: '700',
    letterSpacing: -0.7,
  },
  secondaryInline: {
    fontSize: 16,
    fontWeight: '500',
  },
  segmentTrack: {
    flexDirection: 'row',
    height: 8,
    borderRadius: 4,
    gap: 4,
    marginBottom: 18,
    overflow: 'hidden',
  },
  segmentBar: {
    height: 8,
    borderRadius: 4,
  },
  catList: {
    gap: 14,
  },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  catLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  catDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  catLabel: {
    fontSize: 14.5,
    fontWeight: '500',
  },
  catRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  catAmount: {
    fontSize: 14.5,
    fontWeight: '600',
  },
  catPct: {
    fontSize: 13.5,
    fontWeight: '400',
    minWidth: 34,
    textAlign: 'right',
  },
  noSpendNote: {
    fontSize: 13.5,
  },
  gridCard: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 14,
  },
  gridRow: {
    flexDirection: 'row',
  },
  gridCell: {
    flex: 1,
    padding: 18,
  },
  gridLabel: {
    fontSize: 12.5,
    fontWeight: '400',
    marginBottom: 6,
  },
  gridValue: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  compareHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  compareTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  compareDelta: {
    fontSize: 14,
    fontWeight: '600',
  },
  compareBarBlock: {
    marginBottom: 12,
  },
  compareLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  compareMonth: {
    fontSize: 13.5,
    fontWeight: '500',
  },
  compareAmount: {
    fontSize: 14,
    fontWeight: '600',
  },
  barTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  barFill: {
    height: 6,
    borderRadius: 3,
  },
  ledgerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    marginBottom: 12,
  },
  ledgerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  ledgerCount: {
    fontSize: 13,
    fontWeight: '500',
  },
  ledgerTabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
    marginBottom: 18,
  },
  ledgerTabBtn: {
    paddingBottom: 8,
    position: 'relative',
  },
  ledgerTabText: {
    fontSize: 14.5,
  },
  tabUnderline: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: '#FF6B2C',
  },
  ledgerGroup: {
    marginBottom: 18,
  },
  ledgerGroupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  ledgerDateText: {
    fontSize: 13,
    fontWeight: '600',
  },
  ledgerGroupCount: {
    fontSize: 12.5,
    fontWeight: '400',
  },
  groupedCard: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  ledgerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 12,
  },
  ledgerInfo: {
    flex: 1,
  },
  ledgerItemTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  ledgerItemCat: {
    fontSize: 12.5,
  },
  ledgerRight: {
    alignItems: 'flex-end',
  },
  ledgerAmount: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  ledgerStatus: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyLedgerCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 22,
    alignItems: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    padding: 20,
    paddingBottom: 34,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  periodOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  periodOptionText: {
    fontSize: 15,
  },
});
