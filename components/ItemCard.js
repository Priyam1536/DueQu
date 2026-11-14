import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

export default function ItemCard({
  item,
  onPress,
}) {
  const { theme } = useTheme();

  const getCategoryConfig = (type, tone) => {
    switch (type || tone) {
      case 'subscription':
      case 'green':
        return {
          icon: 'repeat',
          bgColor: 'rgba(16, 185, 129, 0.12)',
          color: '#10B981',
          defaultCat: 'Subscription',
          borderRadius: 21,
        };
      case 'insurance':
      case 'blue':
        return {
          icon: 'shield-checkmark',
          bgColor: 'rgba(22, 88, 244, 0.12)',
          color: '#1658F4',
          defaultCat: 'Insurance',
          borderRadius: 12,
        };
      case 'warranty':
      case 'coral':
        return {
          icon: 'shield',
          bgColor: 'rgba(233, 97, 64, 0.12)',
          color: '#E96140',
          defaultCat: 'Warranty',
          borderTopLeftRadius: 14,
          borderBottomRightRadius: 14,
          borderTopRightRadius: 4,
          borderBottomLeftRadius: 4,
        };
      case 'bill':
      case 'yellow':
        return {
          icon: 'receipt',
          bgColor: 'rgba(245, 158, 11, 0.12)',
          color: '#F59E0B',
          defaultCat: 'Bill',
          borderRadius: 12,
        };
      case 'emi':
      case 'card':
      case 'ink':
      default:
        return {
          icon: 'card',
          bgColor: theme.isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
          color: theme.isDark ? '#A8B0AB' : '#315F71',
          defaultCat: 'EMI',
          borderRadius: 21,
        };
    }
  };

  const config = getCategoryConfig(item.type, item.tone);
  const subtitle = item.dueText
    ? `${item.category || config.defaultCat} · ${item.dueText}`
    : item.subtitle || (item.category || config.defaultCat);

  const shapeStyle = config.borderTopLeftRadius ? {
    borderTopLeftRadius: config.borderTopLeftRadius,
    borderBottomRightRadius: config.borderBottomRightRadius,
    borderTopRightRadius: config.borderTopRightRadius,
    borderBottomLeftRadius: config.borderBottomLeftRadius,
  } : {
    borderRadius: config.borderRadius,
  };

  return (
    <TouchableOpacity
      style={[styles.container, { borderBottomColor: theme.line }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.iconWrapper, { backgroundColor: config.bgColor }, shapeStyle]}>
        <Ionicons name={config.icon} size={18} color={config.color} />
      </View>

      <View style={styles.textContainer}>
        <Text style={[styles.title, { color: theme.isDark ? '#FFFFFF' : '#121715' }]} numberOfLines={1}>
          {item.title || item.name}
        </Text>
        <Text style={[styles.subtitle, { color: theme.isDark ? '#C7D6D3' : '#1E2B27' }]} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>

      {Boolean(item.amountFormatted || item.amount) && (
        <Text style={[styles.amount, { color: theme.isDark ? '#FFFFFF' : '#121715' }]}>
          {item.amountFormatted || item.amount}
        </Text>
      )}

      <Ionicons name="chevron-forward" size={16} color={theme.isDark ? '#8A9994' : '#121715'} style={styles.chevron} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 66,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    paddingVertical: 10,
  },
  iconWrapper: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
    marginBottom: 3,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '800',
  },
  amount: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: -0.2,
    marginRight: 6,
  },
  chevron: {
    marginLeft: 2,
    opacity: 0.7,
  },
});
