import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useItems } from '../context/ItemContext';
import CommitmentTrendChart from '../components/CommitmentTrendChart';
import DonutChart from '../components/DonutChart';

export default function InsightsScreen({ go }) {
  const { theme, isDark } = useTheme();
  const {
    monthlyCommitmentsTotal,
    activeItemsCount,
    categoryBreakdown,
  } = useItems();

  return (
    <View style={styles.screen}>
      {/* Header - Heavy visibility typography & analytics badge */}
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={[styles.headerTitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
            Insights<Text style={{ color: '#1658F4' }}>.</Text>
          </Text>
          <View style={[styles.titleBadge, { backgroundColor: isDark ? 'rgba(217, 241, 93, 0.15)' : 'rgba(22, 88, 244, 0.12)', borderColor: isDark ? '#D9F15D' : '#1658F4' }]}>
            <Text style={[styles.titleBadgeText, { color: isDark ? '#D9F15D' : '#1658F4' }]}>ANALYTICS</Text>
          </View>
        </View>
        <Text style={[styles.headerSubtitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
          Cash burn, breakdown & financial velocity
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Period Picker - Brutalist */}
        <View style={styles.periodRow}>
          <TouchableOpacity
            style={[styles.periodButton, { backgroundColor: theme.surface, borderColor: isDark ? theme.border : '#121715' }]}
            activeOpacity={0.7}
          >
            <Text style={[styles.periodText, { color: theme.text }]}>
              JUNE 2025
            </Text>
            <Ionicons name="chevron-down" size={14} color={theme.text} />
          </TouchableOpacity>
          <View style={[styles.liveTag, { backgroundColor: theme.surfaceSoft }]}>
            <View style={styles.greenPulseDot} />
            <Text style={[styles.updatedText, { color: theme.textMuted }]}>
              UPDATED TODAY
            </Text>
          </View>
        </View>

        {/* Spend Hero Card - Brutalist Dark Gradient */}
        <LinearGradient
          colors={['#1F343B', '#131F23']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.spendHeroCard, { borderColor: isDark ? '#2E4952' : '#121715' }]}
        >
          <View style={styles.spendHeroTop}>
            <View>
              <Text style={styles.heroEyebrow}>MONTHLY COMMITMENTS</Text>
              <Text style={styles.heroTotal}>
                ${monthlyCommitmentsTotal.toFixed(2)}
              </Text>
            </View>
            <View style={styles.comparisonBadge}>
              <Text style={styles.comparisonPercent}>-7.1%</Text>
              <Text style={styles.comparisonLabel}>LESS THAN MAY</Text>
            </View>
          </View>

          {/* SVG Spline Trend Chart */}
          <CommitmentTrendChart />
        </LinearGradient>

        {/* SAVINGS NOTICE - Brutalist & NO Star Icon */}
        <TouchableOpacity
          style={[styles.calloutCard, { backgroundColor: isDark ? '#202921' : '#F6FCE8', borderColor: isDark ? '#2E4952' : '#121715' }]}
          onPress={() => Alert.alert('Potential Savings', 'Review unused subscriptions to lower your monthly burn rate.')}
          activeOpacity={0.8}
        >
          <View style={[styles.calloutIcon, { backgroundColor: '#D9F15D' }]}>
            <Ionicons name="flash-sharp" size={18} color="#121715" />
          </View>
          <View style={styles.calloutTextCol}>
            <Text style={[styles.calloutEyebrow, { color: isDark ? '#D9F15D' : '#121715' }]}>
              SAVINGS OPPORTUNITY
            </Text>
            <Text style={[styles.calloutHeadline, { color: theme.text }]}>
              You could save $119 this year
            </Text>
            <Text style={[styles.calloutSubtext, { color: isDark ? '#C7D6D3' : '#1E2B27' }]}>
              Two subscriptions haven’t been used recently.
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={isDark ? '#D9F15D' : '#121715'} />
        </TouchableOpacity>

        {/* BREAKDOWN / Where it goes - Maximalist Ledger */}
        <View style={[styles.breakdownCard, { backgroundColor: theme.surface, borderColor: isDark ? theme.border : '#121715' }]}>
          <View style={styles.breakdownHeader}>
            <Text style={[styles.breakdownEyebrow, { color: isDark ? '#D9F15D' : '#121715' }]}>
              LEDGER BREAKDOWN
            </Text>
            <Text style={[styles.breakdownTitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
              Where it goes
            </Text>
          </View>

          <View style={styles.breakdownBody}>
            {/* Donut Chart */}
            <DonutChart totalItems={activeItemsCount} />

            {/* Slices legend */}
            <View style={styles.legendCol}>
              {categoryBreakdown.map((row) => (
                <View key={row.label} style={styles.legendRow}>
                  <View style={[styles.legendDot, { backgroundColor: row.color }]} />
                  <Text style={[styles.legendLabel, { color: theme.text }]}>
                    {row.label}
                  </Text>
                  <Text style={[styles.legendAmount, { color: theme.text }]}>
                    {row.amount}
                  </Text>
                  <View style={[styles.percentBadge, { backgroundColor: theme.surfaceSoft }]}>
                    <Text style={[styles.percentText, { color: theme.textMuted }]}>
                      {row.percent}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* NEXT 30 DAYS Forecast */}
        <View style={[styles.forecastCard, { backgroundColor: theme.surface, borderColor: isDark ? theme.border : '#121715' }]}>
          <View style={styles.forecastHeader}>
            <Text style={[styles.forecastEyebrow, { color: theme.textMuted }]}>
              30-DAY OUTLOOK
            </Text>
            <Text style={[styles.forecastTotal, { color: theme.text }]}>
              $624.80
            </Text>
          </View>
          <Text style={[styles.forecastNote, { color: theme.textMuted }]}>
            Includes scheduled annual insurance renewal and standard utilities.
          </Text>
        </View>

        <View style={{ height: 110 }} />
      </ScrollView>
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
  periodRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 10,
  },
  periodButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    gap: 6,
  },
  periodText: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  liveTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 6,
  },
  greenPulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  updatedText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  spendHeroCard: {
    borderRadius: 22,
    borderWidth: 2,
    padding: 20,
    marginVertical: 10,
    shadowColor: '#121715',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 14,
    elevation: 5,
  },
  spendHeroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  heroEyebrow: {
    color: '#D9F15D',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
    marginBottom: 4,
  },
  heroTotal: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: -1,
  },
  comparisonBadge: {
    alignItems: 'flex-end',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  comparisonPercent: {
    color: '#D9F15D',
    fontSize: 16,
    fontWeight: '900',
  },
  comparisonLabel: {
    color: 'rgba(255, 255, 255, 0.75)',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  calloutCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 2,
    marginVertical: 10,
    gap: 12,
  },
  calloutIcon: {
    width: 38,
    height: 38,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calloutTextCol: {
    flex: 1,
  },
  calloutEyebrow: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1,
    marginBottom: 2,
  },
  calloutHeadline: {
    fontSize: 15,
    fontWeight: '900',
    marginBottom: 2,
  },
  calloutSubtext: {
    fontSize: 11,
    fontWeight: '500',
  },
  breakdownCard: {
    borderRadius: 20,
    borderWidth: 2,
    padding: 18,
    marginVertical: 10,
  },
  breakdownHeader: {
    marginBottom: 14,
  },
  breakdownEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 2,
  },
  breakdownTitle: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  breakdownBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  legendCol: {
    flex: 1,
    gap: 10,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  legendLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  legendAmount: {
    fontSize: 13,
    fontWeight: '800',
    marginRight: 8,
  },
  percentBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  percentText: {
    fontSize: 10,
    fontWeight: '800',
  },
  forecastCard: {
    borderTopLeftRadius: 26,
    borderBottomRightRadius: 26,
    borderTopRightRadius: 8,
    borderBottomLeftRadius: 8,
    borderWidth: 2,
    padding: 16,
    marginVertical: 10,
  },
  forecastHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  forecastEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  forecastTotal: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  forecastNote: {
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 16,
  },
});
