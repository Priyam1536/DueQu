import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Modal,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useItems } from '../context/ItemContext';
import { formatMinorCurrency } from '../utils/currencyRegistry';
import SearchBar from '../components/SearchBar';
import FilterPills from '../components/FilterPills';
import ItemCard from '../components/ItemCard';
import ItemDetailModal from './ItemDetailModal';

export default function ItemsScreen({ go, onAdd }) {
  const { theme, isDark } = useTheme();
  const {
    items = [],
    dueSoonItems = [],
    everythingElseItems = [],
    activeItemsCount = 0,
    monthlyCommitmentsFormatted = '₹0.00',
    primaryCurrency = 'INR',
    markPaid,
  } = useItems() || {};

  const [activeFilter, setActiveFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sheetVisible, setSheetVisible] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState('Active');
  const [selectedItem, setSelectedItem] = useState(null);
  const [detailVisible, setDetailVisible] = useState(false);

  const safeItems = Array.isArray(items) ? items : [];
  const safeDueSoon = Array.isArray(dueSoonItems) ? dueSoonItems : [];
  const safeEverythingElse = Array.isArray(everythingElseItems) ? everythingElseItems : [];

  // Filter items
  const allList = safeItems.length > 0
    ? safeItems.map((it) => {
        const minor = it.price_minor || it.amount_minor || it.premium_minor
          || it.details?.price_minor || it.details?.amount_minor || it.details?.premium_amount_minor || 0;
        const curr = it.currency || it.details?.currency || it.details?.premium_currency || primaryCurrency;
        return {
          id: it.id,
          title: it.title,
          type: it.type,
          category: it.category || it.type,
          dueText: it.dueText || (it.type === 'subscription' ? 'Monthly' : it.type === 'bill' ? 'Due soon' : 'Active'),
          amountFormatted: minor > 0 ? formatMinorCurrency(minor, curr) : '',
          item: it,
        };
      })
    : [...safeDueSoon, ...safeEverythingElse];

  const filteredList = allList.filter((item) => {
    const title = item.title || item.name || '';
    const cat = item.category || item.type || '';
    const matchesSearch =
      searchQuery === '' ||
      title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cat.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (activeFilter === 'Subscriptions') {
      return cat.toLowerCase().includes('subscription') || item.type === 'subscription';
    }
    if (activeFilter === 'Bills') {
      return cat.toLowerCase().includes('bill') || item.type === 'bill';
    }
    if (activeFilter === 'Warranties') {
      return cat.toLowerCase().includes('warranty') || item.type === 'warranty';
    }
    return true;
  });

  const handleOpenDetail = (item) => {
    const resolved = item.item ? item.item : item;
    setSelectedItem(resolved);
    setDetailVisible(true);
  };

  return (
    <View style={styles.screen}>
      {/* Screen Header - Heavy visibility typography & category pill */}
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={[styles.headerTitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
            Items<Text style={{ color: '#1658F4' }}>.</Text>
          </Text>
          <View style={[styles.titleBadge, { backgroundColor: isDark ? 'rgba(217, 241, 93, 0.15)' : 'rgba(22, 88, 244, 0.12)', borderColor: isDark ? '#D9F15D' : '#1658F4' }]}>
            <Text style={[styles.titleBadgeText, { color: isDark ? '#D9F15D' : '#1658F4' }]}>VAULT</Text>
          </View>
        </View>
        <Text style={[styles.headerSubtitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
          {safeItems.length} active commitments & coverage
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Search Bar */}
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search subscriptions, bills, documents…"
        />

        {/* Filter Pills */}
        <FilterPills
          activeFilter={activeFilter}
          onSelectFilter={setActiveFilter}
          onOpenFilterModal={() => setSheetVisible(true)}
        />

        {/* Items Summary Card - Brutalist Gradient */}
        <LinearGradient
          colors={['#1F343B', '#131F23']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.summaryCard, { borderColor: isDark ? '#2E4952' : '#121715' }]}
        >
          <View>
            <Text style={styles.summaryCount}>
              {activeItemsCount} ACTIVE ITEMS
            </Text>
            <Text style={styles.summaryTotal}>
              {monthlyCommitmentsFormatted}{' '}
              <Text style={styles.summaryPerMonth}>/ mo</Text>
            </Text>
          </View>
          <View style={styles.statusBadge}>
            <Ionicons name="checkmark-sharp" size={14} color="#D9F15D" />
            <Text style={styles.statusBadgeText}>ALL IN ORDER</Text>
          </View>
        </LinearGradient>

        {/* Dynamic Items Listing */}
        {safeItems.length === 0 ? (
          /* Empty State */
          <View style={[styles.emptyVaultCard, { backgroundColor: theme.surface, borderColor: isDark ? theme.border : '#121715' }]}>
            <View style={styles.emptyIconWrap}>
              <Ionicons name="folder-open-outline" size={32} color="#1658F4" />
            </View>
            <Text style={[styles.emptyVaultTitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
              Your Vault is empty
            </Text>
            <Text style={[styles.emptyVaultSubtitle, { color: theme.textMuted }]}>
              Add subscriptions, bills, insurance policies, or warranties to organize them in one place.
            </Text>
            <TouchableOpacity
              style={styles.emptyAddBtn}
              onPress={() => onAdd ? onAdd() : (go && go('home'))}
              activeOpacity={0.8}
            >
              <Ionicons name="add" size={18} color="#121715" />
              <Text style={styles.emptyAddBtnText}>Add your first item</Text>
            </TouchableOpacity>
          </View>
        ) : activeFilter !== 'All' || searchQuery !== '' ? (
          <View style={styles.groupSection}>
            <View style={styles.groupHeader}>
              <Text style={[styles.groupTitle, { color: isDark ? '#D9F15D' : '#121715' }]}>
                {activeFilter.toUpperCase()}
              </Text>
              <View style={[styles.countChip, { backgroundColor: theme.surfaceSoft, borderColor: theme.borderSubtle }]}>
                <Text style={[styles.groupBadge, { color: isDark ? '#FFFFFF' : '#121715' }]}>
                  {filteredList.length}
                </Text>
              </View>
            </View>
            {filteredList.length === 0 ? (
              <View style={[styles.emptyFilterCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.emptyFilterText, { color: theme.textMuted }]}>
                  No items match "{searchQuery || activeFilter}"
                </Text>
              </View>
            ) : (
              filteredList.map((item, idx) => (
                <ItemCard
                  key={item.id || idx}
                  item={item}
                  onPress={() => handleOpenDetail(item)}
                />
              ))
            )}
          </View>
        ) : (
          <>
            {/* Due soon Group */}
            {safeDueSoon.length > 0 && (
              <View style={styles.groupSection}>
                <View style={styles.groupHeader}>
                  <Text style={[styles.groupTitle, { color: isDark ? '#D9F15D' : '#121715' }]}>
                    DUE SOON
                  </Text>
                  <View style={[styles.countChip, { backgroundColor: theme.surfaceSoft, borderColor: theme.borderSubtle }]}>
                    <Text style={[styles.groupBadge, { color: isDark ? '#FFFFFF' : '#121715' }]}>
                      {safeDueSoon.length}
                    </Text>
                  </View>
                </View>
                {safeDueSoon.map((item, idx) => (
                  <ItemCard
                    key={item.id || idx}
                    item={item}
                    onPress={() => handleOpenDetail(item)}
                  />
                ))}
              </View>
            )}

            {/* Everything else Group */}
            {safeEverythingElse.length > 0 && (
              <View style={styles.groupSection}>
                <View style={styles.groupHeader}>
                  <Text style={[styles.groupTitle, { color: isDark ? '#D9F15D' : '#121715' }]}>
                    EVERYTHING ELSE
                  </Text>
                  <View style={[styles.countChip, { backgroundColor: theme.surfaceSoft, borderColor: theme.borderSubtle }]}>
                    <Text style={[styles.groupBadge, { color: isDark ? '#FFFFFF' : '#121715' }]}>
                      {safeEverythingElse.length}
                    </Text>
                  </View>
                </View>
                {safeEverythingElse.map((item, idx) => (
                  <ItemCard
                    key={item.id || idx}
                    item={item}
                    onPress={() => handleOpenDetail(item)}
                  />
                ))}
              </View>
            )}
          </>
        )}

        <View style={{ height: 110 }} />
      </ScrollView>

      {/* Filter Bottom Sheet */}
      <Modal
        visible={sheetVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setSheetVisible(false)}
      >
        <TouchableOpacity
          style={styles.sheetOverlay}
          activeOpacity={1}
          onPress={() => setSheetVisible(false)}
        >
          <View
            style={[styles.sheetContent, { backgroundColor: theme.surface, borderColor: isDark ? theme.border : '#121715' }]}
            onStartShouldSetResponder={() => true}
          >
            <View style={[styles.sheetHandle, { backgroundColor: theme.line }]} />

            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.text }]}>
                Filter Vault
              </Text>
              <TouchableOpacity onPress={() => setSheetVisible(false)}>
                <Ionicons name="close" size={20} color={theme.textMuted} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.sheetSectionLabel, { color: theme.textMuted }]}>
              STATUS
            </Text>
            <View style={styles.statusFilterRow}>
              {['Active', 'Paused', 'Archived'].map((status) => {
                const isSelected = selectedStatus === status;
                return (
                  <TouchableOpacity
                    key={status}
                    style={[
                      styles.statusPill,
                      isSelected && {
                        backgroundColor: '#1658F4',
                        borderColor: '#1658F4',
                      },
                      !isSelected && {
                        backgroundColor: theme.surfaceSoft,
                        borderColor: theme.border,
                      },
                    ]}
                    onPress={() => setSelectedStatus(status)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.statusPillText,
                        { color: isSelected ? '#FFFFFF' : theme.text },
                      ]}
                    >
                      {status}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={[styles.applyBtn, { backgroundColor: '#121715' }]}
              onPress={() => setSheetVisible(false)}
              activeOpacity={0.8}
            >
              <Text style={styles.applyBtnText}>Apply Filters</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Item Detail Modal */}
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
  summaryCard: {
    borderRadius: 20,
    borderWidth: 2,
    padding: 18,
    marginVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#121715',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 14,
    elevation: 5,
  },
  summaryCount: {
    color: '#D9F15D',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  summaryTotal: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  summaryPerMonth: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 14,
    fontWeight: '700',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(217, 241, 93, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  statusBadgeText: {
    color: '#D9F15D',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  groupSection: {
    marginTop: 16,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  groupTitle: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },
  countChip: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  groupBadge: {
    fontSize: 11,
    fontWeight: '900',
  },
  emptyVaultCard: {
    borderRadius: 20,
    borderWidth: 2,
    padding: 24,
    alignItems: 'center',
    marginTop: 20,
  },
  emptyIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(22, 88, 244, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyVaultTitle: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  emptyVaultSubtitle: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 18,
  },
  emptyAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#D9F15D',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#121715',
  },
  emptyAddBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#121715',
  },
  emptyFilterCard: {
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    padding: 20,
    alignItems: 'center',
  },
  emptyFilterText: {
    fontSize: 13,
    fontWeight: '700',
  },
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(18, 23, 21, 0.6)',
    justifyContent: 'flex-end',
  },
  sheetContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    padding: 20,
    paddingBottom: 36,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 16,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '900',
  },
  sheetSectionLabel: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.2,
    marginBottom: 10,
  },
  statusFilterRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  statusPill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  statusPillText: {
    fontSize: 12,
    fontWeight: '900',
  },
  applyBtn: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  applyBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
  },
});
