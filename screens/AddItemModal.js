import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Modal,
  Switch,
  Alert,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useItems } from '../context/ItemContext';
import { getCurrencySymbol, toMajorUnits } from '../utils/currencyRegistry';
import { todayCivil, parseCivilDate } from '../utils/scheduleCalculator';
import { resolveBrand, resolveBrandSync, EMPTY_BRAND } from '../services/brandService';
import BrandLogo from '../components/BrandLogo';
import SaveSuccessModal from '../components/SaveSuccessModal';
import CustomDatePickerModal from '../components/CustomDatePickerModal';
import CurrencyPickerModal from '../components/CurrencyPickerModal';

const CATEGORIES = [
  { id: 'subscription', label: 'Subscription', defaultCycle: 'Monthly' },
  { id: 'bill', label: 'Bill', defaultCycle: 'Monthly' },
  { id: 'emi', label: 'EMI', defaultCycle: 'Monthly' },
  { id: 'warranty', label: 'Warranty', defaultCycle: 'One-time' },
  { id: 'insurance', label: 'Insurance', defaultCycle: 'Yearly' },
  { id: 'document', label: 'Document', defaultCycle: 'One-time' },
];

const CYCLES = ['One-time', 'Monthly', 'Quarterly', 'Yearly'];

const REMINDER_OPTIONS = [
  { id: '7d', label: '1 week before' },
  { id: '48h', label: '48 hours before' },
  { id: '1d', label: '1 day before' },
  { id: '0d', label: 'On the day' },
];

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function AddItemModal({
  visible,
  onClose,
  onSaved,
  editingItem = null,
}) {
  const { theme, isDark } = useTheme();
  const { addItem, updateItem, accountCurrency } = useItems();

  const isEditMode = Boolean(editingItem && editingItem.id);

  const [selectedCat, setSelectedCat] = useState(CATEGORIES[0]);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [selectedCurrency, setSelectedCurrency] = useState(accountCurrency || 'INR');
  const [cycle, setCycle] = useState('Monthly');
  const [nextDate, setNextDate] = useState(todayCivil());
  const [notes, setNotes] = useState('');
  const [remindMe, setRemindMe] = useState(true);
  const [selectedReminders, setSelectedReminders] = useState(['7d', '48h']);
  const [isSaving, setIsSaving] = useState(false);
  const [resolvedBrand, setResolvedBrand] = useState(EMPTY_BRAND);
  const [brandLoading, setBrandLoading] = useState(false);
  const lookupIdRef = useRef(0);

  const [successVisible, setSuccessVisible] = useState(false);
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [currencyPickerVisible, setCurrencyPickerVisible] = useState(false);
  const [categoryPickerVisible, setCategoryPickerVisible] = useState(false);
  const [cyclePickerVisible, setCyclePickerVisible] = useState(false);

  useEffect(() => {
    if (!visible) return;
    if (isEditMode) {
      const cat =
        CATEGORIES.find((c) => c.id === (editingItem.type || '').toLowerCase()) ||
        CATEGORIES[0];
      setSelectedCat(cat);
      setName(editingItem.title || editingItem.name || '');

      const curr = (
        editingItem.currency ||
        editingItem.details?.currency ||
        accountCurrency ||
        'INR'
      ).toUpperCase();
      setSelectedCurrency(curr);

      const minor =
        editingItem.price_minor ??
        editingItem.amount_minor ??
        editingItem.details?.price_minor ??
        editingItem.details?.amount_minor ??
        0;
      setPrice(minor > 0 ? String(toMajorUnits(minor, curr)) : '');

      const rawFreq =
        editingItem.frequency ||
        editingItem.billing_frequency ||
        editingItem.details?.billing_frequency ||
        'monthly';
      const freqMap = {
        one_time: 'One-time',
        monthly: 'Monthly',
        quarterly: 'Quarterly',
        yearly: 'Yearly',
      };
      setCycle(freqMap[rawFreq.toLowerCase()] || 'Monthly');

      const d =
        editingItem.next_payment_date ||
        editingItem.details?.next_payment_date ||
        editingItem.details?.due_date ||
        todayCivil();
      setNextDate(d);
      setNotes(editingItem.notes || '');
      if (editingItem.brand_domain || editingItem.brand_logo_url) {
        setResolvedBrand({
          brandName: editingItem.brand_name || null,
          brandDomain: editingItem.brand_domain || null,
          brandLogoUrl: editingItem.brand_logo_url || null,
          brandSource: editingItem.brand_source || 'directory',
        });
      } else {
        setResolvedBrand(resolveBrandSync(editingItem.title || editingItem.name || ''));
      }
    } else {
      setSelectedCat(CATEGORIES[0]);
      setName('');
      setPrice('');
      setSelectedCurrency(accountCurrency || 'INR');
      setCycle('Monthly');
      setNextDate(todayCivil());
      setNotes('');
      setRemindMe(true);
      setSelectedReminders(['7d', '48h']);
      setResolvedBrand(EMPTY_BRAND);
    }
    setBrandLoading(false);
    setIsSaving(false);
    setSuccessVisible(false);
  }, [visible, editingItem, accountCurrency, isEditMode]);

  // Debounced automatic service provider brand resolution as user types
  useEffect(() => {
    if (!visible) return;
    const trimmed = (name || '').trim();
    if (trimmed.length < 2) {
      setResolvedBrand(EMPTY_BRAND);
      setBrandLoading(false);
      return;
    }

    const syncHit = resolveBrandSync(trimmed);
    if (syncHit.brandDomain) {
      setResolvedBrand(syncHit);
      setBrandLoading(false);
      return;
    }

    const reqId = ++lookupIdRef.current;
    setBrandLoading(true);
    const timer = setTimeout(async () => {
      try {
        const result = await resolveBrand(trimmed);
        if (lookupIdRef.current === reqId) {
          setResolvedBrand(result || EMPTY_BRAND);
        }
      } finally {
        if (lookupIdRef.current === reqId) {
          setBrandLoading(false);
        }
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [name, visible]);

  const formattedNextDate = useMemo(() => {
    try {
      if (nextDate && /^\d{4}-\d{2}-\d{2}$/.test(nextDate)) {
        const { year, month, day } = parseCivilDate(nextDate);
        return `${day} ${SHORT_MONTHS[month - 1]} ${year}`;
      }
    } catch {
      // fallback
    }
    return nextDate || todayCivil();
  }, [nextDate]);

  const toggleReminderChip = (id) => {
    setSelectedReminders((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAttachReceipt = () => {
    Alert.alert(
      'Receipt & Policy Extraction',
      'Select a PDF, PNG, or JPG receipt in your device files to auto-fill item details, or fill in the fields manually below.',
      [{ text: 'OK' }]
    );
  };

  const handleSave = async () => {
    if (isSaving) return;
    if (!name.trim()) {
      Alert.alert('Missing Name', 'Please enter a name for this item.');
      return;
    }

    try {
      setIsSaving(true);
      const cleanedPrice = price ? price.replace(/[^0-9.]/g, '') : '';
      const freqVal = cycle ? cycle.toLowerCase().replace('-', '_') : 'monthly';

      const finalBrand =
        resolvedBrand?.brandDomain
          ? resolvedBrand
          : await resolveBrand(name.trim(), { skipApi: true });

      if (isEditMode && updateItem) {
        const parsedPrice = cleanedPrice ? parseFloat(cleanedPrice) : NaN;
        const priceMinor = !isNaN(parsedPrice) && parsedPrice > 0 ? Math.round(parsedPrice * 100) : null;
        const effectiveType = selectedCat.id === 'emi' ? 'bill' : selectedCat.id;
        const detailUpdates = {};
        if (effectiveType === 'subscription') {
          detailUpdates.price_minor = priceMinor;
          detailUpdates.currency = selectedCurrency;
          detailUpdates.billing_frequency = freqVal;
        } else if (effectiveType === 'bill') {
          detailUpdates.amount_minor = priceMinor;
          detailUpdates.currency = selectedCurrency;
        } else if (effectiveType === 'insurance') {
          detailUpdates.premium_amount_minor = priceMinor;
          detailUpdates.premium_currency = selectedCurrency;
        }

        await updateItem(
          editingItem.id,
          {
            title: name.trim(),
            category: effectiveType,
            notes: notes.trim() || null,
            brand_name: finalBrand.brandName,
            brand_domain: finalBrand.brandDomain,
            brand_logo_url: finalBrand.brandLogoUrl,
            brand_source: finalBrand.brandSource,
          },
          detailUpdates
        );
      } else {
        await addItem({
          type: selectedCat.id,
          title: name.trim(),
          price: cleanedPrice || null,
          currency: selectedCurrency,
          frequency: freqVal,
          nextPaymentDate: nextDate || todayCivil(),
          notes: notes.trim(),
          brand: finalBrand,
        });
      }

      setSuccessVisible(true);
    } catch (err) {
      setIsSaving(false);
      Alert.alert('Error', err.message || 'Failed to save item');
    }
  };

  const handleSuccessFinished = () => {
    setSuccessVisible(false);
    setIsSaving(false);
    if (onSaved) onSaved();
    if (onClose) onClose();
  };

  if (!visible) return null;

  const sheetBg = isDark ? '#111214' : '#F5F5F7';
  const cardBg = theme.surface;
  const cardBorder = theme.border;
  const currencySymbol = getCurrencySymbol(selectedCurrency);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={[styles.container, { backgroundColor: sheetBg }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Drag Handle */}
        <View style={styles.handleWrap}>
          <View style={[styles.dragHandle, { backgroundColor: isDark ? '#3A3C44' : '#CBD5E1' }]} />
        </View>

        {/* Sheet Top Bar */}
        <View style={styles.topBar}>
          <TouchableOpacity onPress={onClose} activeOpacity={0.7} style={styles.topAction}>
            <Text style={[styles.cancelText, { color: theme.textMuted }]}>Cancel</Text>
          </TouchableOpacity>

          <Text style={[styles.topTitle, { color: theme.text }]}>
            {isEditMode ? 'Edit item' : 'New item'}
          </Text>

          <TouchableOpacity
            onPress={handleSave}
            disabled={isSaving}
            activeOpacity={0.7}
            style={[styles.topAction, { alignItems: 'flex-end' }]}
          >
            <Text style={[styles.saveTopText, { color: theme.text, opacity: isSaving ? 0.5 : 1 }]}>
              Save
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* AI auto extract details */}
          {!isEditMode && (
            <>
              <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>
                AI auto extract details
              </Text>
              <TouchableOpacity
                style={[styles.extractCard, { backgroundColor: cardBg, borderColor: cardBorder }]}
                onPress={handleAttachReceipt}
                activeOpacity={0.8}
              >
                <View style={[styles.extractIconBox, { backgroundColor: isDark ? '#24262B' : '#ECEEF2' }]}>
                  <Ionicons name="share-outline" size={18} color={theme.text} />
                </View>
                <View style={styles.extractTextCol}>
                  <Text style={[styles.extractTitle, { color: theme.text }]}>
                    Attach receipt or policy
                  </Text>
                  <Text style={[styles.extractSubtitle, { color: theme.textMuted }]}>
                    PDF, PNG or JPG · details are read for you
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
              </TouchableOpacity>

              <View style={styles.orRow}>
                <View style={[styles.orLine, { backgroundColor: theme.divider }]} />
                <Text style={[styles.orText, { color: theme.textMuted }]}>or</Text>
                <View style={[styles.orLine, { backgroundColor: theme.divider }]} />
              </View>
            </>
          )}

          {/* Fill in manually */}
          <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>
            Fill in manually
          </Text>

          <View style={[styles.formCard, { backgroundColor: cardBg, borderColor: cardBorder }]}>
            {/* Row 1: Name + Live Brand Logo Preview */}
            <View style={styles.formRow}>
              <View style={styles.nameLabelWrap}>
                <BrandLogo
                  title={name || selectedCat.label}
                  type={selectedCat.id}
                  logoUrl={resolvedBrand.brandLogoUrl}
                  domain={resolvedBrand.brandDomain}
                  loading={brandLoading}
                  size={30}
                  borderRadius={8}
                />
                <View>
                  <Text style={[styles.rowLabel, { color: theme.text }]}>Name</Text>
                  {Boolean(resolvedBrand.brandDomain) && (
                    <Text style={[styles.brandHint, { color: theme.textMuted }]} numberOfLines={1}>
                      {resolvedBrand.brandName || resolvedBrand.brandDomain}
                    </Text>
                  )}
                </View>
              </View>
              <TextInput
                style={[styles.rowInput, { color: theme.text }]}
                value={name}
                onChangeText={setName}
                placeholder="e.g. Amazon Prime"
                placeholderTextColor={theme.textMuted}
                textAlign="right"
              />
            </View>

            {/* Row 2: Amount */}
            <View style={[styles.formRow, { borderTopWidth: 1, borderTopColor: theme.divider }]}>
              <Text style={[styles.rowLabel, { color: theme.text }]}>Amount</Text>
              <View style={styles.amountRight}>
                <TouchableOpacity
                  style={[styles.currencyPill, { backgroundColor: isDark ? '#24262B' : '#ECEEF2' }]}
                  onPress={() => setCurrencyPickerVisible(true)}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.currencySymbolText, { color: theme.text }]}>
                    {currencySymbol}
                  </Text>
                </TouchableOpacity>
                <TextInput
                  style={[styles.amountInput, { color: theme.text }]}
                  value={price}
                  onChangeText={setPrice}
                  placeholder="0.00"
                  placeholderTextColor={theme.textMuted}
                  keyboardType="decimal-pad"
                  textAlign="right"
                />
              </View>
            </View>

            {/* Row 3: Category */}
            <TouchableOpacity
              style={[styles.formRow, { borderTopWidth: 1, borderTopColor: theme.divider }]}
              onPress={() => setCategoryPickerVisible(true)}
              activeOpacity={0.75}
            >
              <Text style={[styles.rowLabel, { color: theme.text }]}>Category</Text>
              <View style={styles.rowValueWrap}>
                <Text style={[styles.rowValueText, { color: theme.textSecondary }]}>
                  {selectedCat.label}
                </Text>
                <Ionicons name="chevron-forward" size={15} color={theme.textMuted} />
              </View>
            </TouchableOpacity>

            {/* Row 4: Repeats */}
            <TouchableOpacity
              style={[styles.formRow, { borderTopWidth: 1, borderTopColor: theme.divider }]}
              onPress={() => setCyclePickerVisible(true)}
              activeOpacity={0.75}
            >
              <Text style={[styles.rowLabel, { color: theme.text }]}>Repeats</Text>
              <View style={styles.rowValueWrap}>
                <Text style={[styles.rowValueText, { color: theme.textSecondary }]}>
                  {cycle}
                </Text>
                <Ionicons name="chevron-forward" size={15} color={theme.textMuted} />
              </View>
            </TouchableOpacity>

            {/* Row 5: Next payment */}
            <TouchableOpacity
              style={[styles.formRow, { borderTopWidth: 1, borderTopColor: theme.divider }]}
              onPress={() => setDatePickerVisible(true)}
              activeOpacity={0.75}
            >
              <Text style={[styles.rowLabel, { color: theme.text }]}>Next payment</Text>
              <View style={styles.rowValueWrap}>
                <Text style={[styles.rowValueText, { color: theme.textSecondary }]}>
                  {formattedNextDate}
                </Text>
                <Ionicons name="chevron-forward" size={15} color={theme.textMuted} />
              </View>
            </TouchableOpacity>
          </View>

          {/* Reminders */}
          <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>Reminders</Text>
          <View style={[styles.remindersCard, { backgroundColor: cardBg, borderColor: cardBorder }]}>
            <View style={styles.remindHeaderRow}>
              <Text style={[styles.remindTitle, { color: theme.text }]}>Remind me</Text>
              <Switch
                value={remindMe}
                onValueChange={setRemindMe}
                trackColor={{ false: isDark ? '#2E3038' : '#CBD5E1', true: '#FF6B2C' }}
                thumbColor="#FFFFFF"
              />
            </View>

            {remindMe && (
              <View style={styles.chipsWrap}>
                {REMINDER_OPTIONS.map((opt) => {
                  const selected = selectedReminders.includes(opt.id);
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      style={[
                        styles.reminderChip,
                        selected
                          ? {
                              backgroundColor: isDark ? '#FFFFFF' : '#121316',
                              borderColor: isDark ? '#FFFFFF' : '#121316',
                            }
                          : {
                              backgroundColor: 'transparent',
                              borderColor: cardBorder,
                            },
                      ]}
                      onPress={() => toggleReminderChip(opt.id)}
                      activeOpacity={0.75}
                    >
                      <Text
                        style={[
                          styles.reminderChipText,
                          {
                            color: selected
                              ? isDark
                                ? '#121214'
                                : '#FFFFFF'
                              : theme.textMuted,
                            fontWeight: selected ? '600' : '500',
                          },
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>

          {/* Bottom Save Button */}
          <TouchableOpacity
            style={[
              styles.bottomSaveBtn,
              {
                backgroundColor: isDark ? '#1D1E23' : '#121316',
                borderColor: cardBorder,
                opacity: isSaving ? 0.6 : 1,
              },
            ]}
            onPress={handleSave}
            disabled={isSaving}
            activeOpacity={0.85}
          >
            <Text style={styles.bottomSaveText}>
              {isSaving ? 'Saving...' : isEditMode ? 'Save changes' : 'Save item'}
            </Text>
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>

        {/* Category Picker Sheet */}
        <Modal
          visible={categoryPickerVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setCategoryPickerVisible(false)}
        >
          <Pressable style={styles.pickerOverlay} onPress={() => setCategoryPickerVisible(false)}>
            <View style={[styles.pickerSheet, { backgroundColor: cardBg, borderColor: cardBorder }]}>
              <Text style={[styles.pickerTitle, { color: theme.text }]}>Category</Text>
              {CATEGORIES.map((cat, idx) => {
                const active = selectedCat.id === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
                      styles.pickerRow,
                      idx > 0 && { borderTopWidth: 1, borderTopColor: theme.divider },
                    ]}
                    onPress={() => {
                      setSelectedCat(cat);
                      if (!isEditMode) setCycle(cat.defaultCycle);
                      setCategoryPickerVisible(false);
                    }}
                  >
                    <Text style={[styles.pickerRowText, { color: active ? '#FF6B2C' : theme.text }]}>
                      {cat.label}
                    </Text>
                    {active && <Ionicons name="checkmark" size={18} color="#FF6B2C" />}
                  </TouchableOpacity>
                );
              })}
            </View>
          </Pressable>
        </Modal>

        {/* Repeats Picker Sheet */}
        <Modal
          visible={cyclePickerVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setCyclePickerVisible(false)}
        >
          <Pressable style={styles.pickerOverlay} onPress={() => setCyclePickerVisible(false)}>
            <View style={[styles.pickerSheet, { backgroundColor: cardBg, borderColor: cardBorder }]}>
              <Text style={[styles.pickerTitle, { color: theme.text }]}>Repeats</Text>
              {CYCLES.map((c, idx) => {
                const active = cycle === c;
                return (
                  <TouchableOpacity
                    key={c}
                    style={[
                      styles.pickerRow,
                      idx > 0 && { borderTopWidth: 1, borderTopColor: theme.divider },
                    ]}
                    onPress={() => {
                      setCycle(c);
                      setCyclePickerVisible(false);
                    }}
                  >
                    <Text style={[styles.pickerRowText, { color: active ? '#FF6B2C' : theme.text }]}>
                      {c}
                    </Text>
                    {active && <Ionicons name="checkmark" size={18} color="#FF6B2C" />}
                  </TouchableOpacity>
                );
              })}
            </View>
          </Pressable>
        </Modal>

        <CustomDatePickerModal
          visible={datePickerVisible}
          value={nextDate}
          isDark={isDark}
          title="Next payment"
          onConfirm={(d) => {
            setNextDate(d);
            setDatePickerVisible(false);
          }}
          onClose={() => setDatePickerVisible(false)}
        />

        <CurrencyPickerModal
          visible={currencyPickerVisible}
          selectedCurrency={selectedCurrency}
          isDark={isDark}
          onSelect={(c) => setSelectedCurrency(c)}
          onClose={() => setCurrencyPickerVisible(false)}
        />

        <SaveSuccessModal
          visible={successVisible}
          title={isEditMode ? 'Updated in DueQu' : 'Added to DueQu'}
          subtitle="We'll keep track of your upcoming dues."
          onComplete={handleSuccessFinished}
        />
      </KeyboardAvoidingView>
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
    paddingBottom: 4,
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
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  topAction: {
    minWidth: 64,
  },
  cancelText: {
    fontSize: 15.5,
    fontWeight: '400',
  },
  topTitle: {
    fontSize: 16.5,
    fontWeight: '700',
  },
  saveTopText: {
    fontSize: 15.5,
    fontWeight: '600',
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 8,
  },
  sectionEyebrow: {
    fontSize: 12.5,
    fontWeight: '500',
    marginBottom: 8,
    marginLeft: 2,
  },
  extractCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  extractIconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  extractTextCol: {
    flex: 1,
  },
  extractTitle: {
    fontSize: 14.5,
    fontWeight: '600',
    marginBottom: 2,
  },
  extractSubtitle: {
    fontSize: 12,
    fontWeight: '400',
  },
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 18,
  },
  orLine: {
    flex: 1,
    height: 1,
  },
  orText: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  formCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 20,
  },
  formRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  rowLabel: {
    fontSize: 15,
    fontWeight: '400',
  },
  nameLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandHint: {
    fontSize: 11,
    fontWeight: '500',
  },
  rowInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    marginLeft: 16,
    paddingVertical: 0,
  },
  amountRight: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    marginLeft: 16,
  },
  currencyPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  currencySymbolText: {
    fontSize: 14,
    fontWeight: '600',
  },
  amountInput: {
    minWidth: 80,
    fontSize: 15.5,
    fontWeight: '600',
    paddingVertical: 0,
  },
  rowValueWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rowValueText: {
    fontSize: 15,
    fontWeight: '500',
  },
  remindersCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    marginBottom: 22,
  },
  remindHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  remindTitle: {
    fontSize: 15,
    fontWeight: '500',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 14,
  },
  reminderChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 18,
    borderWidth: 1,
  },
  reminderChipText: {
    fontSize: 13,
  },
  bottomSaveBtn: {
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomSaveText: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '600',
  },
  pickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  pickerSheet: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    paddingTop: 14,
  },
  pickerTitle: {
    fontSize: 15,
    fontWeight: '700',
    paddingHorizontal: 18,
    paddingBottom: 10,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  pickerRowText: {
    fontSize: 15,
    fontWeight: '500',
  },
});
