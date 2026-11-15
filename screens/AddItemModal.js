import React, { useState, useEffect, useMemo } from 'react';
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
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useItems } from '../context/ItemContext';
import { getCurrencySymbol } from '../utils/currencyRegistry';
import { todayCivil, addDays, parseCivilDate } from '../utils/scheduleCalculator';
import SaveSuccessModal from '../components/SaveSuccessModal';
import CustomDatePickerModal from '../components/CustomDatePickerModal';
import CurrencyPickerModal from '../components/CurrencyPickerModal';

const CATEGORIES = [
  {
    id: 'subscription',
    label: 'Subscription',
    icon: 'repeat',
    color: '#10B981',
    bgColor: 'rgba(16, 185, 129, 0.12)',
    note: 'Apps, memberships & streaming services',
    defaultCycle: 'Monthly',
    shape: 'circle',
  },
  {
    id: 'bill',
    label: 'Bill',
    icon: 'receipt-outline',
    color: '#F59E0B',
    bgColor: 'rgba(245, 158, 11, 0.12)',
    note: 'Utilities, rent, internet & electricity',
    defaultCycle: 'Monthly',
    shape: 'rounded',
  },
  {
    id: 'emi',
    label: 'EMI',
    icon: 'card-outline',
    color: '#EAB308',
    bgColor: 'rgba(234, 179, 8, 0.12)',
    note: 'Car loans, mortgages & instalments',
    defaultCycle: 'Monthly',
    shape: 'circle',
  },
  {
    id: 'warranty',
    label: 'Warranty',
    icon: 'shield-outline',
    color: '#E96140',
    bgColor: 'rgba(233, 97, 64, 0.12)',
    note: 'Tech devices, appliances & coverage',
    defaultCycle: 'One-time',
    shape: 'leaf',
  },
  {
    id: 'insurance',
    label: 'Insurance',
    icon: 'shield-checkmark-outline',
    color: '#1658F4',
    bgColor: 'rgba(22, 88, 244, 0.12)',
    note: 'Health, vehicle & property policies',
    defaultCycle: 'Yearly',
    shape: 'rounded',
  },
  {
    id: 'document',
    label: 'Document',
    icon: 'document-text-outline',
    color: '#64748B',
    bgColor: 'rgba(100, 116, 139, 0.12)',
    note: 'Passports, IDs, contracts & records',
    defaultCycle: 'One-time',
    shape: 'rounded',
  },
];

