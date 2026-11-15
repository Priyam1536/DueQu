import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Modal,
  FlatList,
  TextInput,
  Pressable,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useItems } from '../context/ItemContext';
import ProgressRing from '../components/ProgressRing';
import { COUNTRIES, searchCountries, getCountryByCode } from '../utils/countryData';
import { getCurrencySymbol } from '../utils/currencyRegistry';
import { updateUserProfile } from '../services/authService';

export default function ProfileScreen({ go, onReplayOnboarding, onSignOut }) {
  const { theme, isDark, setThemeMode } = useTheme();
  const { user, userProfile, signOut } = useAuth() || {};
  const {
    items = [],
    accountCurrency = 'INR',
    accountRegion = 'IN',
    setAccountRegion,
    setAccountCurrency,
    clearUserData,
  } = useItems() || {};

  const [countryModalVisible, setCountryModalVisible] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');

  const safeItems = Array.isArray(items) ? items : [];

  const fullName =
    userProfile?.fullName ||
    user?.user_metadata?.full_name?.trim() ||
    user?.user_metadata?.name?.trim() ||
    user?.email?.split('@')[0] ||
    'LifeOS Member';

  const userEmail = userProfile?.email || user?.email || '';

  const initials = userProfile?.initials ||
    fullName
      .split(' ')
      .filter(Boolean)
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'LO';

  const memberYear = userProfile?.memberYear ||
    (user?.created_at
      ? new Date(user.created_at).getFullYear()
      : new Date().getFullYear());

  const currentCountryObj = useMemo(() => {
    return getCountryByCode(accountRegion) || {
      name: 'India',
      code: 'IN',
      currency: 'INR',
      currencyName: 'Indian Rupee',
      symbol: '₹',
      flag: '🇮🇳',
    };
  }, [accountRegion]);

  const filteredCountries = useMemo(() => {
    return searchCountries(countrySearch);
  }, [countrySearch]);

  const handleSelectCountry = async (country) => {
    try {
      if (setAccountRegion) {
        await setAccountRegion(country.code, country.currency);
      }
      await updateUserProfile({
        country: country.name,
        country_code: country.code,
        default_currency: country.currency,
        currency: country.currency,
      });
      setCountryModalVisible(false);
      setCountrySearch('');
    } catch (e) {
      console.warn('Error updating profile country:', e);
      setCountryModalVisible(false);
    }
  };

  const handleSignOut = async () => {
    try {
      if (clearUserData) {
        clearUserData();
      }
      if (signOut) {
        await signOut();
      }
    } catch (e) {
      console.warn('Sign out error:', e);
    }
    if (onSignOut) {
      onSignOut();
    }
  };

  return (
    <View style={styles.screen}>
      {/* Header - Heavy visibility typography & identity badge */}
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={[styles.headerTitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
            My Space<Text style={{ color: '#1658F4' }}>.</Text>
          </Text>
          <View style={[styles.titleBadge, { backgroundColor: isDark ? 'rgba(217, 241, 93, 0.15)' : 'rgba(22, 88, 244, 0.12)', borderColor: isDark ? '#D9F15D' : '#1658F4' }]}>
            <Text style={[styles.titleBadgeText, { color: isDark ? '#D9F15D' : '#1658F4' }]}>IDENTITY</Text>
          </View>
        </View>
        <Text style={[styles.headerSubtitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
          Workspace security, settings & account preferences
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Space Hero Card - Brutalist Dark Gradient */}
        <LinearGradient
          colors={['#1F343B', '#131F23']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.heroCard, { borderColor: isDark ? '#2E4952' : '#121715' }]}
        >
          {/* Identity Row */}
          <View style={styles.identityRow}>
            <View style={[styles.avatarCircle, { backgroundColor: '#D9F15D', borderColor: isDark ? '#D9F15D' : '#121715' }]}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>

            <View style={styles.identityInfo}>
              <View style={styles.tierChip}>
                <Text style={styles.tierTag}>YOUR SPACE</Text>
              </View>
              <Text style={styles.userName}>{fullName}</Text>
              {userEmail ? (
                <Text style={styles.userEmail} numberOfLines={1}>{userEmail}</Text>
              ) : null}
              <Text style={styles.memberSince}>Member since {memberYear}</Text>
            </View>

            <TouchableOpacity
              style={styles.settingsButton}
              onPress={() => Alert.alert('Account Preferences', `Default currency: ${accountCurrency}\nRegion: ${currentCountryObj.name}`)}
              activeOpacity={0.7}
            >
              <Ionicons name="settings-outline" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Score Divider & Row */}
          <View style={styles.scoreRow}>
            <View style={styles.scoreNumberCol}>
              <Text style={styles.scoreBig}>
                {safeItems.length > 0 ? '100' : '0'}<Text style={styles.scoreDenominator}>/100</Text>
              </Text>
            </View>

            <View style={styles.scoreTextCol}>
              <Text style={styles.scoreHeadline}>
                {safeItems.length > 0 ? 'Life is in good order' : 'Getting started'}
              </Text>
              <Text style={styles.scoreSubtext}>
                {safeItems.length} active {safeItems.length === 1 ? 'item' : 'items'} verified and tracked
              </Text>
            </View>

            <ProgressRing
              size={48}
              strokeWidth={5}
              progress={safeItems.length > 0 ? 1.0 : 0.05}
              color="#D9F15D"
              trackColor="rgba(255, 255, 255, 0.15)"
            />
          </View>
        </LinearGradient>

        {/* Appearance Panel - Restored Brutalist Segmented Control */}
        <View style={[styles.cardBlock, { backgroundColor: theme.surface, borderColor: isDark ? theme.border : '#121715' }]}>
          <View style={styles.appearanceHead}>
            <View style={[styles.settingIconCircle, { backgroundColor: theme.surfaceSoft, borderColor: theme.borderSubtle }]}>
              <Ionicons name="moon-outline" size={18} color={isDark ? '#D9F15D' : '#121715'} />
            </View>
            <View style={styles.appearanceTextCol}>
              <Text style={[styles.appearanceTitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
                Appearance
              </Text>
              <Text style={[styles.appearanceSubtext, { color: isDark ? '#C7D6D3' : '#1E2B27' }]}>
                Choose your atmosphere
              </Text>
            </View>
          </View>

          {/* Theme Choice Segmented Control with authentic preview surfaces in both modes */}
          <View style={styles.themeToggleRow}>
            {/* Light Appearance Option: Always crisp white surface with dark readable text */}
            <TouchableOpacity
              style={[
                styles.themeOptionBtn,
                { backgroundColor: '#FFFFFF' },
                !isDark
                  ? [styles.themeActiveBtn, { borderColor: '#121715', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.15, shadowRadius: 4, elevation: 3 }]
                  : { borderColor: '#CBD5E1' },
              ]}
              onPress={() => setThemeMode('light')}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Switch to Light Theme"
            >
              <Ionicons name="sunny-sharp" size={16} color="#F59E0B" />
              <Text style={[styles.themeOptionText, { color: '#121715', fontWeight: '900' }]}>LIGHT</Text>
              {!isDark && (
                <Ionicons name="checkmark-circle" size={16} color="#121715" style={{ marginLeft: 2 }} />
              )}
            </TouchableOpacity>

            {/* Dark Appearance Option: Always deep dark surface with white readable text */}
            <TouchableOpacity
              style={[
                styles.themeOptionBtn,
                { backgroundColor: '#121715' },
                isDark
                  ? [styles.themeActiveBtn, { borderColor: '#D9F15D', shadowColor: '#D9F15D', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4, elevation: 3 }]
                  : { borderColor: '#334155' },
              ]}
              onPress={() => setThemeMode('dark')}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Switch to Dark Theme"
            >
              <Ionicons name="moon-sharp" size={15} color="#D9F15D" />
              <Text style={[styles.themeOptionText, { color: '#FFFFFF', fontWeight: '900' }]}>DARK</Text>
              {isDark && (
                <Ionicons name="checkmark-circle" size={16} color="#D9F15D" style={{ marginLeft: 2 }} />
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Settings Links */}
        <View style={styles.linksBlock}>
          {/* Dedicated Country / Region Setting Row (Styled identically to Payment methods) */}
          <TouchableOpacity
            style={[styles.linkRow, { borderBottomColor: theme.line }]}
            onPress={() => setCountryModalVisible(true)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Country and currency settings"
          >
            <Text style={styles.regionSettingFlag}>{currentCountryObj.flag}</Text>
            <View style={styles.regionSettingTextCol}>
              <Text style={[styles.linkText, { color: isDark ? '#FFFFFF' : '#121715' }]}>Country / Region</Text>
              <Text style={[styles.regionSettingSubtext, { color: isDark ? '#A1B0AC' : '#64748B' }]}>
                {currentCountryObj.name} · {accountCurrency} ({currentCountryObj.symbol || getCurrencySymbol(accountCurrency)})
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={isDark ? '#8A9994' : '#121715'} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.linkRow, { borderBottomColor: theme.line }]}
            onPress={() => Alert.alert('Payment Methods', 'Manage your payment cards and accounts.')}
            activeOpacity={0.7}
          >
            <Ionicons name="card-outline" size={18} color={isDark ? '#D9F15D' : '#121715'} style={styles.linkIcon} />
            <Text style={[styles.linkText, { color: isDark ? '#FFFFFF' : '#121715' }]}>Payment methods</Text>
            <Ionicons name="chevron-forward" size={16} color={isDark ? '#8A9994' : '#121715'} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.linkRow, { borderBottomColor: theme.line }]}
            onPress={() => Alert.alert('Vault Status', `${safeItems.length} active items organized.`)}
            activeOpacity={0.7}
          >
            <Ionicons name="pricetags-outline" size={18} color={isDark ? '#D9F15D' : '#121715'} style={styles.linkIcon} />
            <Text style={[styles.linkText, { color: isDark ? '#FFFFFF' : '#121715' }]}>Categories & Vault</Text>
            <Text style={[styles.linkBadge, { color: isDark ? '#D9F15D' : '#121715' }]}>{safeItems.length} items</Text>
            <Ionicons name="chevron-forward" size={16} color={isDark ? '#8A9994' : '#121715'} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.linkRow, { borderBottomColor: theme.line }]}
            onPress={onReplayOnboarding}
            activeOpacity={0.7}
          >
            <Ionicons name="sparkles-outline" size={18} color={isDark ? '#D9F15D' : '#121715'} style={styles.linkIcon} />
            <Text style={[styles.linkText, { color: isDark ? '#FFFFFF' : '#121715' }]}>Replay Onboarding Tour</Text>
            <Text style={[styles.linkBadge, { color: isDark ? '#D9F15D' : '#121715' }]}>4 slides</Text>
            <Ionicons name="chevron-forward" size={16} color={isDark ? '#8A9994' : '#121715'} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.linkRow, { borderBottomColor: theme.line }]}
            onPress={handleSignOut}
            activeOpacity={0.7}
          >
            <Ionicons name="log-out-outline" size={18} color="#E96140" style={styles.linkIcon} />
            <Text style={[styles.linkText, { color: '#E96140', fontWeight: '800' }]}>Sign Out</Text>
            <Ionicons name="chevron-forward" size={16} color={isDark ? '#8A9994' : '#121715'} />
          </TouchableOpacity>
        </View>

        <View style={{ height: 110 }} />
      </ScrollView>

      {/* Searchable Country / Region Selection Modal */}
      <Modal
        visible={countryModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setCountryModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setCountryModalVisible(false)} />
          <View style={[styles.modalContent, { backgroundColor: isDark ? '#1C2421' : '#FFFFFF' }]}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={[styles.modalTitle, { color: isDark ? '#FFFFFF' : '#0F172A' }]}>
                  Country / Region
                </Text>
                <Text style={[styles.modalSubtitle, { color: isDark ? '#A1B0AC' : '#64748B' }]}>
                  Sets default currency for new items
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.modalCloseBtn, { backgroundColor: isDark ? '#2A3732' : '#F1F5F9' }]}
                onPress={() => setCountryModalVisible(false)}
              >
                <Ionicons name="close" size={20} color={isDark ? '#FFFFFF' : '#0F172A'} />
              </TouchableOpacity>
            </View>

            {/* Search Input Box */}
            <View style={[styles.modalSearchBox, { backgroundColor: isDark ? '#161D1A' : '#F8FAFC', borderColor: isDark ? '#2A3732' : '#E2E8F0' }]}>
              <Ionicons name="search" size={18} color={isDark ? '#A1B0AC' : '#94A3B8'} />
              <TextInput
                style={[styles.modalSearchInput, { color: isDark ? '#FFFFFF' : '#0F172A' }]}
                placeholder="Search country, currency or code..."
                placeholderTextColor={isDark ? '#6A7874' : '#94A3B8'}
                value={countrySearch}
                onChangeText={setCountrySearch}
                autoCorrect={false}
              />
              {countrySearch.length > 0 && (
                <Pressable onPress={() => setCountrySearch('')}>
                  <Ionicons name="close-circle" size={18} color={isDark ? '#A1B0AC' : '#94A3B8'} />
                </Pressable>
              )}
            </View>

            {/* Country List */}
            <FlatList
              data={filteredCountries}
              keyExtractor={(item) => item.code}
              showsVerticalScrollIndicator={true}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingBottom: 24 }}
              renderItem={({ item }) => {
                const isSelected = accountRegion === item.code;
                return (
                  <TouchableOpacity
                    style={[
                      styles.countryRow,
                      isSelected && { backgroundColor: isDark ? 'rgba(217, 241, 93, 0.15)' : 'rgba(22, 88, 244, 0.08)' },
                    ]}
                    onPress={() => handleSelectCountry(item)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.countryRowFlag}>{item.flag}</Text>
                    <View style={styles.countryRowTextCol}>
                      <Text style={[styles.countryRowName, { color: isDark ? '#FFFFFF' : '#0F172A' }, isSelected && { color: isDark ? '#D9F15D' : '#1658F4', fontWeight: '800' }]}>
                        {item.name}
                      </Text>
                      <Text style={[styles.countryRowMeta, { color: isDark ? '#A1B0AC' : '#64748B' }]}>
                        {item.currencyName} · {item.currency} · {item.symbol}
                      </Text>
                    </View>
                    {isSelected && (
                      <Ionicons name="checkmark-circle" size={20} color={isDark ? '#D9F15D' : '#1658F4'} />
                    )}
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </View>
      </Modal>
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
    fontWeight: '600',
    opacity: 0.7,
    marginTop: 4,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  heroCard: {
    borderRadius: 24,
    borderWidth: 2,
    padding: 18,
    marginBottom: 16,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '900',
    color: '#121715',
    letterSpacing: -0.5,
  },
  identityInfo: {
    flex: 1,
  },
  tierChip: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(217, 241, 93, 0.15)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
    marginBottom: 3,
  },
  tierTag: {
    fontSize: 9,
    fontWeight: '900',
    color: '#D9F15D',
    letterSpacing: 0.8,
  },
  userName: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.4,
  },
  userEmail: {
    fontSize: 12,
    fontWeight: '600',
    color: '#A1B0AC',
    marginTop: 1,
  },
  memberSince: {
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.6)',
    marginTop: 2,
  },
  settingsButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.12)',
  },
  scoreNumberCol: {
    marginRight: 14,
  },
  scoreBig: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.8,
  },
  scoreDenominator: {
    fontSize: 14,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.5)',
  },
  scoreTextCol: {
    flex: 1,
    marginRight: 10,
  },
  scoreHeadline: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  scoreSubtext: {
    fontSize: 11,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.65)',
  },
  cardBlock: {
    borderRadius: 20,
    borderWidth: 2,
    padding: 16,
    marginVertical: 10,
  },
  appearanceHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  settingIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appearanceTextCol: {
    flex: 1,
  },
  appearanceTitle: {
    fontSize: 15,
    fontWeight: '900',
  },
  appearanceSubtext: {
    fontSize: 11,
    fontWeight: '800',
    marginTop: 2,
  },
  themeToggleRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  themeOptionBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
  },
  themeActiveBtn: {
    borderWidth: 2.5,
  },
  themeDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
  },
  themeOptionText: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  linksBlock: {
    marginTop: 10,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  linkIcon: {
    marginRight: 12,
  },
  linkText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
  },
  linkBadge: {
    fontSize: 11,
    fontWeight: '900',
    marginRight: 8,
  },
  regionSettingFlag: {
    fontSize: 20,
    marginRight: 12,
  },
  regionSettingTextCol: {
    flex: 1,
  },
  regionSettingSubtext: {
    fontSize: 12,
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
    paddingTop: 16,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 34 : 24,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.15,
        shadowRadius: 16,
      },
      android: {
        elevation: 20,
      },
    }),
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  modalSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 44,
    marginBottom: 12,
  },
  modalSearchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    paddingVertical: 0,
  },
  countryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 4,
  },
  countryRowFlag: {
    fontSize: 24,
    marginRight: 12,
  },
  countryRowTextCol: {
    flex: 1,
  },
  countryRowName: {
    fontSize: 15,
    fontWeight: '600',
  },
  countryRowMeta: {
    fontSize: 12,
    marginTop: 2,
  },
});
