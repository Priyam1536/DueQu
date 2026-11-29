import React, { useState, useEffect } from 'react';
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
import { formatMinorCurrency } from '../utils/currencyRegistry';
import ItemAvatar from '../components/ItemAvatar';
import AddItemModal from './AddItemModal';

export default function ItemDetailModal({
  visible,
  item,
  onClose,
  onMarkPaid,
}) {
  const { theme, isDark } = useTheme();
  const { deleteItem, markPaid, primaryCurrency } = useItems();
  const [markedPaid, setMarkedPaid] = useState(false);
  const [editVisible, setEditVisible] = useState(false);

  useEffect(() => {
    setMarkedPaid(false);
  }, [item?.id, visible]);

  if (!visible || !item) return null;

  const title = item.title || item.name || 'Saved Item';
  const itemType = item.type || item.cat || item.category || 'subscription';
  const itemCurrency = (item.currency || item.details?.currency || primaryCurrency || 'INR').toUpperCase();
  const price =
    item.amountFormatted ||
    (item.price_minor ? formatMinorCurrency(item.price_minor, itemCurrency) : item.amount || '—');
  const category = itemType.charAt(0).toUpperCase() + itemType.slice(1);
  const rawFreq =
    item.frequency || item.billing_frequency || item.details?.billing_frequency || 'Active';
  const frequency = rawFreq.charAt(0).toUpperCase() + rawFreq.slice(1).replace('_', ' ');
  const dueDateDisplay =
    item.dueText ||
    item.due_date ||
    item.next_payment_date ||
    item.details?.next_payment_date ||
    item.expiry_date ||
    'Scheduled';

  const handlePaid = async () => {
    try {
      setMarkedPaid(true);
      if (item.occurrenceId && markPaid) {
        await markPaid(item.occurrenceId, item.price_minor, item.id, itemCurrency);
      }
      if (onMarkPaid) await onMarkPaid(item.id);
    } catch (err) {
      setMarkedPaid(false);
      Alert.alert('Notice', err.message || 'Could not record payment');
    }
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

  const isAlreadyPaid =
    markedPaid || item.settlementStatus === 'paid' || item.settlement_status === 'paid';
  const sheetBg = isDark ? '#111214' : '#F5F5F7';

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: sheetBg }]}>
        {/* Drag Handle */}
        <View style={styles.handleWrap}>
          <View style={[styles.dragHandle, { backgroundColor: isDark ? '#3A3C44' : '#CBD5E1' }]} />
        </View>

        {/* Top Bar */}
        <View style={styles.topBar}>
          <TouchableOpacity
            style={[styles.circleBtn, { backgroundColor: isDark ? '#222429' : '#ECEEF2' }]}
            onPress={onClose}
            activeOpacity={0.75}
          >
            <Ionicons name="chevron-back" size={20} color={theme.text} />
          </TouchableOpacity>

          <View style={styles.topRightActions}>
            {item.id ? (
              <TouchableOpacity
                style={[styles.editPillBtn, { backgroundColor: isDark ? '#222429' : '#ECEEF2' }]}
                onPress={() => setEditVisible(true)}
                activeOpacity={0.75}
              >
                <Ionicons name="create-outline" size={16} color={theme.text} />
                <Text style={[styles.editPillText, { color: theme.text }]}>Edit</Text>
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              style={[styles.circleBtn, { backgroundColor: isDark ? '#222429' : '#ECEEF2' }]}
              onPress={() =>
                Alert.alert('Options', 'Manage this item', [
                  ...(item.id
                    ? [{ text: 'Edit Item', onPress: () => setEditVisible(true) }]
                    : []),
                  { text: 'Delete Item', style: 'destructive', onPress: handleDelete },
                  { text: 'Cancel', style: 'cancel' },
                ])
              }
              activeOpacity={0.75}
            >
              <Ionicons name="ellipsis-horizontal" size={18} color={theme.text} />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Identity Hero Card */}
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.identityRow}>
              <ItemAvatar
                title={title}
                type={itemType}
                logoUrl={item.brand_logo_url}
                domain={item.brand_domain}
                size={46}
                borderRadius={13}
              />
              <View style={styles.identityTextCol}>
                <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
                  {title}
                </Text>
                <Text style={[styles.subtitle, { color: theme.textMuted }]} numberOfLines={1}>
                  {category} · {frequency}
                </Text>
              </View>
            </View>

            <Text
              style={[styles.priceLarge, { color: theme.text }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
            >
              {price}
            </Text>

            <Text
              style={[
                styles.dueText,
                {
                  color: isAlreadyPaid
                    ? '#34C77B'
                    : dueDateDisplay.toLowerCase().includes('overdue')
                      ? '#FF6B2C'
                      : theme.textMuted,
                },
              ]}
            >
              {isAlreadyPaid ? 'Paid' : dueDateDisplay}
            </Text>

            <TouchableOpacity
              style={[
                styles.paidButton,
                { backgroundColor: isAlreadyPaid ? '#34C77B' : '#FF6B2C' },
              ]}
              onPress={handlePaid}
              disabled={isAlreadyPaid}
              activeOpacity={0.85}
            >
              <Ionicons
                name="checkmark"
                size={17}
                color="#121214"
              />
              <Text style={styles.paidButtonText}>
                {isAlreadyPaid ? 'Paid' : 'Mark as paid'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Details Card */}
          <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>Details</Text>
          <View style={[styles.groupedCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            {[
              ['Category', category],
              ['Repeats', frequency],
              ['Currency', itemCurrency],
              ['Due date', dueDateDisplay],
              ['Notes', item.notes || 'None'],
            ].map(([k, v], idx) => (
              <View
                key={k}
                style={[
                  styles.detailRow,
                  idx > 0 && { borderTopWidth: 1, borderTopColor: theme.divider },
                ]}
              >
                <Text style={[styles.detailKey, { color: theme.textMuted }]}>{k}</Text>
                <Text style={[styles.detailVal, { color: theme.text }]} numberOfLines={2}>
                  {v}
                </Text>
              </View>
            ))}
          </View>

          {/* Delete Action */}
          {item.id ? (
            <TouchableOpacity
              style={[styles.deleteButton, { borderColor: 'rgba(255, 107, 44, 0.35)' }]}
              onPress={handleDelete}
              activeOpacity={0.75}
            >
              <Text style={styles.deleteButtonText}>Delete item</Text>
            </TouchableOpacity>
          ) : null}

          <View style={{ height: 40 }} />
        </ScrollView>

        {/* Edit Item Modal */}
        <AddItemModal
          visible={editVisible}
          editingItem={item}
          onClose={() => setEditVisible(false)}
          onSaved={() => {
            setEditVisible(false);
            onClose();
          }}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 2,
  },
  dragHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  topRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  circleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editPillBtn: {
    height: 38,
    paddingHorizontal: 14,
    borderRadius: 19,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  editPillText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 6,
  },
  card: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 20,
    marginBottom: 22,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  identityTextCol: {
    flex: 1,
  },
  title: {
    fontSize: 19,
    fontWeight: '700',
    letterSpacing: -0.3,
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '400',
  },
  priceLarge: {
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: -0.8,
    marginTop: 18,
  },
  dueText: {
    fontSize: 13.5,
    fontWeight: '500',
    marginTop: 4,
    marginBottom: 20,
  },
  paidButton: {
    height: 46,
    borderRadius: 23,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  paidButtonText: {
    color: '#121214',
    fontSize: 14.5,
    fontWeight: '700',
  },
  sectionEyebrow: {
    fontSize: 12.5,
    fontWeight: '500',
    marginBottom: 8,
    marginLeft: 2,
  },
  groupedCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 22,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 16,
  },
  detailKey: {
    fontSize: 14.5,
    fontWeight: '400',
  },
  detailVal: {
    flex: 1,
    textAlign: 'right',
    fontSize: 14.5,
    fontWeight: '500',
  },
  deleteButton: {
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButtonText: {
    color: '#FF6B2C',
    fontSize: 14.5,
    fontWeight: '600',
  },
});
