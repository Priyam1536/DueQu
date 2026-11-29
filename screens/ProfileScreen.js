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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useItems } from '../context/ItemContext';
import ProgressRing from '../components/ProgressRing';
import { searchCountries, getCountryByCode } from '../utils/countryData';
import { updateUserProfile } from '../services/authService';

export default function ProfileScreen({ go, onReplayOnboarding, onSignOut }) {
  const { theme, isDark } = useTheme();
  const { user, userProfile, signOut } = useAuth() || {};
  const {
    items = [],
    accountCurrency = 'INR',
    accountRegion = 'IN',
    setAccountRegion,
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
    'DueQu Member';

  const initials =
    userProfile?.initials ||
    fullName
      .split(' ')
      .filter(Boolean)
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() ||
    'DQ';

  const memberYear =
    userProfile?.memberYear ||
    (user?.created_at
      ? new Date(user.created_at).getFullYear()
      : new Date().getFullYear());

  const currentCountryObj = useMemo(() => {
    return (
      getCountryByCode(accountRegion) || {
        name: 'India',
        code: 'IN',
        currency: 'INR',
        currencyName: 'Indian Rupee',
        symbol: '₹',
        flag: '🇮🇳',
      }
    );
  }, [accountRegion]);

  const filteredCountries = useMemo(
    () => searchCountries(countrySearch),
    [countrySearch]
  );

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
      if (clearUserData) clearUserData();
      if (signOut) await signOut();
    } catch (e) {
      console.warn('Sign out error:', e);
    }
    if (onSignOut) onSignOut();
  };

  const scoreValue = safeItems.length > 0 ? '100' : '0';

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <Text style={[styles.headerTitle, { color: theme.text }]}>My Space</Text>

        {/* User Identity Row */}
        <View style={styles.identityRow}>
          <View style={[styles.avatarCircle, { backgroundColor: isDark ? '#25262B' : '#ECEEF2' }]}>
            <Text style={[styles.avatarText, { color: theme.text }]}>{initials}</Text>
          </View>
          <View style={styles.identityInfo}>
            <Text style={[styles.userName, { color: theme.text }]}>{fullName}</Text>
            <Text style={[styles.memberSince, { color: theme.textMuted }]}>
              Member since {memberYear}
            </Text>
          </View>
        </View>

        {/* Health Score Card */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.scoreRow}>
            <ProgressRing
              size={56}
              strokeWidth={5}
              progress={safeItems.length > 0 ? 1.0 : 0.05}
              color="#34C77B"
              trackColor={isDark ? '#25262B' : '#E2E8F0'}
              label={scoreValue}
              labelStyle={styles.scoreRingLabel}
            />
            <View style={styles.scoreTextCol}>
              <Text style={[styles.scoreHeadline, { color: theme.text }]}>
                {safeItems.length > 0 ? 'Life is in good order' : 'Getting started'}
              </Text>
              <Text style={[styles.scoreSubtext, { color: theme.textMuted }]}>
                {safeItems.length} active {safeItems.length === 1 ? 'item' : 'items'} verified and tracked
              </Text>
            </View>
          </View>
        </View>

        {/* Preferences Section */}
        <Text style={[styles.sectionLabel, { color: theme.text }]}>Preferences</Text>
        <View style={[styles.groupedCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <TouchableOpacity
            style={styles.prefRow}
            onPress={() => setCountryModalVisible(true)}
            activeOpacity={0.75}
          >
            <Text style={[styles.prefTitle, { color: theme.text }]}>Country / Region</Text>
            <View style={styles.prefRight}>
              <Text style={[styles.prefValue, { color: theme.textMuted }]}>
                {currentCountryObj.name} · {accountCurrency} {currentCountryObj.symbol}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.prefRow, { borderTopWidth: 1, borderTopColor: theme.divider }]}
            onPress={() =>
              Alert.alert(
                'Payment Methods',
                `Default currency: ${accountCurrency} (${currentCountryObj.currencyName}). You can change your currency per item when adding or editing.`
              )
            }
            activeOpacity={0.75}
          >
            <Text style={[styles.prefTitle, { color: theme.text }]}>Payment methods</Text>
            <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.prefRow, { borderTopWidth: 1, borderTopColor: theme.divider }]}
            onPress={() => go && go('items')}
            activeOpacity={0.75}
          >
            <Text style={[styles.prefTitle, { color: theme.text }]}>Categories & vault</Text>
            <View style={styles.prefRight}>
              <Text style={[styles.prefValue, { color: theme.textMuted }]}>
                {safeItems.length} {safeItems.length === 1 ? 'item' : 'items'}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
            </View>
          </TouchableOpacity>
        </View>

        {/* Account Section */}
        <Text style={[styles.sectionLabel, { color: theme.text }]}>Account</Text>
        <View style={[styles.groupedCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <TouchableOpacity
            style={styles.prefRow}
            onPress={() => go && go('add_reminder')}
            activeOpacity={0.75}
          >
            <Text style={[styles.prefTitle, { color: theme.text }]}>Add reminder</Text>
            <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
          </TouchableOpacity>

          {onReplayOnboarding && (
            <TouchableOpacity
              style={[styles.prefRow, { borderTopWidth: 1, borderTopColor: theme.divider }]}
              onPress={onReplayOnboarding}
              activeOpacity={0.75}
            >
              <Text style={[styles.prefTitle, { color: theme.text }]}>Replay onboarding</Text>
              <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.prefRow, { borderTopWidth: 1, borderTopColor: theme.divider }]}
            onPress={handleSignOut}
            activeOpacity={0.75}
          >
            <Text style={[styles.prefTitle, { color: '#FF6B2C', fontWeight: '600' }]}>
              Sign out
            </Text>
            <Ionicons name="log-out-outline" size={17} color="#FF6B2C" />
          </TouchableOpacity>
        </View>

        <View style={{ height: 112 }} />
      </ScrollView>

      {/* Country / Region Picker Modal */}
      <Modal
        visible={countryModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setCountryModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setCountryModalVisible(false)} />
          <View style={[styles.modalSheet, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Country / Region</Text>
              <TouchableOpacity onPress={() => setCountryModalVisible(false)}>
                <Ionicons name="close" size={20} color={theme.textMuted} />
              </TouchableOpacity>
            </View>

            <View
              style={[
                styles.searchBox,
                {
                  backgroundColor: isDark ? '#111214' : '#F5F5F7',
                  borderColor: theme.border,
                },
              ]}
            >
              <Ionicons name="search" size={16} color={theme.textMuted} />
              <TextInput
                style={[styles.searchInput, { color: theme.text }]}
                placeholder="Search country or currency..."
                placeholderTextColor={theme.textMuted}
                value={countrySearch}
                onChangeText={setCountrySearch}
              />
            </View>

            <FlatList
              data={filteredCountries}
              keyExtractor={(c) => c.code}
              style={{ maxHeight: 380 }}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item: c }) => {
                const selected = c.code === accountRegion;
                return (
                  <TouchableOpacity
                    style={[
                      styles.countryRow,
                      selected && { backgroundColor: 'rgba(255, 107, 44, 0.12)' },
                    ]}
                    onPress={() => handleSelectCountry(c)}
                  >
                    <Text style={styles.countryFlag}>{c.flag}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.countryName, { color: theme.text }]}>{c.name}</Text>
                      <Text style={[styles.countryCurr, { color: theme.textMuted }]}>
                        {c.currency} · {c.symbol}
                      </Text>
                    </View>
                    {selected && <Ionicons name="checkmark" size={18} color="#FF6B2C" />}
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
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.6,
    marginBottom: 20,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 22,
  },
  avatarCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '700',
  },
  identityInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 2,
  },
  memberSince: {
    fontSize: 13.5,
    fontWeight: '400',
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    marginBottom: 16,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  scoreRingLabel: {
    fontSize: 15,
    fontWeight: '700',
  },
  scoreTextCol: {
    flex: 1,
  },
  scoreHeadline: {
    fontSize: 16.5,
    fontWeight: '700',
    marginBottom: 3,
  },
  scoreSubtext: {
    fontSize: 13,
    fontWeight: '400',
  },
  appearanceTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 14,
  },
  segmentedTrack: {
    flexDirection: 'row',
    borderRadius: 14,
    padding: 4,
  },
  segmentOption: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentText: {
    fontSize: 14.5,
  },
  sectionLabel: {
    fontSize: 15.5,
    fontWeight: '600',
    marginTop: 6,
    marginBottom: 10,
  },
  groupedCard: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 18,
  },
  prefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  prefTitle: {
    fontSize: 15,
    fontWeight: '500',
  },
  prefRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  prefValue: {
    fontSize: 13.5,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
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
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  searchBox: {
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 8,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  countryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 12,
    gap: 12,
  },
  countryFlag: {
    fontSize: 20,
  },
  countryName: {
    fontSize: 15,
    fontWeight: '500',
  },
  countryCurr: {
    fontSize: 12.5,
  },
});
