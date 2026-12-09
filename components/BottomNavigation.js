import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';

export default function BottomNavigation({
  active,
  current,
  setScreen,
  go,
  onAdd,
  theme: propTheme,
}) {
  const { theme: contextTheme, isDark } = useTheme();
  const theme = propTheme || contextTheme;
  const insets = useSafeAreaInsets();

  const activeTab = active || current || 'home';
  const handleNav = go || setScreen || (() => {});

  const leftTabs = [
    { id: 'home', label: 'Home', icon: 'home-outline', activeIcon: 'home' },
    { id: 'items', label: 'Items', icon: 'layers-outline', activeIcon: 'layers' },
  ];

  const rightTabs = [
    { id: 'calendar', label: 'Calendar', icon: 'calendar-outline', activeIcon: 'calendar' },
    { id: 'space', label: 'My Space', icon: 'person-outline', activeIcon: 'person' },
  ];

  const renderTab = (tab) => {
    const isActive =
      activeTab === tab.id ||
      (tab.id === 'space' && (activeTab === 'profile' || activeTab === 'settings')) ||
      (tab.id === 'calendar' && activeTab === 'timeline');

    const activeColor = '#FF6B2C';
    const inactiveColor = isDark ? '#8E929B' : '#7E828C';

    return (
      <TouchableOpacity
        key={tab.id}
        style={styles.tabItem}
        onPress={() => handleNav(tab.id)}
        activeOpacity={0.7}
        accessibilityRole="tab"
        accessibilityState={{ selected: isActive }}
      >
        <Ionicons
          name={isActive ? tab.activeIcon : tab.icon}
          size={21}
          color={isActive ? activeColor : inactiveColor}
        />
        <Text
          style={[
            styles.tabLabel,
            {
              color: isActive ? activeColor : inactiveColor,
              fontWeight: isActive ? '600' : '500',
            },
          ]}
          numberOfLines={1}
        >
          {tab.label}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View
      style={[
        styles.wrapper,
        { bottom: Math.max(insets.bottom, Platform.OS === 'android' ? 14 : 18) },
      ]}
      pointerEvents="box-none"
    >
      <View
        style={[
          styles.pillBar,
          {
            backgroundColor: isDark ? '#1C1D21' : '#FFFFFF',
            borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(18, 19, 22, 0.08)',
          },
        ]}
      >
        {leftTabs.map(renderTab)}

        {/* Center Add Button — Squircle orange badge + Add label */}
        <TouchableOpacity
          style={styles.addSlot}
          onPress={() => (onAdd ? onAdd() : handleNav('add'))}
          activeOpacity={0.8}
          accessibilityLabel="Add New Item"
          accessibilityRole="button"
        >
          <View style={styles.addBadge}>
            <Ionicons name="add" size={22} color="#121214" />
          </View>
          <Text
            style={[
              styles.tabLabel,
              {
                color: isDark ? '#FFFFFF' : '#121316',
                fontWeight: '600',
              },
            ]}
            numberOfLines={1}
          >
            Add
          </Text>
        </TouchableOpacity>

        {rightTabs.map(renderTab)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
    zIndex: 100,
  },
  pillBar: {
    width: '100%',
    height: 68,
    borderRadius: 34,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 12,
  },
  tabItem: {
    flex: 1,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  addSlot: {
    flex: 1,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  addBadge: {
    width: 34,
    height: 30,
    borderRadius: 10,
    backgroundColor: '#FF6B2C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 10.5,
    letterSpacing: 0.1,
  },
});
