import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

export default function FilterPills({
  activeFilter = 'All',
  onSelectFilter,
  onOpenFilterModal,
  options = ['All', 'Subscriptions', 'Bills', 'Warranties'],
}) {
  const { theme } = useTheme();

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {options.map((item) => {
          const isActive = activeFilter === item;
          return (
            <TouchableOpacity
              key={item}
              style={[
                styles.pill,
                isActive
                  ? { backgroundColor: theme.text }
                  : { backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1 },
              ]}
              onPress={() => onSelectFilter(item)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.pillText,
                  isActive
                    ? { color: theme.background, fontWeight: '700' }
                    : { color: theme.text, fontWeight: '500' },
                ]}
              >
                {item}
              </Text>
            </TouchableOpacity>
          );
        })}

        {onOpenFilterModal && (
          <TouchableOpacity
            style={[styles.filterIconBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
            onPress={onOpenFilterModal}
            activeOpacity={0.7}
          >
            <Ionicons name="options-outline" size={16} color={theme.text} />
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 12,
  },
  scrollContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pill: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pillText: {
    fontSize: 13,
  },
  filterIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },
});
