import React, { useState, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Pressable,
  FlatList,
  TextInput,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COUNTRIES } from '../utils/countryData';

export default function CurrencyPickerModal({
  visible,
  selectedCurrency = 'INR',
  onSelect,
  onClose,
  isDark = false,
}) {
  const [search, setSearch] = useState('');

  // Extract distinct currency objects
  const uniqueCurrencies = useMemo(() => {
    const map = new Map();
    for (const c of COUNTRIES) {
      if (!map.has(c.currency)) {
        map.set(c.currency, {
          code: c.currency,
          symbol: c.symbol,
          name: c.currencyName,
          flag: c.flag,
          countryName: c.name,
        });
      }
    }
    return Array.from(map.values());
  }, []);

  const filtered = useMemo(() => {
    const q = (search || '').toLowerCase().trim();
    if (!q) return uniqueCurrencies;
    return uniqueCurrencies.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.countryName.toLowerCase().includes(q)
    );
  }, [uniqueCurrencies, search]);

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />

        <View style={[styles.card, { backgroundColor: isDark ? '#1C2421' : '#FFFFFF' }]}>
          <View style={styles.header}>
            <View>
              <Text style={[styles.title, { color: isDark ? '#FFFFFF' : '#0F172A' }]}>
                Select Currency
              </Text>
              <Text style={[styles.subtitle, { color: isDark ? '#A1B0AC' : '#64748B' }]}>
                Applied specifically to this item
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.closeBtn, { backgroundColor: isDark ? '#2A3732' : '#F1F5F9' }]}
              onPress={onClose}
            >
              <Ionicons name="close" size={20} color={isDark ? '#FFFFFF' : '#0F172A'} />
            </TouchableOpacity>
          </View>

          {/* Search Box */}
          <View style={[styles.searchBox, { backgroundColor: isDark ? '#161D1A' : '#F8FAFC', borderColor: isDark ? '#2A3732' : '#E2E8F0' }]}>
            <Ionicons name="search" size={18} color={isDark ? '#A1B0AC' : '#94A3B8'} />
            <TextInput
              style={[styles.searchInput, { color: isDark ? '#FFFFFF' : '#0F172A' }]}
              placeholder="Search currency code or name..."
              placeholderTextColor={isDark ? '#6A7874' : '#94A3B8'}
              value={search}
              onChangeText={setSearch}
              autoCorrect={false}
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch('')}>
                <Ionicons name="close-circle" size={18} color={isDark ? '#A1B0AC' : '#94A3B8'} />
              </Pressable>
            )}
          </View>

          <FlatList
            data={filtered}
            keyExtractor={(item) => item.code}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: 24 }}
            renderItem={({ item }) => {
              const isSelected = selectedCurrency === item.code;
              return (
                <TouchableOpacity
                  style={[
                    styles.row,
                    isSelected && {
                      backgroundColor: isDark ? 'rgba(217, 241, 93, 0.15)' : 'rgba(22, 88, 244, 0.08)',
                    },
                  ]}
                  onPress={() => {
                    if (onSelect) onSelect(item.code);
                    if (onClose) onClose();
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={styles.flag}>{item.flag}</Text>
                  <View style={styles.infoCol}>
                    <Text style={[styles.code, { color: isDark ? '#FFFFFF' : '#0F172A' }, isSelected && { color: isDark ? '#D9F15D' : '#1658F4', fontWeight: '800' }]}>
                      {item.code} ({item.symbol})
                    </Text>
                    <Text style={[styles.name, { color: isDark ? '#A1B0AC' : '#64748B' }]}>
                      {item.name} · {item.countryName}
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
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
  },
  card: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '75%',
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 44,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    paddingVertical: 0,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 4,
  },
  flag: {
    fontSize: 24,
    marginRight: 12,
  },
  infoCol: {
    flex: 1,
  },
  code: {
    fontSize: 15,
    fontWeight: '600',
  },
  name: {
    fontSize: 12,
    marginTop: 2,
  },
});
