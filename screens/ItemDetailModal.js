import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Modal,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useItems } from '../context/ItemContext';

export default function ItemDetailModal({
  visible,
  item,
  onClose,
  onMarkPaid,
}) {
  const { theme } = useTheme();
  const { deleteItem } = useItems();
  const [markedPaid, setMarkedPaid] = useState(false);

  if (!visible || !item) return null;

  const title = item.title || item.name || 'Spotify Family';
  const price = item.amountFormatted || item.amount || '$17.99';
  const category = (item.type || item.cat || 'Subscription').toUpperCase();

  const handlePaid = async () => {
    setMarkedPaid(true);
    if (onMarkPaid) await onMarkPaid(item.id);
  };

  const handleDelete = () => {
    Alert.alert('Delete Item', `Are you sure you want to delete ${title}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          if (item.id && deleteItem) await deleteItem(item.id);
          onClose();
        },
      },
    ]);
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        {/* Navigation Bar */}
        <View style={styles.topBar}>
          <TouchableOpacity
            style={[styles.backBtn, { backgroundColor: theme.surfaceSoft }]}
            onPress={onClose}
            activeOpacity={0.7}
          >
            <Ionicons name="chevron-back" size={20} color={theme.text} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.backBtn, { backgroundColor: theme.surfaceSoft }]}
            onPress={() => Alert.alert('Options', 'Manage, pause or delete this item', [
              { text: 'Delete Item', style: 'destructive', onPress: handleDelete },
              { text: 'Cancel', style: 'cancel' },
            ])}
            activeOpacity={0.7}
          >
            <Ionicons name="ellipsis-horizontal" size={20} color={theme.text} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Identity Section */}
          <View style={styles.identityRow}>
            <View style={styles.largeLogo}>
              <Text style={styles.largeLogoText}>{title[0]}</Text>
            </View>
            <View style={styles.identityTextCol}>
              <Text style={[styles.categoryLabel, { color: theme.textMuted }]}>
                {category}
              </Text>
              <Text style={[styles.title, { color: theme.text }]}>
                {title}
              </Text>
              <Text style={[styles.statusText, { color: theme.textMuted }]}>
                Active · Monthly
              </Text>
            </View>
          </View>

          {/* Next Payment Card */}
          <View style={[styles.cardBlock, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.priceRow}>
              <View>
                <Text style={[styles.cardEyebrow, { color: theme.textMuted }]}>
                  NEXT PAYMENT
                </Text>
                <Text style={[styles.priceLarge, { color: theme.text }]}>
                  {price}
                </Text>
                <Text style={[styles.dateSubtitle, { color: theme.textMuted }]}>
                  Tomorrow · Jun 25, 2025
                </Text>
              </View>

              <TouchableOpacity
                style={[
                  styles.paidButton,
                  markedPaid
                    ? { backgroundColor: '#10B981' }
                    : { backgroundColor: theme.accent || '#D9F15D' },
                ]}
                onPress={handlePaid}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="checkmark"
                  size={16}
                  color={markedPaid ? '#FFFFFF' : '#17201D'}
                />
                <Text
                  style={[
                    styles.paidButtonText,
                    { color: markedPaid ? '#FFFFFF' : '#17201D' },
                  ]}
                >
                  {markedPaid ? 'Paid' : 'Mark paid'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Details Card */}
          <View style={[styles.cardBlock, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.cardEyebrow, { color: theme.textMuted, marginBottom: 12 }]}>
              DETAILS
            </Text>
            {[
              ['Billing cycle', 'Monthly'],
              ['Payment method', '•••• 4242'],
              ['Started', 'Aug 25, 2022'],
              ['Category', 'Entertainment'],
            ].map(([k, v], idx) => (
              <View
                key={k}
                style={[
                  styles.detailRow,
                  idx > 0 ? { borderTopWidth: 1, borderTopColor: theme.line } : null,
                ]}
              >
                <Text style={[styles.detailKey, { color: theme.textMuted }]}>{k}</Text>
                <Text style={[styles.detailVal, { color: theme.text }]}>{v}</Text>
              </View>
            ))}
          </View>

          {/* Payment History Link */}
          <TouchableOpacity
            style={[styles.historyRow, { backgroundColor: theme.surface, borderColor: theme.border }]}
            onPress={() => Alert.alert('Payment History', '12 payments completed · $215.88 total')}
            activeOpacity={0.7}
          >
            <View style={[styles.iconCircle, { backgroundColor: theme.surfaceSoft }]}>
              <Ionicons name="time-outline" size={18} color={theme.text} />
            </View>
            <View style={styles.historyTextCol}>
              <Text style={[styles.historyTitle, { color: theme.text }]}>
                Payment history
              </Text>
              <Text style={[styles.historySubtext, { color: theme.textMuted }]}>
                12 payments · $215.88 total
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
          </TouchableOpacity>

          {/* Reminder Card */}
          <View style={[styles.reminderCard, { backgroundColor: theme.surfaceSoft, borderColor: theme.border }]}>
            <Ionicons name="notifications-outline" size={20} color="#1658F4" />
            <View style={styles.reminderTextCol}>
              <Text style={[styles.reminderTitle, { color: theme.text }]}>
                Reminder set
              </Text>
              <Text style={[styles.reminderSubtext, { color: theme.textMuted }]}>
                2 days before each payment
              </Text>
            </View>
            <TouchableOpacity onPress={() => Alert.alert('Edit Reminder', 'Adjust notification timing')}>
              <Text style={[styles.editLink, { color: theme.primary }]}>Edit</Text>
            </TouchableOpacity>
          </View>

          {/* Delete Action Button */}
          <TouchableOpacity
            style={[styles.deleteButton, { borderColor: '#E96140' }]}
            onPress={handleDelete}
            activeOpacity={0.7}
          >
            <Text style={styles.deleteButtonText}>Delete Item</Text>
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 10,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 14,
  },
  largeLogo: {
    width: 54,
    height: 54,
    borderTopLeftRadius: 18,
    borderBottomRightRadius: 18,
    borderTopRightRadius: 6,
    borderBottomLeftRadius: 6,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  largeLogoText: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '800',
  },
  identityTextCol: {
    flex: 1,
  },
  categoryLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
    marginBottom: 2,
  },
  statusText: {
    fontSize: 13,
  },
  cardBlock: {
    borderTopLeftRadius: 26,
    borderBottomRightRadius: 26,
    borderTopRightRadius: 8,
    borderBottomLeftRadius: 8,
    borderWidth: 1.5,
    padding: 18,
    marginVertical: 8,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardEyebrow: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  priceLarge: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginBottom: 2,
  },
  dateSubtitle: {
    fontSize: 12,
  },
  paidButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
    gap: 6,
  },
  paidButtonText: {
    fontSize: 13,
    fontWeight: '700',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  detailKey: {
    fontSize: 14,
    fontWeight: '500',
  },
  detailVal: {
    fontSize: 14,
    fontWeight: '700',
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopLeftRadius: 20,
    borderBottomRightRadius: 20,
    borderTopRightRadius: 6,
    borderBottomLeftRadius: 6,
    borderWidth: 1,
    padding: 16,
    marginVertical: 8,
    gap: 12,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyTextCol: {
    flex: 1,
  },
  historyTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  historySubtext: {
    fontSize: 12,
  },
  reminderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopLeftRadius: 20,
    borderBottomRightRadius: 20,
    borderTopRightRadius: 6,
    borderBottomLeftRadius: 6,
    borderWidth: 1,
    padding: 16,
    marginVertical: 8,
    gap: 12,
  },
  reminderTextCol: {
    flex: 1,
  },
  reminderTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  reminderSubtext: {
    fontSize: 12,
  },
  editLink: {
    fontSize: 13,
    fontWeight: '700',
  },
  deleteButton: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  deleteButtonText: {
    color: '#E96140',
    fontSize: 14,
    fontWeight: '700',
  },
});
