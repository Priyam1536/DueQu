import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

export default function AppHeader({
  title,
  showBack = false,
  onBack,
  showActions = true,
  onSearch,
  onNotification,
}) {
  const { theme, isDark } = useTheme();

  return (
    <View style={styles.container}>
      {showBack ? (
        <View style={styles.leftRow}>
          <TouchableOpacity
            style={[
              styles.backButton,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
              },
            ]}
            onPress={onBack}
            activeOpacity={0.7}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons name="chevron-back" size={20} color={theme.text} />
          </TouchableOpacity>
          {title && (
            <Text style={[styles.navTitle, { color: theme.text }]}>
              {title}
            </Text>
          )}
        </View>
      ) : (
        /* LifeOS Brand Mark - "LIFE OS" with one space, version indicator, search & notification actions */
        <View style={styles.brandContainer}>
          <View
            style={[
              styles.brandBadge,
              {
                backgroundColor: isDark ? '#14272B' : '#0B292F',
                borderColor: isDark ? '#D9F15D' : '#121715',
              },
            ]}
          >
            <Text style={styles.brandText}>
              <Text style={styles.brandTextWhite}>LIFE</Text>
              <Text style={styles.brandSpace}> </Text>
              <Text style={styles.brandTextAccent}>OS</Text>
            </Text>
          </View>
          <View style={[styles.statusTagPill, { backgroundColor: isDark ? 'rgba(217, 241, 93, 0.15)' : 'rgba(16, 185, 129, 0.15)', borderColor: isDark ? '#D9F15D' : '#10B981' }]}>
            <View style={[styles.livePulseDot, { backgroundColor: isDark ? '#D9F15D' : '#10B981' }]} />
            <Text style={[styles.statusTagText, { color: isDark ? '#D9F15D' : '#0E5C48' }]}>v2.4</Text>
          </View>
        </View>
      )}

      {showActions && (
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[
              styles.actionBtn,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
              },
            ]}
            onPress={onSearch}
            activeOpacity={0.7}
          >
            <Ionicons name="search" size={18} color={theme.text} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.actionBtn,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
              },
            ]}
            onPress={onNotification}
            activeOpacity={0.7}
          >
            <Ionicons name="notifications-outline" size={18} color={theme.text} />
            <View style={[styles.notifyDot, { backgroundColor: '#1658F4' }]} />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    zIndex: 10,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitle: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 2,
    shadowColor: '#121715',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  brandText: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandTextWhite: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 2,
  },
  brandSpace: {
    fontSize: 16,
    fontWeight: '900',
  },
  brandTextAccent: {
    color: '#D9F15D',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 2,
  },
  statusTagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    gap: 5,
  },
  livePulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusTagText: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  notifyDot: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#D9F15D',
  },
});
