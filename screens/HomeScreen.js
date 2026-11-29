import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useItems } from '../context/ItemContext';
import { useAuth } from '../context/AuthContext';
import ItemAvatar from '../components/ItemAvatar';
import ItemDetailModal from './ItemDetailModal';
import { todayCivil, addDays, parseCivilDate, daysBetween } from '../utils/scheduleCalculator';
import { formatMinorCurrency, formatCompactMinorCurrency } from '../utils/currencyRegistry';

const SHORT_WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function HomeScreen({ go, onAdd }) {
  const { theme, isDark } = useTheme();
  const { user, userProfile } = useAuth() || {};
  const {
    items = [],
    occurrences = [],
    primaryCurrency = 'INR',
    refreshItems,
    upNextItem,
    monthlyCommitmentsFormatted,
    monthlyCommitmentsFormattedCompact,
    upcoming30DaysFormatted,
    upcoming30DaysFormattedCompact,
    upcoming30DaysOccurrences = [],
    thisWeekItems = [],
    markPaid,
  } = useItems();

  const [selectedItem, setSelectedItem] = useState(null);
  const [detailVisible, setDetailVisible] = useState(false);
  const [paidToast, setPaidToast] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshItems();
    } catch (e) {
      console.warn('[HomeScreen] refresh error:', e);
    } finally {
      setRefreshing(false);
    }
  };

  const firstName =
    userProfile?.firstName ||
    user?.user_metadata?.full_name?.trim()?.split(' ')[0] ||
    user?.user_metadata?.name?.trim()?.split(' ')[0] ||
    user?.email?.split('@')[0] ||
    'there';

  const greetingText = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const formattedDate = useMemo(() => {
    const now = new Date();
    const weekday = now.toLocaleDateString('en-US', { weekday: 'long' });
    const month = now.toLocaleDateString('en-US', { month: 'long' });
    return `${weekday}, ${now.getDate()} ${month}`;
  }, []);

  // Build Mon-Sun current week strip with dot indicators from real occurrences
  const weekStrip = useMemo(() => {
    const todayStr = todayCivil();
    const todayDate = new Date();
    const dayOfWeek = todayDate.getDay(); // 0=Sun..6=Sat
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const mondayStr = addDays(todayStr, mondayOffset);

    const occByDate = {};
    for (const occ of occurrences) {
      if (!occ.due_date) continue;
      if (!occByDate[occ.due_date]) occByDate[occ.due_date] = [];
      occByDate[occ.due_date].push(occ);
    }

    const days = [];
    for (let i = 0; i < 7; i++) {
      const dateStr = addDays(mondayStr, i);
      const parsed = parseCivilDate(dateStr);
      const dayOccs = occByDate[dateStr] || [];
      let dotColor = null;
      if (dayOccs.length > 0) {
        const hasUnpaid = dayOccs.some(
          (o) => o.settlement_status !== 'paid' && o.settlement_status !== 'overpaid'
        );
        dotColor = hasUnpaid ? '#FF6B2C' : '#34C77B';
      }
      days.push({
        label: SHORT_WEEKDAYS[i],
        dayNum: parsed.day,
        dateStr,
        isToday: dateStr === todayStr,
        dotColor,
      });
    }
    return days;
  }, [occurrences]);

  // Coming up list (excluding the hero upNextItem)
  const comingUpList = useMemo(() => {
    const todayStr = todayCivil();
    const source = upcoming30DaysOccurrences.length > 0 ? upcoming30DaysOccurrences : [];
    const list = [];

    for (const occ of source) {
      if (upNextItem && (occ.occurrence_id === upNextItem.occurrenceId || occ.id === upNextItem.occurrenceId)) {
        continue;
      }
      const parent = items.find((it) => it.id === occ.item_id);
      if (!parent) continue;

      const minor = occ.outstanding_balance_minor ?? occ.nominal_amount_minor ?? parent.price_minor ?? 0;
      const curr = (occ.currency || parent.currency || primaryCurrency || 'INR').toUpperCase();
      const amountFormatted = minor > 0 ? formatCompactMinorCurrency(minor, curr) : '—';

      let dateLabel = '';
      let relativeLabel = '';
      if (occ.due_date) {
        try {
          const p = parseCivilDate(occ.due_date);
          dateLabel = `${p.day} ${SHORT_MONTHS[p.month - 1]}`;
          const diff = daysBetween(todayStr, occ.due_date);
          if (diff === 0) relativeLabel = 'Today';
          else if (diff === 1) relativeLabel = 'Tomorrow';
          else if (diff > 1) relativeLabel = `in ${diff} days`;
          else relativeLabel = `${Math.abs(diff)}d overdue`;
        } catch {
          dateLabel = occ.due_date;
        }
      }

      const catLabel =
        parent.type === 'subscription'
          ? 'Subscription'
          : parent.type === 'bill'
            ? 'Bill'
            : parent.type === 'insurance'
              ? 'Insurance'
              : parent.type === 'emi'
                ? 'EMI'
                : parent.type === 'warranty'
                  ? 'Warranty'
                  : 'Item';

      list.push({
        id: occ.occurrence_id || occ.id || parent.id,
        occurrenceId: occ.occurrence_id || occ.id,
        itemId: parent.id,
        title: parent.title,
        type: parent.type,
        subtitle: dateLabel ? `${catLabel} · ${dateLabel}` : catLabel,
        amountFormatted,
        relativeLabel,
        isOverdue: occ.due_date && occ.due_date < todayStr,
        item: parent,
        dueText: relativeLabel || dateLabel,
      });

      if (list.length >= 4) break;
    }

    // Fallback to thisWeekItems if no upcoming occurrences
    if (list.length === 0 && thisWeekItems.length > 0) {
      for (const w of thisWeekItems) {
        if (upNextItem && w.itemId === upNextItem.itemId) continue;
        list.push({
          id: w.id || w.occurrenceId || w.itemId,
          occurrenceId: w.occurrenceId,
          itemId: w.itemId,
          title: w.title,
          type: w.item?.type || 'bill',
          subtitle: w.subtitle || 'Upcoming',
          amountFormatted: w.amountFormatted || '—',
          relativeLabel: w.dueText || '',
          isOverdue: false,
          item: w.item,
          dueText: w.dueText,
        });
        if (list.length >= 4) break;
      }
    }

    return list;
  }, [upcoming30DaysOccurrences, thisWeekItems, items, upNextItem, primaryCurrency]);

  const handleMarkPaid = async () => {
    try {
      if (upNextItem?.occurrenceId) {
        await markPaid(
          upNextItem.occurrenceId,
          upNextItem.nominalAmountMinor,
          upNextItem.itemId,
          upNextItem.currency
        );
        setPaidToast(true);
        setTimeout(() => setPaidToast(false), 1800);
      }
    } catch (err) {
      Alert.alert('Notice', err.message || 'Payment could not be recorded');
    }
  };

  const handleOpenDetail = (entry) => {
    if (!entry) return;
    const resolved = entry.item
      ? {
          ...entry.item,
          occurrenceId: entry.occurrenceId || entry.item.occurrenceId,
          amountFormatted: entry.amountFormatted || entry.item.amountFormatted,
          dueText: entry.dueText || entry.item.dueText,
        }
      : entry;
    setSelectedItem(resolved);
    setDetailVisible(true);
  };

  const isUpNextOverdue =
    upNextItem?.dueText && upNextItem.dueText.toLowerCase().includes('overdue');

  const cardBg = theme.surface;
  const cardBorder = theme.border;

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#FF6B2C"
            colors={['#FF6B2C']}
          />
        }
      >
        {/* 1. Top Greeting Header + 2 Circular Actions */}
        <View style={styles.headerRow}>
          <View style={styles.greetingCol}>
            <Text style={[styles.dateText, { color: theme.textMuted }]}>
              {formattedDate}
            </Text>
            <Text style={[styles.greetingHeadline, { color: theme.text }]}>
              {greetingText},{'\n'}{firstName}
            </Text>
          </View>

          <View style={styles.headerActions}>
            <TouchableOpacity
              style={[styles.circleActionBtn, { backgroundColor: isDark ? '#1E1F24' : '#FFFFFF', borderColor: cardBorder }]}
              onPress={() => go && go('insights')}
              activeOpacity={0.75}
              accessibilityLabel="Open Insights"
            >
              <Ionicons name="stats-chart" size={17} color={theme.text} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.circleActionBtn, { backgroundColor: isDark ? '#1E1F24' : '#FFFFFF', borderColor: cardBorder }]}
              onPress={() =>
                Alert.alert(
                  'DueQu Notifications',
                  upNextItem
                    ? `${upNextItem.title} (${upNextItem.dueText || 'Due soon'}) — ${upNextItem.amountFormatted}`
                    : 'All reminders and dues are up to date.'
                )
              }
              activeOpacity={0.75}
              accessibilityLabel="Notifications"
            >
              <Ionicons name="notifications-outline" size={18} color={theme.text} />
            </TouchableOpacity>
          </View>
        </View>

        {/* 2. Hero Card (Up Next) */}
        {upNextItem ? (
          <View style={[styles.heroCard, { backgroundColor: cardBg, borderColor: cardBorder }]}>
            <View style={styles.heroTopRow}>
              <ItemAvatar
                title={upNextItem.title}
                type={upNextItem.item?.type || 'subscription'}
                logoUrl={upNextItem.item?.brand_logo_url}
                domain={upNextItem.item?.brand_domain}
                size={42}
                borderRadius={11}
              />
              <View style={styles.heroTitleCol}>
                <Text style={[styles.heroItemTitle, { color: theme.text }]} numberOfLines={1}>
                  {upNextItem.title}
                </Text>
                <Text
                  style={[
                    styles.heroStatusText,
                    { color: isUpNextOverdue ? '#FF6B2C' : theme.textMuted },
                  ]}
                  numberOfLines={1}
                >
                  {upNextItem.dueText || upNextItem.subtitle || 'Due soon'}
                </Text>
              </View>
            </View>

            <Text
              style={[styles.heroAmount, { color: theme.text }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
            >
              {upNextItem.amountFormatted}
            </Text>

            <View style={styles.heroButtonsRow}>
              <TouchableOpacity
                style={[styles.detailsBtn, { backgroundColor: isDark ? '#25262B' : '#ECEEF2' }]}
                onPress={() => handleOpenDetail(upNextItem)}
                activeOpacity={0.8}
              >
                <Text style={[styles.detailsBtnText, { color: theme.text }]}>Details</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.markPaidBtn}
                onPress={handleMarkPaid}
                activeOpacity={0.85}
              >
                <Text style={styles.markPaidBtnText}>
                  {paidToast ? 'Paid ✓' : 'Mark as paid'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={[styles.emptyHeroCard, { backgroundColor: cardBg, borderColor: cardBorder }]}>
            <View style={[styles.emptyIconCircle, { backgroundColor: 'rgba(52, 199, 123, 0.14)' }]}>
              <Ionicons name="checkmark-done" size={24} color="#34C77B" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                {items.length === 0 ? 'No upcoming dues' : 'All caught up'}
              </Text>
              <Text style={[styles.emptySubtitle, { color: theme.textMuted }]}>
                {items.length === 0
                  ? 'Add subscriptions, bills, or policies to start tracking.'
                  : 'No payments due in the next 48 hours.'}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.emptyAddBtn}
              onPress={() => onAdd && onAdd()}
              activeOpacity={0.8}
            >
              <Text style={styles.emptyAddBtnText}>Add</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* 3. 7-Day Week Strip */}
        <TouchableOpacity
          style={[styles.weekCard, { backgroundColor: cardBg, borderColor: cardBorder }]}
          onPress={() => go && go('calendar')}
          activeOpacity={0.85}
        >
          {weekStrip.map((d) => (
            <View key={d.dateStr} style={styles.weekDayCol}>
              <Text style={[styles.weekDayLabel, { color: theme.textMuted }]}>{d.label}</Text>
              <View
                style={[
                  styles.weekDayCircle,
                  d.isToday && {
                    backgroundColor: isDark ? '#FFFFFF' : '#121316',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.weekDayNum,
                    {
                      color: d.isToday
                        ? isDark
                          ? '#121214'
                          : '#FFFFFF'
                        : theme.text,
                    },
                  ]}
                >
                  {d.dayNum}
                </Text>
              </View>
              <View style={styles.dotSlot}>
                {d.dotColor ? (
                  <View style={[styles.dayDot, { backgroundColor: d.dotColor }]} />
                ) : null}
              </View>
            </View>
          ))}
        </TouchableOpacity>

        {/* 4. 3-Column Summary Strip */}
        <TouchableOpacity
          style={[styles.summaryStripCard, { backgroundColor: cardBg, borderColor: cardBorder }]}
          onPress={() => go && go('insights')}
          activeOpacity={0.85}
        >
          <View style={styles.summaryCol}>
            <Text style={[styles.summaryLabel, { color: theme.textMuted }]}>This month</Text>
            <Text
              style={[styles.summaryValue, { color: theme.text }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              {monthlyCommitmentsFormattedCompact || monthlyCommitmentsFormatted || '₹0'}
            </Text>
          </View>

          <View style={[styles.summaryDivider, { backgroundColor: theme.divider }]} />

          <View style={styles.summaryCol}>
            <Text style={[styles.summaryLabel, { color: theme.textMuted }]}>Due in 30 days</Text>
            <Text
              style={[styles.summaryValue, { color: theme.text }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              {upcoming30DaysFormattedCompact || upcoming30DaysFormatted || '₹0'}
            </Text>
          </View>

          <View style={[styles.summaryDivider, { backgroundColor: theme.divider }]} />

          <View style={styles.summaryCol}>
            <Text style={[styles.summaryLabel, { color: theme.textMuted }]}>Active</Text>
            <Text style={[styles.summaryValue, { color: theme.text }]}>{items.length}</Text>
          </View>
        </TouchableOpacity>

        {/* 5. Coming up Section */}
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Coming up</Text>
          <TouchableOpacity onPress={() => go && go('items')} activeOpacity={0.7}>
            <Text style={[styles.seeAllText, { color: theme.textMuted }]}>See all</Text>
          </TouchableOpacity>
        </View>

        {comingUpList.length > 0 ? (
          <View style={[styles.groupedCard, { backgroundColor: cardBg, borderColor: cardBorder }]}>
            {comingUpList.map((entry, idx) => (
              <TouchableOpacity
                key={entry.id || idx}
                style={[
                  styles.comingRow,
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
                <View style={styles.comingInfo}>
                  <Text style={[styles.comingTitle, { color: theme.text }]} numberOfLines={1}>
                    {entry.title}
                  </Text>
                  <Text style={[styles.comingSubtitle, { color: theme.textMuted }]} numberOfLines={1}>
                    {entry.subtitle}
                  </Text>
                </View>
                <View style={styles.comingRight}>
                  <Text style={[styles.comingAmount, { color: theme.text }]}>
                    {entry.amountFormatted}
                  </Text>
                  {Boolean(entry.relativeLabel) && (
                    <Text
                      style={[
                        styles.comingRel,
                        { color: entry.isOverdue ? '#FF6B2C' : theme.textMuted },
                      ]}
                    >
                      {entry.relativeLabel}
                    </Text>
                  )}
                </View>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <View style={[styles.emptyComingCard, { backgroundColor: cardBg, borderColor: cardBorder }]}>
            <Text style={[styles.emptyComingText, { color: theme.textMuted }]}>
              No other upcoming payments scheduled.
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  greetingCol: {
    flex: 1,
    paddingRight: 12,
  },
  dateText: {
    fontSize: 13,
    fontWeight: '400',
    marginBottom: 3,
  },
  greetingHeadline: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.5,
    lineHeight: 30,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  circleActionBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 20,
    marginBottom: 14,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  heroTitleCol: {
    flex: 1,
  },
  heroItemTitle: {
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: -0.2,
    marginBottom: 2,
  },
  heroStatusText: {
    fontSize: 13,
    fontWeight: '500',
  },
  heroAmount: {
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: -0.8,
    marginTop: 18,
    marginBottom: 20,
  },
  heroButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  detailsBtn: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsBtnText: {
    fontSize: 14.5,
    fontWeight: '600',
  },
  markPaidBtn: {
    flex: 1.15,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#FF6B2C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  markPaidBtnText: {
    color: '#121214',
    fontSize: 14.5,
    fontWeight: '700',
  },
  emptyHeroCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 14,
  },
  emptyIconCircle: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  emptySubtitle: {
    fontSize: 12.5,
  },
  emptyAddBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 16,
    backgroundColor: '#FF6B2C',
  },
  emptyAddBtnText: {
    color: '#121214',
    fontSize: 13,
    fontWeight: '700',
  },
  weekCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  weekDayCol: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  weekDayLabel: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  weekDayCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekDayNum: {
    fontSize: 14.5,
    fontWeight: '600',
  },
  dotSlot: {
    height: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  summaryStripCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingVertical: 16,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22,
  },
  summaryCol: {
    flex: 1,
    paddingHorizontal: 8,
  },
  summaryDivider: {
    width: 1,
    height: 34,
  },
  summaryLabel: {
    fontSize: 11.5,
    fontWeight: '400',
    marginBottom: 5,
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  seeAllText: {
    fontSize: 13.5,
    fontWeight: '500',
  },
  groupedCard: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  comingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 12,
  },
  comingInfo: {
    flex: 1,
  },
  comingTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  comingSubtitle: {
    fontSize: 12.5,
    fontWeight: '400',
  },
  comingRight: {
    alignItems: 'flex-end',
  },
  comingAmount: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  comingRel: {
    fontSize: 12,
    fontWeight: '400',
  },
  emptyComingCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
  },
  emptyComingText: {
    fontSize: 13.5,
  },
});
