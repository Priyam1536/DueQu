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
import { useAuth } from '../context/AuthContext';
import { useItems } from '../context/ItemContext';
import ProgressRing from '../components/ProgressRing';

export default function ProfileScreen({ go, onReplayOnboarding }) {
  const { theme, isDark, setThemeMode } = useTheme();
  const { user, signOut } = useAuth() || {};
  const { items } = useItems();

  const fullName = user?.user_metadata?.full_name || 'Maya Patel';
  const initials = fullName
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'MP';

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to log out of your LifeOS?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          if (signOut) await signOut();
        },
      },
    ]);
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
                <Text style={styles.tierTag}>LIFEOS PLUS</Text>
              </View>
              <Text style={styles.userName}>{fullName}</Text>
              <Text style={styles.memberSince}>Member since 2023</Text>
            </View>

            <TouchableOpacity
              style={styles.settingsButton}
              onPress={() => Alert.alert('Preferences', 'LifeOS Settings & Profile')}
              activeOpacity={0.7}
            >
              <Ionicons name="settings-outline" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Score Divider & Row */}
          <View style={styles.scoreRow}>
            <View style={styles.scoreNumberCol}>
              <Text style={styles.scoreBig}>
                92<Text style={styles.scoreDenominator}>/100</Text>
              </Text>
            </View>

            <View style={styles.scoreTextCol}>
              <Text style={styles.scoreHeadline}>Life is in good order</Text>
              <Text style={styles.scoreSubtext}>
                {items.length} of {items.length} items verified and tracked
              </Text>
            </View>

            <ProgressRing
              size={48}
              strokeWidth={5}
              progress={0.92}
              color="#D9F15D"
              trackColor="rgba(255, 255, 255, 0.15)"
            />
          </View>
        </LinearGradient>

        {/* YOUR HOUSEHOLD / Family space - Brutalist Card */}
        <View style={[styles.cardBlock, { backgroundColor: theme.surface, borderColor: isDark ? theme.border : '#121715' }]}>
          <View style={styles.blockHeader}>
            <View>
              <Text style={[styles.blockEyebrow, { color: isDark ? '#D9F15D' : '#121715' }]}>
                YOUR HOUSEHOLD
              </Text>
              <Text style={[styles.blockTitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
                Family space
              </Text>
            </View>
            <TouchableOpacity onPress={() => Alert.alert('Family Space', 'Manage family members')}>
              <Text style={[styles.blockLink, { color: theme.primary }]}>
                Manage →
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.familyRow}>
            <View style={styles.avatarStack}>
              <View style={[styles.stackAvatar, { backgroundColor: '#D9F15D' }]}>
                <Text style={styles.stackAvatarText}>MP</Text>
              </View>
              <View style={[styles.stackAvatar, { backgroundColor: '#F1BA9D', marginLeft: -8 }]}>
                <Text style={styles.stackAvatarText}>AP</Text>
              </View>
              <View style={[styles.stackAvatar, { backgroundColor: '#A8C9D1', marginLeft: -8 }]}>
                <Text style={styles.stackAvatarText}>RP</Text>
              </View>
              <TouchableOpacity
                style={[styles.stackPlus, { backgroundColor: theme.surfaceSoft, marginLeft: -8 }]}
                onPress={() => Alert.alert('Invite Member', 'Send an invite link to household members.')}
              >
                <Ionicons name="add" size={16} color={theme.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.familyInfo}>
              <Text style={[styles.familyCount, { color: isDark ? '#FFFFFF' : '#121715' }]}>
                3 people
              </Text>
              <Text style={[styles.familySubtext, { color: isDark ? '#C7D6D3' : '#1E2B27' }]}>
                Sharing {items.length} items
              </Text>
            </View>
          </View>
        </View>

        {/* 2-Column Tiles: Protection & Reminders */}
        <View style={styles.tilesRow}>
          <TouchableOpacity
            style={[styles.tileCard, { backgroundColor: theme.surface, borderColor: isDark ? theme.border : '#121715' }]}
            onPress={() => Alert.alert('Protection', 'Privacy & security are active with local encryption.')}
            activeOpacity={0.7}
          >
            <Ionicons name="shield-checkmark-outline" size={22} color="#1658F4" style={styles.tileIcon} />
            <Text style={[styles.tileTitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>Protection</Text>
            <Text style={[styles.tileSubtext, { color: isDark ? '#C7D6D3' : '#1E2B27' }]}>Privacy & security</Text>
            <Ionicons name="chevron-forward" size={14} color={isDark ? '#D9F15D' : '#121715'} style={styles.tileChevron} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tileCard, { backgroundColor: theme.surface, borderColor: isDark ? theme.border : '#121715' }]}
            onPress={() => (go ? go('add_reminder') : Alert.alert('Reminders', 'Smart notifications are enabled 2 days prior to dues.'))}
            activeOpacity={0.7}
          >
            <Ionicons name="notifications-outline" size={22} color="#1658F4" style={styles.tileIcon} />
            <Text style={[styles.tileTitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>Reminders</Text>
            <Text style={[styles.tileSubtext, { color: isDark ? '#C7D6D3' : '#1E2B27' }]}>Smart alerts on</Text>
            <Ionicons name="chevron-forward" size={14} color={isDark ? '#D9F15D' : '#121715'} style={styles.tileChevron} />
          </TouchableOpacity>
        </View>

        {/* Appearance Panel - Brutalist Segmented Control */}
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

          {/* Theme Choice Segmented Control */}
          <View style={styles.themeToggleRow}>
            <TouchableOpacity
              style={[
                styles.themeOptionBtn,
                !isDark
                  ? [styles.themeActiveBtn, { borderColor: '#121715', backgroundColor: '#FFFFFF' }]
                  : { borderColor: theme.border, backgroundColor: theme.surfaceSoft },
              ]}
              onPress={() => setThemeMode('light')}
              activeOpacity={0.8}
            >
              <View style={[styles.themeDot, { backgroundColor: '#F1EEE5', borderColor: '#121715' }]} />
              <Text style={[styles.themeOptionText, { color: '#121715' }]}>LIGHT</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.themeOptionBtn,
                isDark
                  ? [styles.themeActiveBtn, { borderColor: '#D9F15D', backgroundColor: '#202622' }]
                  : { borderColor: theme.border, backgroundColor: theme.surfaceSoft },
              ]}
              onPress={() => setThemeMode('dark')}
              activeOpacity={0.8}
            >
              <View style={[styles.themeDot, { backgroundColor: '#1A1D1B', borderColor: '#D9F15D' }]} />
              <Text style={[styles.themeOptionText, { color: '#D9F15D' }]}>DARK</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Settings Links */}
        <View style={styles.linksBlock}>
          <TouchableOpacity
            style={[styles.linkRow, { borderBottomColor: theme.line }]}
            onPress={() => Alert.alert('Payment Methods', '2 payment cards connected.')}
            activeOpacity={0.7}
          >
            <Ionicons name="card-outline" size={18} color={isDark ? '#D9F15D' : '#121715'} style={styles.linkIcon} />
            <Text style={[styles.linkText, { color: isDark ? '#FFFFFF' : '#121715' }]}>Payment methods</Text>
            <Text style={[styles.linkBadge, { color: isDark ? '#D9F15D' : '#121715' }]}>2 connected</Text>
            <Ionicons name="chevron-forward" size={16} color={isDark ? '#8A9994' : '#121715'} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.linkRow, { borderBottomColor: theme.line }]}
            onPress={() => Alert.alert('Categories', `${items.length} items organized.`)}
            activeOpacity={0.7}
          >
            <Ionicons name="pricetags-outline" size={18} color={isDark ? '#D9F15D' : '#121715'} style={styles.linkIcon} />
            <Text style={[styles.linkText, { color: isDark ? '#FFFFFF' : '#121715' }]}>Categories & labels</Text>
            <Text style={[styles.linkBadge, { color: isDark ? '#D9F15D' : '#121715' }]}>{items.length} items</Text>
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
  heroCard: {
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
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#121715',
    fontSize: 18,
    fontWeight: '900',
  },
  identityInfo: {
    flex: 1,
  },
  tierChip: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(217, 241, 93, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  tierTag: {
    color: '#D9F15D',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1,
  },
  userName: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '900',
    letterSpacing: -0.3,
    marginTop: 2,
  },
  memberSince: {
    color: 'rgba(255, 255, 255, 0.65)',
    fontSize: 11,
    marginTop: 1,
    fontWeight: '500',
  },
  settingsButton: {
    width: 38,
    height: 38,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.15)',
    marginTop: 18,
    paddingTop: 16,
    gap: 12,
  },
  scoreNumberCol: {
    width: 70,
  },
  scoreBig: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  scoreDenominator: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.5)',
    fontWeight: '600',
  },
  scoreTextCol: {
    flex: 1,
  },
  scoreHeadline: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  scoreSubtext: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 11,
    marginTop: 2,
  },
  cardBlock: {
    borderRadius: 20,
    borderWidth: 2,
    padding: 16,
    marginVertical: 8,
  },
  blockHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 12,
  },
  blockEyebrow: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 2,
  },
  blockTitle: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  blockLink: {
    fontSize: 12,
    fontWeight: '800',
  },
  familyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  avatarStack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stackAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: '#121715',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stackAvatarText: {
    color: '#121715',
    fontSize: 12,
    fontWeight: '900',
  },
  stackPlus: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: '#121715',
    alignItems: 'center',
    justifyContent: 'center',
  },
  familyInfo: {
    alignItems: 'flex-end',
  },
  familyCount: {
    fontSize: 14,
    fontWeight: '800',
  },
  familySubtext: {
    fontSize: 11,
    fontWeight: '800',
  },
  tilesRow: {
    flexDirection: 'row',
    gap: 10,
    marginVertical: 4,
  },
  tileCard: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 2,
    padding: 14,
    minHeight: 100,
    justifyContent: 'space-between',
    position: 'relative',
  },
  tileIcon: {
    marginBottom: 8,
  },
  tileTitle: {
    fontSize: 15,
    fontWeight: '900',
    marginBottom: 2,
  },
  tileSubtext: {
    fontSize: 11,
    fontWeight: '800',
  },
  tileChevron: {
    position: 'absolute',
    top: 14,
    right: 14,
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
  },
  themeToggleRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  themeOptionBtn: {
    flex: 1,
    height: 42,
    borderRadius: 8,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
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
    marginTop: 8,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 54,
    borderBottomWidth: 1,
  },
  linkIcon: {
    marginRight: 12,
  },
  linkText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
  },
  linkBadge: {
    fontSize: 12,
    marginRight: 8,
    fontWeight: '600',
  },
});