export default function AddItemModal({
  visible,
  onClose,
  onSaved,
}) {
  const { theme, isDark } = useTheme();
  const { addItem, accountCurrency } = useItems();

  const [step, setStep] = useState(1); // 1: Choose category, 2: Form
  const [selectedCat, setSelectedCat] = useState(CATEGORIES[0]);

  // Form Fields
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [selectedCurrency, setSelectedCurrency] = useState(accountCurrency || 'INR');
  const [cycle, setCycle] = useState('Monthly');
  const [nextDate, setNextDate] = useState(todayCivil());
  const [notes, setNotes] = useState('');
  const [smartReminders, setSmartReminders] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [successVisible, setSuccessVisible] = useState(false);
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [currencyPickerVisible, setCurrencyPickerVisible] = useState(false);

  // Sync selected currency with account default when available
  useEffect(() => {
    if (accountCurrency) {
      setSelectedCurrency(accountCurrency);
    }
  }, [accountCurrency]);

  const formattedNextDate = useMemo(() => {
    try {
      if (nextDate && /^\d{4}-\d{2}-\d{2}$/.test(nextDate)) {
        const { year, month, day } = parseCivilDate(nextDate);
        const monthNames = [
          'January', 'February', 'March', 'April', 'May', 'June',
          'July', 'August', 'September', 'October', 'November', 'December',
        ];
        return `${day} ${monthNames[month - 1]} ${year}`;
      }
    } catch {
      // fallback
    }
    return nextDate || todayCivil();
  }, [nextDate]);

  const resetForm = () => {
    setStep(1);
    setSelectedCat(CATEGORIES[0]);
    setName('');
    setPrice('');
    setSelectedCurrency(accountCurrency || 'INR');
    setCycle('Monthly');
    setNextDate(todayCivil());
    setNotes('');
    setSmartReminders(true);
    setIsSaving(false);
    setSuccessVisible(false);
    setDatePickerVisible(false);
    setCurrencyPickerVisible(false);
  };

  const handleSelectCategory = (cat) => {
    setSelectedCat(cat);
    setCycle(cat.defaultCycle);
    setStep(2);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Missing Field', 'Please enter a name for this item.');
      return;
    }

    try {
      setIsSaving(true);
      const cleanedPrice = price ? price.replace(/[^0-9.]/g, '') : '';
      await addItem({
        type: selectedCat.id,
        title: name.trim(),
        price: cleanedPrice || null,
        currency: selectedCurrency,
        frequency: cycle ? cycle.toLowerCase().replace('-', '_') : 'monthly',
        nextPaymentDate: nextDate || todayCivil(),
        notes: notes.trim(),
      });

      // Show animated success celebration
      setSuccessVisible(true);
    } catch (err) {
      setIsSaving(false);
      Alert.alert('Error', err.message || 'Failed to save item');
    }
  };

  const handleSuccessFinished = () => {
    resetForm();
    if (onSaved) onSaved();
    if (onClose) onClose();
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        {/* Navigation Bar */}
        <View style={styles.topBar}>
          <TouchableOpacity
            style={[
              styles.backBtn,
              {
                backgroundColor: theme.surface,
                borderColor: isDark ? theme.border : '#121715',
              },
            ]}
            onPress={() => (step === 2 ? setStep(1) : onClose())}
            activeOpacity={0.7}
          >
            <Ionicons name="chevron-back" size={20} color={isDark ? '#FFFFFF' : '#121715'} />
          </TouchableOpacity>

          <View style={styles.topBarCenter}>
            <View style={[styles.stepIndicatorPill, { backgroundColor: isDark ? 'rgba(217, 241, 93, 0.15)' : 'rgba(18, 23, 21, 0.06)', borderColor: isDark ? '#D9F15D' : '#121715' }]}>
              <Text style={[styles.stepIndicatorText, { color: isDark ? '#D9F15D' : '#121715' }]}>
                {step === 1 ? 'STEP 1 OF 2' : 'STEP 2 OF 2'}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.closeBtn,
              {
                backgroundColor: theme.surface,
                borderColor: isDark ? theme.border : '#121715',
              },
            ]}
            onPress={onClose}
            activeOpacity={0.7}
          >
            <Ionicons name="close" size={18} color={isDark ? '#FFFFFF' : '#121715'} />
          </TouchableOpacity>
        </View>

        {step === 1 ? (
          /* STEP 1: Give it a home. */
          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            <View style={styles.introBlock}>
              <View style={[styles.eyebrowChip, { backgroundColor: isDark ? '#1C2622' : '#FFFFFF', borderColor: isDark ? '#2E3D36' : '#121715' }]}>
                <Text style={[styles.introEyebrow, { color: isDark ? '#D9F15D' : '#121715' }]}>
                  WHAT ARE WE ORGANISING?
                </Text>
              </View>
              <Text style={[styles.introHeadline, { color: isDark ? '#FFFFFF' : '#121715' }]}>
                Give it a home<Text style={{ color: '#1658F4' }}>.</Text>
              </Text>
              <Text style={[styles.introSubtitle, { color: isDark ? '#C7D6D3' : '#22312D' }]}>
                Choose a category to set up notifications, schedules, and active coverage.
              </Text>
            </View>

            {/* Category Cards - Modern Brutalist Cards */}
            <View style={styles.categoryList}>
              {CATEGORIES.map((cat) => {
                const shapeStyle =
                  cat.shape === 'circle'
                    ? { borderRadius: 21 }
                    : cat.shape === 'leaf'
                    ? {
                        borderTopLeftRadius: 14,
                        borderBottomRightRadius: 14,
                        borderTopRightRadius: 4,
                        borderBottomLeftRadius: 4,
                      }
                    : { borderRadius: 12 };

                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
                      styles.catCard,
                      {
                        backgroundColor: theme.surface,
                        borderColor: isDark ? theme.border : '#121715',
                      },
                    ]}
                    onPress={() => handleSelectCategory(cat)}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.catIconWrap, { backgroundColor: cat.bgColor }, shapeStyle]}>
                      <Ionicons name={cat.icon} size={20} color={cat.color} />
                    </View>
                    <View style={styles.catTextCol}>
                      <Text style={[styles.catLabel, { color: isDark ? '#FFFFFF' : '#121715' }]}>
                        {cat.label}
                      </Text>
                      <Text style={[styles.catNote, { color: isDark ? '#C7D6D3' : '#23322E' }]}>
                        {cat.note}
                      </Text>
                    </View>
                    <View style={[styles.catChevronBox, { backgroundColor: isDark ? 'rgba(217, 241, 93, 0.12)' : 'rgba(18, 23, 21, 0.05)', borderColor: isDark ? '#D9F15D' : '#121715' }]}>
                      <Ionicons name="chevron-forward" size={16} color={isDark ? '#D9F15D' : '#121715'} />
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Scan a Document Banner - Brutalist */}
            <View style={[styles.scanCard, { backgroundColor: isDark ? '#1C2420' : '#FFFDF2', borderColor: isDark ? '#2E3531' : '#121715' }]}>
              <View style={[styles.scanIconWrap, { backgroundColor: '#F59E0B' }]}>
                <Ionicons name="camera-outline" size={20} color="#121715" />
              </View>
              <View style={styles.scanTextCol}>
                <Text style={[styles.scanTitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
                  Scan a document
                </Text>
                <Text style={[styles.scanSubtitle, { color: isDark ? '#C7D6D3' : '#22312D' }]}>
                  We’ll extract prices, renewal dates & provider details
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.scanBtn, { backgroundColor: '#121715', borderColor: '#121715' }]}
                onPress={() => Alert.alert('Document Scanner', 'Point your camera at a receipt or contract.')}
                activeOpacity={0.8}
              >
                <Text style={styles.scanBtnText}>Scan</Text>
              </TouchableOpacity>
            </View>

            <View style={{ height: 40 }} />
          </ScrollView>
        ) : (
          /* STEP 2: Let's add the essentials. */
          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {/* Enhanced Hero Card - Brutalist Signature Dark Gradient */}
            <LinearGradient
              colors={['#1F343B', '#131F23']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[
                styles.formHeroCard,
                { borderColor: isDark ? '#2E4952' : '#121715' },
              ]}
            >
              <View style={styles.heroTopTagRow}>
                <View style={styles.heroPillBadge}>
                  <View style={[styles.heroPulseDot, { backgroundColor: selectedCat.color }]} />
                  <Text style={styles.heroSubTag}>
                    {selectedCat.label.toUpperCase()} VAULT
                  </Text>
                </View>
                <View style={styles.heroCycleChip}>
                  <Text style={styles.heroCycleChipText}>{cycle.toUpperCase()}</Text>
                </View>
              </View>

              <View style={styles.heroMainRow}>
                <View style={[styles.heroIconBox, { backgroundColor: selectedCat.bgColor }]}>
                  <Ionicons name={selectedCat.icon} size={24} color={selectedCat.color} />
                </View>
                <View style={styles.heroTextCol}>
                  <Text style={styles.heroTitle}>
                    Let’s add the essentials.
                  </Text>
                  <Text style={styles.heroSubtitle}>
                    Configure name, billing frequency & dates
                  </Text>
                </View>
              </View>
            </LinearGradient>

            {/* Input Form Fields with Solid Brutalist Containers */}
            <View style={styles.formContainer}>
              {/* Name */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: isDark ? '#D9F15D' : '#121715' }]}>
                  ITEM NAME <Text style={{ color: '#E96140' }}>*</Text>
                </Text>
                <View style={[styles.inputBox, { backgroundColor: theme.surface, borderColor: isDark ? theme.border : '#121715' }]}>
                  <Ionicons name="create-outline" size={18} color={isDark ? '#D9F15D' : '#121715'} style={styles.inputPrefixIcon} />
                  <TextInput
                    style={[styles.textInput, { color: isDark ? '#FFFFFF' : '#121715' }]}
                    placeholder={selectedCat.id === 'subscription' ? 'e.g. Netflix, Spotify' : 'e.g. Electricity, Home Insurance'}
                    placeholderTextColor={isDark ? '#6A7874' : '#94A3B8'}
                    value={name}
                    onChangeText={setName}
                  />
                </View>
              </View>

              {/* Price / Amount */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: isDark ? '#D9F15D' : '#121715' }]}>
                  PRICE / AMOUNT <Text style={{ color: '#E96140' }}>*</Text>
                </Text>
                <View style={[styles.inputBox, { backgroundColor: theme.surface, borderColor: isDark ? theme.border : '#121715' }]}>
                  <TouchableOpacity
                    style={[styles.currencyBox, { backgroundColor: isDark ? 'rgba(217, 241, 93, 0.15)' : 'rgba(18, 23, 21, 0.08)' }]}
                    onPress={() => setCurrencyPickerVisible(true)}
                    activeOpacity={0.7}
                    accessibilityLabel="Select currency"
                  >
                    <Text style={[styles.currencySymbol, { color: isDark ? '#D9F15D' : '#121715' }]}>
                      {getCurrencySymbol(selectedCurrency)}
                    </Text>
                  </TouchableOpacity>
                  <TextInput
                    style={[styles.textInput, { color: isDark ? '#FFFFFF' : '#121715' }]}
                    placeholder="0.00"
                    placeholderTextColor={isDark ? '#6A7874' : '#94A3B8'}
                    keyboardType="decimal-pad"
                    value={price}
                    onChangeText={setPrice}
                  />
                  <TouchableOpacity
                    style={[styles.currencyTogglePill, { backgroundColor: isDark ? '#1C2622' : '#EEF0EC', borderColor: isDark ? '#2E3D36' : '#121715' }]}
                    onPress={() => setCurrencyPickerVisible(true)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.currencyCode, { color: isDark ? '#D9F15D' : '#121715' }]}>
                      {selectedCurrency} ▾
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Billing Cycle / Recurrence */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: isDark ? '#D9F15D' : '#121715' }]}>
                  RECURRENCE / BILLING CYCLE <Text style={{ color: '#E96140' }}>*</Text>
                </Text>
                <View style={styles.cycleChipsRow}>
                  {['One-time', 'Daily', 'Weekly', 'Monthly', 'Yearly'].map((c) => {
                    const isSel = cycle.toLowerCase().replace('-', '_') === c.toLowerCase().replace('-', '_');
                    return (
                      <TouchableOpacity
                        key={c}
                        style={[
                          styles.cycleChip,
                          isSel
                            ? [styles.cycleChipActive, { backgroundColor: isDark ? '#D9F15D' : '#121715' }]
                            : { backgroundColor: theme.surface, borderColor: isDark ? theme.border : '#121715' },
                        ]}
                        onPress={() => setCycle(c)}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.cycleChipText,
                            { color: isSel ? (isDark ? '#121715' : '#FFFFFF') : (isDark ? '#FFFFFF' : '#121715') },
                          ]}
                        >
                          {c}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Next Payment Date - In-App Custom Calendar Modal Picker */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: isDark ? '#D9F15D' : '#121715' }]}>
                  NEXT PAYMENT DATE
                </Text>
                <TouchableOpacity
                  style={[styles.inputBox, { backgroundColor: theme.surface, borderColor: isDark ? theme.border : '#121715' }]}
                  onPress={() => setDatePickerVisible(true)}
                  activeOpacity={0.7}
                >
                  <Ionicons name="calendar-outline" size={18} color={isDark ? '#D9F15D' : '#121715'} style={styles.inputPrefixIcon} />
                  <Text style={[styles.pickerValue, { flex: 1, color: isDark ? '#FFFFFF' : '#121715' }]}>
                    {formattedNextDate}
                  </Text>
                  <Ionicons name="chevron-down" size={16} color={isDark ? '#D9F15D' : '#121715'} />
                </TouchableOpacity>
                {/* Date Quick Presets */}
                <View style={styles.datePresetRow}>
                  {[
                    { label: 'Today', date: todayCivil() },
                    { label: 'Tomorrow', date: addDays(todayCivil(), 1) },
                    { label: '+7 Days', date: addDays(todayCivil(), 7) },
                    { label: '+30 Days', date: addDays(todayCivil(), 30) },
                  ].map((p) => {
                    const isSelected = nextDate === p.date;
                    return (
                      <TouchableOpacity
                        key={p.label}
                        style={[
                          styles.datePresetChip,
                          {
                            backgroundColor: isSelected
                              ? (isDark ? '#D9F15D' : '#121715')
                              : theme.surface,
                            borderColor: isSelected
                              ? (isDark ? '#D9F15D' : '#121715')
                              : isDark ? theme.border : '#121715',
                          },
                        ]}
                        onPress={() => setNextDate(p.date)}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.datePresetText,
                            {
                              color: isSelected
                                ? (isDark ? '#121715' : '#FFFFFF')
                                : (isDark ? '#FFFFFF' : '#121715'),
                            },
                          ]}
                        >
                          {p.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Notes */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: isDark ? '#D9F15D' : '#121715' }]}>
                  NOTES & IDENTIFIERS
                </Text>
                <View style={[styles.inputBox, styles.notesBox, { backgroundColor: theme.surface, borderColor: isDark ? theme.border : '#121715' }]}>
                  <TextInput
                    style={[styles.textInput, styles.notesInput, { color: isDark ? '#FFFFFF' : '#121715' }]}
                    placeholder="Account number, renewal terms, cancel URL…"
                    placeholderTextColor={isDark ? '#6A7874' : '#94A3B8'}
                    multiline
                    value={notes}
                    onChangeText={setNotes}
                  />
                </View>
              </View>

              {/* Add Attachment Brutalist Box */}
              <TouchableOpacity
                style={[styles.uploadBox, { backgroundColor: theme.surface, borderColor: isDark ? theme.border : '#121715' }]}
                onPress={() => Alert.alert('Attachment', 'Select receipt, PDF, or invoice image.')}
                activeOpacity={0.7}
              >
                <View style={[styles.uploadIconCircle, { backgroundColor: isDark ? 'rgba(217, 241, 93, 0.15)' : 'rgba(18, 23, 21, 0.08)' }]}>
                  <Ionicons name="attach" size={20} color={isDark ? '#D9F15D' : '#121715'} />
                </View>
                <View style={styles.uploadTextCol}>
                  <Text style={[styles.uploadTitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
                    Attach Receipt or Policy
                  </Text>
                  <Text style={[styles.uploadSubtitle, { color: isDark ? '#C7D6D3' : '#23322E' }]}>
                    PDF, PNG, JPG (Encrypted locally)
                  </Text>
                </View>
                <Ionicons name="cloud-upload-outline" size={20} color={isDark ? '#D9F15D' : '#121715'} />
              </TouchableOpacity>

              {/* Smart Reminders Brutalist Card */}
              <View style={[styles.reminderCard, { backgroundColor: theme.surface, borderColor: isDark ? theme.border : '#121715' }]}>
                <View style={[styles.reminderIconCircle, { backgroundColor: isDark ? 'rgba(217, 241, 93, 0.15)' : 'rgba(16, 185, 129, 0.12)' }]}>
                  <Ionicons name="notifications" size={20} color={isDark ? '#D9F15D' : '#10B981'} />
                </View>
                <View style={styles.reminderTextCol}>
                  <Text style={[styles.reminderTitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
                    Smart Auto-Reminders
                  </Text>
                  <Text style={[styles.reminderSubtitle, { color: isDark ? '#C7D6D3' : '#23322E' }]}>
                    LifeOS alerts you 48 hours and 1 week ahead
                  </Text>
                </View>
                <Switch
                  value={smartReminders}
                  onValueChange={setSmartReminders}
                  trackColor={{ false: theme.line, true: '#10B981' }}
                  thumbColor="#FFFFFF"
                />
              </View>

              {/* Signature Brutalist Save Button */}
              <TouchableOpacity
                style={[styles.saveButton, { backgroundColor: '#D9F15D', borderColor: isDark ? '#D9F15D' : '#121715' }]}
                onPress={handleSave}
                disabled={isSaving}
                activeOpacity={0.85}
              >
                <Ionicons name="checkmark-sharp" size={20} color="#121715" style={{ marginRight: 6 }} />
                <Text style={styles.saveButtonText}>
                  {isSaving ? 'SAVING...' : `SAVE ${selectedCat.label.toUpperCase()}`}
                </Text>
                <Ionicons name="arrow-forward" size={18} color="#121715" style={{ marginLeft: 6 }} />
              </TouchableOpacity>
            </View>

            <View style={{ height: 40 }} />
          </ScrollView>
        )}
      </View>

      {/* Interactive Custom Date Picker Modal */}
      <CustomDatePickerModal
        visible={datePickerVisible}
        value={nextDate}
        onConfirm={(d) => setNextDate(d)}
        onClose={() => setDatePickerVisible(false)}
        isDark={isDark}
      />

      {/* Multi-Currency Selector Modal */}
      <CurrencyPickerModal
        visible={currencyPickerVisible}
        selectedCurrency={selectedCurrency}
        onSelect={(c) => setSelectedCurrency(c)}
        onClose={() => setCurrencyPickerVisible(false)}
        isDark={isDark}
      />

      {/* Save Success Celebration Overlay */}
      <SaveSuccessModal
        visible={successVisible}
        title="Added to your LifeOS"
        subtitle="We’ll keep an eye on it."
        onComplete={handleSuccessFinished}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarCenter: {
    alignItems: 'center',
  },
  stepIndicatorPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  stepIndicatorText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  introBlock: {
    marginBottom: 20,
  },
  eyebrowChip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1.5,
    marginBottom: 8,
  },
  introEyebrow: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  introHeadline: {
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: -0.8,
    marginBottom: 6,
  },
  introSubtitle: {
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 20,
  },
  categoryList: {
    gap: 10,
  },
  catCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 18,
    borderWidth: 2,
    shadowColor: '#121715',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  catIconWrap: {
    width: 44,
    height: 44,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  catTextCol: {
    flex: 1,
  },
  catLabel: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: -0.2,
    marginBottom: 2,
  },
  catNote: {
    fontSize: 12,
    fontWeight: '800',
  },
  catChevronBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 18,
    borderWidth: 2,
    marginTop: 18,
    gap: 12,
    shadowColor: '#121715',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  scanIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanTextCol: {
    flex: 1,
  },
  scanTitle: {
    fontSize: 15,
    fontWeight: '900',
  },
  scanSubtitle: {
    fontSize: 12,
    fontWeight: '800',
    marginTop: 2,
  },
  scanBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1.5,
  },
  scanBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  formHeroCard: {
    borderRadius: 22,
    borderWidth: 2,
    padding: 18,
    marginBottom: 20,
    shadowColor: '#121715',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 14,
    elevation: 5,
  },
  heroTopTagRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  heroPillBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(217, 241, 93, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 6,
  },
  heroPulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  heroSubTag: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
    color: '#D9F15D',
  },
  heroCycleChip: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  heroCycleChipText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
    color: '#FFFFFF',
  },
  heroMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  heroIconBox: {
    width: 50,
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTextCol: {
    flex: 1,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.5,
    color: '#FFFFFF',
    marginBottom: 2,
  },
  heroSubtitle: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.75)',
  },
  formContainer: {
    gap: 16,
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  inputBox: {
    height: 52,
    borderRadius: 14,
    borderWidth: 2,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#121715',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  inputPrefixIcon: {
    marginRight: 10,
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    paddingVertical: 0,
  },
  currencyBox: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginRight: 10,
  },
  currencySymbol: {
    fontSize: 14,
    fontWeight: '900',
  },
  currencyCode: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
    marginLeft: 6,
  },
  cycleChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  cycleChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1.5,
  },
  cycleChipActive: {
    borderColor: '#121715',
  },
  cycleChipText: {
    fontSize: 12,
    fontWeight: '800',
  },
  pickerValue: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
  },
  chipPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  chipPillText: {
    fontSize: 10,
    fontWeight: '900',
  },
  dateBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  dateBadgeText: {
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  notesBox: {
    height: 'auto',
    minHeight: 74,
    alignItems: 'flex-start',
    paddingVertical: 10,
  },
  notesInput: {
    height: 54,
    textAlignVertical: 'top',
  },
  uploadBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 2,
    padding: 14,
    gap: 12,
    marginVertical: 4,
    shadowColor: '#121715',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  uploadIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadTextCol: {
    flex: 1,
  },
  uploadTitle: {
    fontSize: 14,
    fontWeight: '900',
    marginBottom: 2,
  },
  uploadSubtitle: {
    fontSize: 11,
    fontWeight: '800',
  },
  reminderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 2,
    gap: 12,
    marginVertical: 4,
    shadowColor: '#121715',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  reminderIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reminderTextCol: {
    flex: 1,
  },
  reminderTitle: {
    fontSize: 14,
    fontWeight: '900',
    marginBottom: 2,
  },
  reminderSubtitle: {
    fontSize: 11,
    fontWeight: '800',
  },
  saveButton: {
    height: 56,
    borderRadius: 16,
    borderWidth: 2.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    shadowColor: '#121715',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 6,
  },
  saveButtonText: {
    color: '#121715',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 1,
  },
  currencyTogglePill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    marginLeft: 6,
  },
  datePresetRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
    flexWrap: 'wrap',
  },
  datePresetChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1.5,
  },
  datePresetText: {
    fontSize: 11,
    fontWeight: '800',
  },
});
