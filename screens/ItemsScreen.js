import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useItems } from '../context/ItemContext';
import { formatCompactMinorCurrency } from '../utils/currencyRegistry';
import { todayCivil, parseCivilDate, daysBetween } from '../utils/scheduleCalculator';
import ItemAvatar from '../components/ItemAvatar';
import ItemDetailModal from './ItemDetailModal';

const FILTER_TABS = ['All', 'Subscriptions', 'Bills', 'Insurance', 'Warranties', 'EMI'];
const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function ItemsScreen({ go, onAdd }) {
  const { theme, isDark } = useTheme();
  const {
    items = [],
    occurrences = [],
    dueSoonItems = [],
    primaryCurrency = 'INR',
    markPaid,
  } = useItems() || {};

  const [activeFilter, setActiveFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);
  const [detailVisible, setDetailVisible] = useState(false);

  const safeItems = Array.isArray(items) ? items : [];
  const todayStr = todayCivil();

  // Map each item with its next open occurrence for accurate due text & attention status
  const enrichedItems = useMemo(() => {
    const openOccByItem = {};
    for (const occ of occurrences) {
      if (occ.settlement_status === 'paid' || occ.settlement_status === 'overpaid') continue;
      const existing = openOccByItem[occ.item_id];
      if (!existing || (occ.due_date && occ.due_date < existing.due_date)) {
        openOccByItem[occ.item_id] = occ;
      }
    }

    const dueSoonIds = new Set((dueSoonItems || []).map((d) => d.id || d.itemId));

    return safeItems.map((it) => {
      const nextOcc = openOccByItem[it.id];
      const minor =
        nextOcc?.outstanding_balance_minor ??
        nextOcc?.nominal_amount_minor ??
        it.price_minor ??
        it.amount_minor ??
        it.premium_minor ??
        it.details?.price_minor ??
        it.details?.amount_minor ??
        it.details?.premium_amount_minor ??
        0;
      const curr = (
        nextOcc?.currency ||
        it.currency ||
        it.details?.currency ||
        it.details?.premium_currency ||
        primaryCurrency
      ).toUpperCase();

      const dueDate = nextOcc?.due_date || it.details?.next_payment_date || it.details?.due_date || null;
      let dueLabel = 'Active';
      let isOverdue = false;
      let needsAttention = dueSoonIds.has(it.id);

      if (dueDate && /^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
        const diff = daysBetween(todayStr, dueDate);
        if (diff < 0) {
          const absDays = Math.abs(diff);
          dueLabel = `Overdue by ${absDays} ${absDays === 1 ? 'day' : 'days'}`;
          isOverdue = true;
          needsAttention = true;
        } else if (diff === 0) {
          dueLabel = 'Due today';
          needsAttention = true;
        } else if (diff === 1) {
          dueLabel = 'Due tomorrow';
          needsAttention = true;
        } else {
          try {
            const p = parseCivilDate(dueDate);
            dueLabel = `Due ${p.day} ${SHORT_MONTHS[p.month - 1]}`;
          } catch {
            dueLabel = `Due ${dueDate}`;
          }
        }
      }

      const rawFreq = it.details?.billing_frequency || it.frequency || '';
      const freqLabel =
        it.type === 'bill' && (!rawFreq || rawFreq === 'one_time')
          ? 'Bill'
          : rawFreq
            ? rawFreq.charAt(0).toUpperCase() + rawFreq.slice(1).replace('_', ' ')
            : it.type
              ? it.type.charAt(0).toUpperCase() + it.type.slice(1)
              : 'Active';

      return {
        id: it.id,
        occurrenceId: nextOcc?.occurrence_id || nextOcc?.id,
        title: it.title,
        type: it.type,
        category: it.category || it.type,
        dueLabel,
        isOverdue,
        needsAttention,
        freqLabel,
        amountFormatted: minor > 0 ? formatCompactMinorCurrency(minor, curr) : '—',
        dueDate: dueDate || '9999-12-31',
        item: it,
      };
    });
  }, [safeItems, occurrences, dueSoonItems, primaryCurrency, todayStr]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedItems
      .filter((entry) => {
        if (q) {
          const matchesQ =
            (entry.title || '').toLowerCase().includes(q) ||
            (entry.category || '').toLowerCase().includes(q) ||
            (entry.freqLabel || '').toLowerCase().includes(q);
          if (!matchesQ) return false;
        }
        if (activeFilter === 'All') return true;
        const t = (entry.type || '').toLowerCase();
        if (activeFilter === 'Subscriptions') return t === 'subscription';
        if (activeFilter === 'Bills') return t === 'bill';
        if (activeFilter === 'Insurance') return t === 'insurance';
        if (activeFilter === 'Warranties') return t === 'warranty';
        if (activeFilter === 'EMI') return t === 'emi';
        return true;
      })
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [enrichedItems, searchQuery, activeFilter]);

  const attentionList = useMemo(
    () => filteredItems.filter((i) => i.needsAttention),
    [filteredItems]
  );

  const upcomingList = useMemo(
    () => filteredItems.filter((i) => !i.needsAttention),
    [filteredItems]
  );

  const handleOpenDetail = (entry) => {
    const resolved = entry.item
      ? {
          ...entry.item,
          occurrenceId: entry.occurrenceId || entry.item.occurrenceId,
          amountFormatted: entry.amountFormatted,
          dueText: entry.dueLabel,
        }
      : entry;
    setSelectedItem(resolved);
    setDetailVisible(true);
  };

  const renderItemRow = (entry, idx, isAttention = false) => (
    <TouchableOpacity
      key={entry.id || idx}
      style={[
        styles.itemRow,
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
      <View style={styles.itemInfo}>
        <Text style={[styles.itemTitle, { color: theme.text }]} numberOfLines={1}>
          {entry.title}
        </Text>
        <Text
          style={[
            styles.itemSubtitle,
            { color: entry.isOverdue || isAttention ? '#FF6B2C' : theme.textMuted },
          ]}
          numberOfLines={1}
        >
          {entry.dueLabel}
        </Text>
      </View>

      <View style={styles.itemRight}>
        <Text style={[styles.itemAmount, { color: theme.text }]}>
          {entry.amountFormatted}
        </Text>
        <Text
          style={[
            styles.itemFreq,
            { color: entry.isOverdue || isAttention ? '#FF6B2C' : theme.textMuted },
          ]}
        >
          {entry.freqLabel}
        </Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Items</Text>
          <Text style={[styles.headerSubtitle, { color: theme.textMuted }]}>
            {safeItems.length} active {safeItems.length === 1 ? 'commitment' : 'commitments'}
          </Text>
        </View>

        {/* Search Input Pill */}
        <View
          style={[
            styles.searchPill,
            {
              backgroundColor: isDark ? '#1B1C20' : '#FFFFFF',
              borderColor: theme.border,
            },
          ]}
        >
          <Ionicons name="search" size={18} color={theme.textMuted} style={styles.searchIcon} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search items"
            placeholderTextColor={theme.textMuted}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={theme.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {/* Underline Filter Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsRow}
          style={styles.tabsScroll}
        >
          {FILTER_TABS.map((tab) => {
            const isActive = activeFilter === tab;
            return (
              <TouchableOpacity
                key={tab}
                style={styles.tabBtn}
                onPress={() => setActiveFilter(tab)}
                activeOpacity={0.75}
              >
                <Text
                  style={[
                    styles.tabText,
                    {
                      color: isActive ? theme.text : theme.textMuted,
                      fontWeight: isActive ? '600' : '500',
                    },
                  ]}
                >
                  {tab}
                </Text>
                {isActive && <View style={styles.tabUnderline} />}
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Empty Vault State */}
        {safeItems.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Ionicons name="layers-outline" size={32} color="#FF6B2C" />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No items yet</Text>
            <Text style={[styles.emptySubtitle, { color: theme.textMuted }]}>
              Add subscriptions, bills, insurance policies, or warranties to track them in DueQu.
            </Text>
            <TouchableOpacity
              style={styles.emptyAddBtn}
              onPress={() => (onAdd ? onAdd() : go && go('home'))}
              activeOpacity={0.85}
            >
              <Text style={styles.emptyAddBtnText}>Add first item</Text>
            </TouchableOpacity>
          </View>
        ) : filteredItems.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.emptySubtitle, { color: theme.textMuted }]}>
              No items match "{searchQuery || activeFilter}"
            </Text>
          </View>
        ) : (
          <>
            {/* Needs Attention Section */}
            {attentionList.length > 0 && (
              <View style={styles.sectionBlock}>
                <View style={styles.sectionHeader}>
                  <Text style={[styles.sectionTitle, { color: theme.text }]}>
                    Needs attention
                  </Text>
                  <Text style={[styles.sectionCount, { color: theme.textMuted }]}>
                    {attentionList.length}
                  </Text>
                </View>
                <View style={[styles.groupedCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                  {attentionList.map((entry, idx) => renderItemRow(entry, idx, true))}
                </View>
              </View>
            )}

            {/* Upcoming Section */}
            {upcomingList.length > 0 && (
              <View style={styles.sectionBlock}>
                <View style={styles.sectionHeader}>
                  <Text style={[styles.sectionTitle, { color: theme.text }]}>
                    Upcoming
                  </Text>
                  <Text style={[styles.sectionCount, { color: theme.textMuted }]}>
                    {upcomingList.length}
                  </Text>
                </View>
                <View style={[styles.groupedCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                  {upcomingList.map((entry, idx) => renderItemRow(entry, idx, false))}
                </View>
              </View>
            )}
          </>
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
  searchPill: {
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '400',
    paddingVertical: 0,
  },
  tabsScroll: {
    marginBottom: 20,
  },
  tabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
    paddingRight: 16,
  },
  tabBtn: {
    paddingBottom: 8,
    position: 'relative',
  },
  tabText: {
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
  sectionBlock: {
    marginBottom: 22,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  sectionCount: {
    fontSize: 13.5,
    fontWeight: '500',
  },
  groupedCard: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 12,
  },
  itemInfo: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  itemSubtitle: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  itemRight: {
    alignItems: 'flex-end',
  },
  itemAmount: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  itemFreq: {
    fontSize: 12,
    fontWeight: '500',
  },
  emptyCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '600',
  },
  emptySubtitle: {
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 19,
  },
  emptyAddBtn: {
    marginTop: 6,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#FF6B2C',
  },
  emptyAddBtnText: {
    color: '#121214',
    fontSize: 14,
    fontWeight: '700',
  },
});
