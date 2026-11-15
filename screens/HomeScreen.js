import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Image,
  Animated,
  Easing,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useItems } from '../context/ItemContext';
import { useAuth } from '../context/AuthContext';
import AppHeader from '../components/AppHeader';
import ItemDetailModal from './ItemDetailModal';

const LIFO_MASCOT = require('../assets/lifo-dashboard.png');

export default function HomeScreen({ go, onAdd }) {
  const { theme, isDark } = useTheme();
  const { user, userProfile } = useAuth() || {};
  const {
    items,
    loading,
    error,
    refreshItems,
    upNextItem,
    monthlyCommitmentsFormatted,
    monthlyCommitmentsFormattedCompact,
    upcoming30DaysFormatted,
    upcoming30DaysFormattedCompact,
    upcoming30DaysCount,
    thisWeekItems,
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

  // Dynamic This Week title
  const thisWeekTitle = useMemo(() => {
    const count = thisWeekItems?.length || 0;
    if (count === 0) return 'Nothing scheduled';
    if (count === 1) return 'One thing needs you';
    if (count === 2) return 'Two things need you';
    if (count === 3) return 'Three things need you';
    return `${count} things need you`;
  }, [thisWeekItems?.length]);

  // Gentle idle floating animation for LIFO mascot companion
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -4,
          duration: 2200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 2200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    floatLoop.start();
    return () => floatLoop.stop();
  }, [floatAnim]);

  const firstName =
    userProfile?.firstName ||
    user?.user_metadata?.full_name?.trim()?.split(' ')[0] ||
    user?.user_metadata?.name?.trim()?.split(' ')[0] ||
    user?.email?.split('@')[0] ||
    'there';

  // Dynamic time-based greeting
  const greetingText = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  // Formatted civil date (e.g. TUESDAY, JUNE 24)
  const formattedDate = useMemo(() => {
    const now = new Date();
    return now.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    }).toUpperCase();
  }, []);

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
        setTimeout(() => setPaidToast(false), 2000);
      }
    } catch (err) {
      Alert.alert('Notice', err.message || 'Payment could not be recorded');
    }
  };

  const handleOpenDetail = (item) => {
    if (!item) return;
    const resolved = item.item
      ? { ...item.item, amountFormatted: item.amountFormatted || item.item.amountFormatted, dueText: item.dueText }
      : item;
    setSelectedItem(resolved);
    setDetailVisible(true);
  };

  return (
    <View style={styles.screen}>
      {/* 1. App Header */}
      <AppHeader
        onSearch={() => go && go('items')}
        onNotification={() => Alert.alert('Notifications', 'All reminders and dues are up to date.')}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={isDark ? '#D9F15D' : '#121715'}
            colors={['#1658F4', '#D9F15D']}
          />
        }
      >
        {/* 2. Personalised Greeting with ORBIT Mascot */}
        <View style={styles.greetingRow}>
          <View style={styles.greetingTextContainer}>
            <View
              style={[
                styles.dateChip,
                {
                  backgroundColor: isDark ? '#1C2622' : '#FFFFFF',
                  borderColor: isDark ? '#2E3D36' : '#121715',
                },
              ]}
            >
              <Text style={[styles.dateKicker, { color: isDark ? '#D9F15D' : '#121715' }]}>
                {formattedDate}
              </Text>
            </View>

            {/* Heavy visibility greeting headline */}
            <Text style={styles.greetingHeadline}>
              <Text style={[styles.greetingIntro, { color: isDark ? '#FFFFFF' : '#121715' }]}>
                {greetingText},{'\n'}
              </Text>
              <Text style={styles.greetingName}>
                {firstName}.
              </Text>
            </Text>
          </View>

          {/* LIFO Mascot — Friendly Dashboard Companion (Non-interactive) */}
          <Animated.View
            style={[
              styles.lifoContainer,
              { transform: [{ translateY: floatAnim }] },
            ]}
            pointerEvents="none"
            accessibilityRole="image"
            accessibilityLabel="LIFO Mascot"
          >
            <Image
              source={LIFO_MASCOT}
              style={styles.lifoMascotImage}
              resizeMode="contain"
            />
          </Animated.View>
        </View>

        {/* 3. Up Next — Prominent Actionable Card */}
        {upNextItem ? (
          <LinearGradient
            colors={['#1F343B', '#131F23']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.upNextCard, { borderColor: isDark ? '#2E4952' : '#121715' }]}
          >
            {/* Top Tag Row */}
            <View style={styles.upNextHeader}>
              <View style={styles.upNextTag}>
                <View style={styles.yellowDot} />
                <Text style={styles.upNextTagText}>UP NEXT</Text>
              </View>
              <View style={styles.dueBadge}>
                <Text style={styles.dueText}>{upNextItem.dueText || 'Due soon'}</Text>
              </View>
            </View>

            {/* Main Item Row */}
            <View style={styles.upNextMain}>
              <View style={styles.serviceLogo}>
                <Text style={styles.serviceLogoText}>
                  {(upNextItem.title || 'U')[0].toUpperCase()}
                </Text>
              </View>
              <View style={styles.serviceInfo}>
                <Text style={styles.serviceTitle} numberOfLines={1}>
                  {upNextItem.title}
                </Text>
                <Text style={styles.serviceSubtitle} numberOfLines={1}>
                  {upNextItem.subtitle}
                </Text>
              </View>
              <Text style={styles.servicePrice} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                {upNextItem.amountFormatted}
              </Text>
            </View>

            {/* Actions Row */}
            <View style={styles.upNextActions}>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => handleOpenDetail(upNextItem)}
                activeOpacity={0.7}
              >
                <Text style={styles.actionButtonText}>View details</Text>
              </TouchableOpacity>

              <View style={styles.actionDivider} />

              <TouchableOpacity
                style={[styles.actionButton, styles.paidActionButton]}
                onPress={handleMarkPaid}
                activeOpacity={0.7}
              >
                <Ionicons name="checkmark-sharp" size={17} color="#D9F15D" />
                <Text style={styles.paidButtonText}>
                  {paidToast ? 'PAID ✓' : 'MARK PAID'}
                </Text>
              </TouchableOpacity>
            </View>
          </LinearGradient>
        ) : (
          /* Graceful Empty State */
          <View style={[styles.emptyUpNextCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="checkmark-done" size={26} color="#10B981" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                {items.length === 0 ? 'No upcoming obligations' : 'All clear right now'}
              </Text>
              <Text style={[styles.emptySubtitle, { color: theme.textMuted }]}>
                {items.length === 0
                  ? 'Add your subscriptions, bills, or renewals to track them.'
                  : 'No upcoming dues in the next 48 hours.'}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.emptyAddBtn}
              onPress={() => onAdd && onAdd()}
              activeOpacity={0.7}
            >
              <Text style={styles.emptyAddBtnText}>+ Add</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* 4. Your Overview — Compact Insights (2 Summary Cards, Not Large Charts) */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={[styles.sectionEyebrow, { color: isDark ? '#D9F15D' : '#121715' }]}>
                YOUR OVERVIEW
              </Text>
              <Text style={[styles.sectionTitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
                Compact Insights
              </Text>
            </View>
            <TouchableOpacity
              style={[
                styles.seeInsightsBtn,
                {
                  backgroundColor: isDark ? '#1C2622' : '#FFFFFF',
                  borderColor: isDark ? '#2E3D36' : '#121715',
                },
              ]}
              onPress={() => go && go('insights')}
              activeOpacity={0.7}
            >
              <Text style={[styles.seeInsightsText, { color: isDark ? '#D9F15D' : '#121715' }]}>
                See Insights →
              </Text>
            </TouchableOpacity>
          </View>

          {/* Two Compact Summary Cards in a 2-Column Row */}
          <View style={styles.compactCardsRow}>
            {/* Card 1: Monthly Commitments */}
            <TouchableOpacity
              style={[
                styles.compactCard,
                {
                  backgroundColor: theme.surface,
                  borderColor: isDark ? theme.border : '#121715',
                },
              ]}
              onPress={() => go && go('insights')}
              activeOpacity={0.8}
            >
              <View style={styles.compactCardTop}>
                <Text
                  style={[styles.compactCardLabel, { color: isDark ? '#D9F15D' : '#121715' }]}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  MONTHLY COMMITMENTS
                </Text>
                <View style={[styles.compactCardIconBox, { backgroundColor: isDark ? 'rgba(217, 241, 93, 0.15)' : 'rgba(18, 23, 21, 0.06)' }]}>
                  <Ionicons name="bar-chart-outline" size={13} color={isDark ? '#D9F15D' : '#121715'} />
                </View>
              </View>
              <Text
                style={[styles.compactCardAmount, { color: isDark ? '#FFFFFF' : '#121715' }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
              >
                {monthlyCommitmentsFormattedCompact || monthlyCommitmentsFormatted}
              </Text>
              <View style={styles.compactStatusRow}>
                <View style={[styles.statusChip, { backgroundColor: 'rgba(16, 185, 129, 0.14)' }]}>
                  <Ionicons name="checkmark-circle" size={12} color="#10B981" />
                  <Text style={styles.statusChipText}>
                    {items.length > 0 ? `${items.length} active` : 'No commitments'}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>

            {/* Card 2: Upcoming Dues & Renewals */}
            <TouchableOpacity
              style={[
                styles.compactCard,
                {
                  backgroundColor: theme.surface,
                  borderColor: isDark ? theme.border : '#121715',
                },
              ]}
              onPress={() => go && go('calendar')}
              activeOpacity={0.8}
            >
              <View style={styles.compactCardTop}>
                <Text
                  style={[styles.compactCardLabel, { color: isDark ? '#D9F15D' : '#121715' }]}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  UPCOMING DUES
                </Text>
                <View style={[styles.compactCardIconBox, { backgroundColor: isDark ? 'rgba(217, 241, 93, 0.15)' : 'rgba(18, 23, 21, 0.06)' }]}>
                  <Ionicons name="calendar-outline" size={13} color={isDark ? '#D9F15D' : '#121715'} />
                </View>
              </View>
              <Text
                style={[styles.compactCardAmount, { color: isDark ? '#FFFFFF' : '#121715' }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
              >
                {upcoming30DaysFormattedCompact || upcoming30DaysFormatted}
              </Text>
              <View style={styles.compactStatusRow}>
                <View style={[styles.statusChip, { backgroundColor: 'rgba(217, 241, 93, 0.18)' }]}>
                  <Text style={[styles.statusChipText, { color: isDark ? '#D9F15D' : '#0E5C48' }]}>
                    {upcoming30DaysCount === 0 ? 'No dues in 30d' : `${upcoming30DaysCount} due in 30 days`}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* 5. This Week — Concise List of Upcoming Responsibilities */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={[styles.sectionEyebrow, { color: isDark ? '#D9F15D' : '#121715' }]}>
                THIS WEEK
              </Text>
              <Text style={[styles.sectionTitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
                {thisWeekTitle}
              </Text>
            </View>
            <TouchableOpacity
              style={[
                styles.calendarLinkBtn,
                {
                  backgroundColor: isDark ? '#1C2622' : '#FFFFFF',
                  borderColor: isDark ? '#2E3D36' : '#121715',
                },
              ]}
              onPress={() => go && go('calendar')}
              activeOpacity={0.7}
            >
              <Text style={[styles.sectionLink, { color: isDark ? '#D9F15D' : '#121715' }]}>
                Calendar →
              </Text>
            </TouchableOpacity>
          </View>

          {thisWeekItems.length === 0 ? (
            <View style={[styles.emptyWeekCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Ionicons name="calendar-outline" size={20} color={theme.textMuted} />
              <Text style={[styles.emptyWeekText, { color: theme.textMuted }]}>
                No deadlines this week. You're all caught up!
              </Text>
            </View>
          ) : (
            <View style={styles.timelineList}>
              {thisWeekItems.map((item) => {
                const dotColor =
                  item.type === 'bill'
                    ? '#F59E0B'
                    : item.type === 'insurance'
                    ? '#10B981'
                    : item.type === 'subscription'
                    ? '#1658F4'
                    : item.type === 'warranty'
                    ? '#E96140'
                    : '#64748B';

                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[styles.timelineRow, { borderBottomColor: theme.line }]}
                    onPress={() => handleOpenDetail(item.item || item)}
                    activeOpacity={0.7}
                  >
                    <View
                      style={[
                        styles.dateBadgeBox,
                        {
                          backgroundColor: isDark ? '#1C2622' : '#FFFFFF',
                          borderColor: isDark ? '#2E3D36' : '#121715',
                        },
                      ]}
                    >
                      <Text style={[styles.timelineDate, { color: theme.text }]}>
                        {item.dayNumber}
                      </Text>
                      <Text style={[styles.timelineDay, { color: theme.textMuted }]}>
                        {item.dayOfWeek}
                      </Text>
                    </View>
                    <View style={styles.timelineInfoCol}>
                      <Text
                        style={[styles.timelineTitle, { color: isDark ? '#FFFFFF' : '#121715' }]}
                        numberOfLines={1}
                      >
                        {item.title}
                      </Text>
                      <Text style={[styles.timelineMeta, { color: theme.textMuted }]} numberOfLines={1}>
                        {item.meta}
                      </Text>
                    </View>
                    <View style={[styles.dotIndicator, { backgroundColor: dotColor }]} />
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>

        {/* Bottom padding for fixed bottom navigation */}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Item Detail Modal */}
      <ItemDetailModal
        visible={detailVisible}
        item={selectedItem}
        onClose={() => setDetailVisible(false)}
        onMarkPaid={handleMarkPaid}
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
    paddingHorizontal: 20,
    paddingTop: 4,
  },
  greetingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
  },
  greetingTextContainer: {
    flex: 1,
    marginRight: 12,
  },
  dateChip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1.5,
    marginBottom: 8,
  },
  dateKicker: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  greetingHeadline: {
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: -1,
  },
  greetingIntro: {
    fontWeight: '900',
  },
  greetingName: {
    fontWeight: '900',
    color: '#D9F15D',
  },
  lifoContainer: {
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lifoMascotImage: {
    width: '100%',
    height: '100%',
  },
  upNextCard: {
    borderRadius: 22,
    borderWidth: 2,
    padding: 18,
    marginVertical: 10,
    shadowColor: '#121715',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 14,
    elevation: 6,
  },
  emptyUpNextCard: {
    borderRadius: 22,
    borderWidth: 2,
    padding: 18,
    marginVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  emptyIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: -0.2,
  },
  emptySubtitle: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  emptyAddBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#D9F15D',
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#121715',
  },
  emptyAddBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#121715',
  },
  upNextHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  upNextTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  yellowDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#F59E0B',
  },
  upNextTagText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  dueBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  dueText: {
    color: '#D9F15D',
    fontSize: 11,
    fontWeight: '900',
  },
  upNextMain: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
  },
  serviceLogo: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  serviceLogoText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
  },
  serviceInfo: {
    flex: 1,
  },
  serviceTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.3,
    marginBottom: 2,
  },
  serviceSubtitle: {
    color: 'rgba(255, 255, 255, 0.75)',
    fontSize: 12,
    fontWeight: '700',
  },
  servicePrice: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  upNextActions: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.15)',
    paddingTop: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  paidActionButton: {
    backgroundColor: 'rgba(217, 241, 93, 0.15)',
    borderRadius: 8,
    paddingVertical: 6,
  },
  paidButtonText: {
    color: '#D9F15D',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  actionDivider: {
    width: 1,
    height: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    marginHorizontal: 4,
  },
  sectionBlock: {
    marginVertical: 14,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 12,
  },
  sectionEyebrow: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  seeInsightsBtn: {
    borderWidth: 1.5,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  seeInsightsText: {
    fontSize: 11,
    fontWeight: '900',
  },
  compactCardsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  compactCard: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 2,
    padding: 14,
    shadowColor: '#121715',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  compactCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  compactCardLabel: {
    flex: 1,
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.5,
    marginRight: 4,
  },
  compactCardIconBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  compactCardAmount: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.6,
    marginBottom: 8,
  },
  compactStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusChipText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#10B981',
  },
  calendarLinkBtn: {
    borderWidth: 1.5,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  sectionLink: {
    fontSize: 11,
    fontWeight: '900',
  },
  timelineList: {
    marginTop: 4,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 64,
    borderBottomWidth: 1,
  },
  dateBadgeBox: {
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineDate: {
    fontSize: 16,
    fontWeight: '900',
    lineHeight: 18,
  },
  timelineDay: {
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  timelineInfoCol: {
    flex: 1,
    paddingLeft: 12,
  },
  timelineTitle: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: -0.2,
    marginBottom: 2,
  },
  timelineMeta: {
    fontSize: 12,
    fontWeight: '700',
  },
  dotIndicator: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
  },
  emptyWeekCard: {
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    paddingVertical: 20,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 8,
  },
  emptyWeekText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
