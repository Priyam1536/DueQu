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
import SearchBar from '../components/SearchBar';
import FilterPills from '../components/FilterPills';
import ItemCard from '../components/ItemCard';
import ItemDetailModal from './ItemDetailModal';

export default function ItemsScreen({ go }) {
  const { theme, isDark } = useTheme();
  const {
    items,
    dueSoonItems,
    everythingElseItems,
    activeItemsCount,
    monthlyCommitmentsTotal,
    markPaid,
  } = useItems();

  const [activeFilter, setActiveFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sheetVisible, setSheetVisible] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState('Active');
  const [selectedItem, setSelectedItem] = useState(null);
  const [detailVisible, setDetailVisible] = useState(false);

  // Filter items
  const allList = items.length > 0 ? items.map((it) => ({
    id: it.id,
    title: it.title,
    type: it.type,
    category: it.type,
    dueText: it.type === 'subscription' ? 'Tomorrow' : (it.type === 'insurance' ? 'Jun 28' : 'Expires Jul 03'),
    amountFormatted: it.type === 'warranty' ? '' : `$${(((it.price_minor || it.amount_minor || it.premium_minor || it.details?.price_minor || it.details?.amount_minor || 0)) / 100).toFixed(2)}`,
  })) : [...dueSoonItems, ...everythingElseItems];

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
    setSelectedItem(item);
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
          {items.length} active commitments & coverage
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
              ${monthlyCommitmentsTotal.toFixed(2)}{' '}
              <Text style={styles.summaryPerMonth}>/ mo</Text>
            </Text>
          </View>
          <View style={styles.statusBadge}>
            <Ionicons name="checkmark-sharp" size={14} color="#D9F15D" />
            <Text style={styles.statusBadgeText}>ALL IN ORDER</Text>
          </View>
        </LinearGradient>

        {/* Dynamic Items Listing */}
        {activeFilter !== 'All' || searchQuery !== '' ? (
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
            {filteredList.map((item, idx) => (
              <ItemCard
                key={item.id || idx}
                item={item}
                onPress={() => handleOpenDetail(item)}
              />
            ))}
          </View>
        ) : (
          <>
            {/* Due soon Group */}
            <View style={styles.groupSection}>
              <View style={styles.groupHeader}>
                <Text style={[styles.groupTitle, { color: isDark ? '#D9F15D' : '#121715' }]}>
                  DUE SOON
                </Text>
                <View style={[styles.countChip, { backgroundColor: theme.surfaceSoft, borderColor: theme.borderSubtle }]}>
                  <Text style={[styles.groupBadge, { color: isDark ? '#FFFFFF' : '#121715' }]}>
                    {dueSoonItems.length}
                  </Text>
                </View>
              </View>
              {dueSoonItems.map((item, idx) => (
                <ItemCard
                  key={item.id || idx}
                  item={item}
                  onPress={() => handleOpenDetail(item)}
                />
              ))}
            </View>

            {/* Everything else Group */}
            <View style={styles.groupSection}>
              <View style={styles.groupHeader}>
                <Text style={[styles.groupTitle, { color: isDark ? '#D9F15D' : '#121715' }]}>
                  EVERYTHING ELSE
                </Text>
                <View style={[styles.countChip, { backgroundColor: theme.surfaceSoft, borderColor: theme.borderSubtle }]}>
                  <Text style={[styles.groupBadge, { color: isDark ? '#FFFFFF' : '#121715' }]}>
                    {everythingElseItems.length}
                  </Text>
                </View>
              </View>
              {everythingElseItems.map((item, idx) => (
                <ItemCard
                  key={item.id || idx}
                  item={item}
                  onPress={() => handleOpenDetail(item)}
                />
              ))}
            </View>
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
                Filter Items
              </Text>
              <TouchableOpacity onPress={() => setSheetVisible(false)}>
                <Ionicons name="close" size={22} color={theme.text} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.sheetSectionLabel, { color: theme.textMuted }]}>
              STATUS
            </Text>

            {['Active', 'Due soon', 'Expired', 'Archived'].map((status) => {
              const isSelected = selectedStatus === status;
              return (
                <TouchableOpacity
                  key={status}
                  style={styles.checkRow}
                  onPress={() => setSelectedStatus(status)}
                  activeOpacity={0.7}
                >
                  <View
                    style={[
                      styles.checkbox,
                      { borderColor: isSelected ? theme.primary : theme.line },
                      isSelected ? { backgroundColor: theme.primary } : null,
                    ]}
                  >
                    {isSelected && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
                  </View>
                  <Text style={[styles.checkLabel, { color: theme.text }]}>
                    {status}
                  </Text>
                </TouchableOpacity>
              );
            })}

            <TouchableOpacity
              style={[styles.applyButton, { backgroundColor: theme.primary }]}
              onPress={() => setSheetVisible(false)}
              activeOpacity={0.8}
            >
              <Text style={styles.applyButtonText}>
                SHOW {activeItemsCount} ITEMS
              </Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Item Detail Modal */}
      <ItemDetailModal
        visible={detailVisible}
        item={selectedItem}
        onClose={() => setDetailVisible(false)}
        onMarkPaid={(id) => markPaid(id, 1799)}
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 12,
    shadowColor: '#121715',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
  summaryCount: {
    color: '#D9F15D',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 4,
  },
  summaryTotal: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: -0.6,
  },
  summaryPerMonth: {
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.7)',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(217, 241, 93, 0.15)',
    borderWidth: 1.5,
    borderColor: '#D9F15D',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  statusBadgeText: {
    color: '#D9F15D',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  groupSection: {
    marginTop: 20,
  },
  groupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  groupTitle: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  countChip: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  groupBadge: {
    fontSize: 12,
    fontWeight: '800',
  },
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  sheetContent: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 2,
    borderBottomWidth: 0,
    paddingHorizontal: 24,
    paddingBottom: 40,
    paddingTop: 12,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 18,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  sheetTitle: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  sheetSectionLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 10,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkLabel: {
    fontSize: 15,
    fontWeight: '700',
  },
  applyButton: {
    height: 50,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#121715',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
  },
  applyButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 1,
  },
});
