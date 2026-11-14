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

  // Two destinations on the left
  const leftTabs = [
    { id: 'home', label: 'Home', icon: 'home-outline', activeIcon: 'home' },
    { id: 'items', label: 'Items', icon: 'layers-outline', activeIcon: 'layers' },
  ];

  // Two destinations on the right (Insights removed from bar, accessed via Compact Overview)
  const rightTabs = [
    { id: 'calendar', label: 'Calendar', icon: 'calendar-outline', activeIcon: 'calendar' },
    { id: 'space', label: 'My Space', icon: 'person-outline', activeIcon: 'person' },
  ];

  const renderTab = (tab) => {
    const isActive =
      activeTab === tab.id ||
      (tab.id === 'space' && (activeTab === 'profile' || activeTab === 'settings')) ||
      (tab.id === 'calendar' && activeTab === 'timeline');

    return (
      <TouchableOpacity
        key={tab.id}
        style={[
          styles.tabItem,
          isActive && [
            styles.activeTabBox,
            {
              borderColor: isDark ? '#D9F15D' : '#121715',
              backgroundColor: isDark ? 'rgba(217, 241, 93, 0.14)' : '#FFFFFF',
            },
          ],
        ]}
        onPress={() => handleNav(tab.id)}
        activeOpacity={0.7}
        accessibilityRole="tab"
        accessibilityState={{ selected: isActive }}
      >
        <Ionicons
          name={isActive ? tab.activeIcon : tab.icon}
          size={20}
          color={isActive ? (isDark ? '#D9F15D' : '#121715') : (isDark ? '#8E9F9A' : '#374843')}
        />
        <Text
          style={[
            styles.tabLabel,
            {
              color: isActive ? (isDark ? '#D9F15D' : '#121715') : (isDark ? '#8E9F9A' : '#374843'),
              fontWeight: isActive ? '900' : '800',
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
        { bottom: Math.max(insets.bottom, Platform.OS === 'android' ? 12 : 16) },
      ]}
      pointerEvents="box-none"
    >
      {/* 4 Destinations + Central Floating Add (+) */}
      <View
        style={[
          styles.solidBar,
          {
            backgroundColor: isDark ? '#111A1B' : '#E6ECE8',
            borderColor: isDark ? '#273A3E' : '#121715',
          },
        ]}
      >
        {/* Left Destinations: Home, Items */}
        {leftTabs.map(renderTab)}

        {/* Central Add Button Slot — Equal flex, floats slightly above bar, zero overlap */}
        <View style={styles.centerFabSlot} pointerEvents="box-none">
          <TouchableOpacity
            style={[
              styles.fabButton,
              {
                backgroundColor: '#D9F15D',
                borderColor: isDark ? '#D9F15D' : '#121715',
              },
            ]}
            onPress={() => (onAdd ? onAdd() : handleNav('add'))}
            activeOpacity={0.85}
            accessibilityLabel="Add New Item"
            accessibilityRole="button"
          >
            <Ionicons name="add" size={28} color="#121715" />
          </TouchableOpacity>
        </View>

        {/* Right Destinations: Calendar, My Space */}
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
  solidBar: {
    width: '100%',
    height: 64,
    borderRadius: 24,
    borderWidth: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    overflow: 'visible',
    shadowColor: '#121715',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 14,
    elevation: 8,
  },
  tabItem: {
    flex: 1,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    position: 'relative',
    borderRadius: 14,
  },
  activeTabBox: {
    borderWidth: 1.5,
  },
  tabLabel: {
    fontSize: 10.5,
    letterSpacing: 0.2,
  },
  centerFabSlot: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'visible',
  },
  fabButton: {
    position: 'absolute',
    top: -20,
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
    shadowColor: '#121715',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 9,
  },
});
