import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

export default function StatusBadge({
  status = 'active',
  label,
  icon,
  size = 'medium',
}) {
  const { theme } = useTheme();

  const getStatusConfig = (s) => {
    switch (s) {
      case 'active':
      case 'paid':
        return {
          bg: 'rgba(16, 185, 129, 0.12)',
          color: '#10B981',
          text: label || (s === 'paid' ? 'Paid' : 'Active'),
          icon: icon || 'checkmark-circle-outline',
        };
      case 'due_soon':
      case 'pending':
        return {
          bg: 'rgba(245, 158, 11, 0.12)',
          color: '#F59E0B',
          text: label || 'Due soon',
          icon: icon || 'time-outline',
        };
      case 'overdue':
      case 'expired':
        return {
          bg: 'rgba(233, 97, 64, 0.12)',
          color: '#E96140',
          text: label || (s === 'expired' ? 'Expired' : 'Overdue'),
          icon: icon || 'alert-circle-outline',
        };
      case 'paused':
      case 'archived':
      default:
        return {
          bg: theme.isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
          color: theme.textMuted,
          text: label || (s === 'paused' ? 'Paused' : 'Archived'),
          icon: icon || 'pause-circle-outline',
        };
    }
  };

  const config = getStatusConfig(status);

  return (
    <View style={[styles.badge, { backgroundColor: config.bg }]}>
      <Ionicons name={config.icon} size={size === 'small' ? 12 : 14} color={config.color} />
      <Text style={[styles.badgeText, { color: config.color, fontSize: size === 'small' ? 11 : 12 }]}>
        {config.text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontWeight: '700',
  },
});
