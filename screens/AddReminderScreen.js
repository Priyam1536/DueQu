import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useReminders } from '../context/ReminderContext';
import { useItems } from '../context/ItemContext';
import { getCurrencySymbol } from '../utils/currencyRegistry';
import { todayCivil, addDays, parseCivilDate } from '../utils/scheduleCalculator';
import { parseDisplayDate } from '../utils/dateUtils';
import CustomDatePickerModal from '../components/CustomDatePickerModal';
import CurrencyPickerModal from '../components/CurrencyPickerModal';

const CATEGORIES = [
  { id: 'Bills', label: 'Bills', icon: 'receipt-outline', color: '#F59E0B' },
  { id: 'Subscriptions', label: 'Subscriptions', icon: 'repeat', color: '#10B981' },
  { id: 'Warranties', label: 'Warranties', icon: 'shield-outline', color: '#E96140' },
  { id: 'Insurance', label: 'Insurance', icon: 'shield-checkmark-outline', color: '#1658F4' },
  { id: 'EMI', label: 'Loans & EMI', icon: 'card-outline', color: '#EAB308' },
  { id: 'Other', label: 'Other Docs', icon: 'bookmark-outline', color: '#64748B' },
];

const SCHEDULES = [
  { value: 30, label: '30 days before' },
  { value: 7, label: '7 days before' },
  { value: 1, label: '1 day before' },
];

export default function AddReminderScreen({ onBack, onDone }) {
  const { theme, isDark } = useTheme();
  const { addReminder } = useReminders() || {};
  const { accountCurrency, addItem } = useItems() || {};

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Bills');
  const [amount, setAmount] = useState('');
  const [selectedCurrency, setSelectedCurrency] = useState(accountCurrency || 'INR');
  const [frequency, setFrequency] = useState('one_time');
  const [dateText, setDateText] = useState(todayCivil());
  const [notes, setNotes] = useState('');
  const [selectedDays, setSelectedDays] = useState([30, 7, 1]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [currencyPickerVisible, setCurrencyPickerVisible] = useState(false);

  useEffect(() => {
    if (accountCurrency) {
      setSelectedCurrency(accountCurrency);
    }
  }, [accountCurrency]);

  const formattedDateText = useMemo(() => {
    try {
      if (dateText && /^\d{4}-\d{2}-\d{2}$/.test(dateText)) {
        const { year, month, day } = parseCivilDate(dateText);
        const monthNames = [
          'January', 'February', 'March', 'April', 'May', 'June',
          'July', 'August', 'September', 'October', 'November', 'December',
        ];
        return `${day} ${monthNames[month - 1]} ${year}`;
      }
    } catch {
      // fallback
    }
    return dateText || todayCivil();
  }, [dateText]);

  const toggleSchedule = (val) => {
    setSelectedDays((prev) =>
      prev.includes(val) ? prev.filter((d) => d !== val) : [...prev, val].sort((a, b) => b - a)
    );
  };

  const handleDateChange = (val) => {
    // Keep digits and dashes
    const cleaned = val.replace(/[^0-9-]/g, '');
    setDateText(cleaned);
  };

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Missing Field', 'Please enter a name or description for this reminder.');
      return;
    }

    let normalizedDate = null;
    if (dateText.trim()) {
      // Validate or parse civil date
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateText.trim())) {
        normalizedDate = dateText.trim();
      } else {
        normalizedDate = parseDisplayDate(dateText.trim());
      }

      if (!normalizedDate) {
        Alert.alert('Invalid Date', 'Please enter a valid date in DD-MM-YYYY or YYYY-MM-DD format.');
        return;
      }
    }

    try {
      setIsSubmitting(true);
      if (addReminder) {
        addReminder({
          title: title.trim(),
          category,
          amount: amount.trim(),
          currency: selectedCurrency,
          dueDate: normalizedDate || todayCivil(),
          notes: notes.trim(),
          reminderDays: selectedDays,
        });
      }

      // Always save as an item in SQLite through ItemContext
      if (addItem) {
        const categoryMap = {
          Bills: 'bill',
          Subscriptions: 'subscription',
          Warranties: 'warranty',
          Insurance: 'insurance',
          EMI: 'emi',
          Other: 'document',
        };
        const itemType = categoryMap[category] || 'bill';
        await addItem({
          type: itemType,
          title: title.trim(),
          price: (amount && amount.trim()) ? amount.trim() : null,
          currency: selectedCurrency,
          frequency: frequency || (category === 'Subscriptions' ? 'monthly' : 'one_time'),
          nextPaymentDate: normalizedDate || todayCivil(),
          notes: notes.trim(),
        });
      }

      Alert.alert('Reminder Saved', 'LifeOS will notify you ahead of time.', [
        {
          text: 'Done',
          onPress: () => {
            if (onDone) onDone();
            else if (onBack) onBack();
          },
        },
      ]);
    } catch (err) {
      setIsSubmitting(false);
      Alert.alert('Error', err.message || 'Could not save reminder');
    }
  };

  const activeCategoryObj = CATEGORIES.find((c) => c.id === category) || CATEGORIES[0];

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Top Header with Back Button & Chromatic Title */}
      <View style={styles.header}>
        <TouchableOpacity
          style={[
            styles.backBtn,
            {
              backgroundColor: theme.surface,
              borderColor: isDark ? theme.border : '#121715',
            },
          ]}
          onPress={onBack}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={20} color={isDark ? '#FFFFFF' : '#121715'} />
        </TouchableOpacity>

        <View style={styles.headerTitleWrap}>
          <View style={styles.titleRow}>
            <Text style={[styles.headerTitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
              Add Reminder<Text style={{ color: '#1658F4' }}>.</Text>
            </Text>
            <View
              style={[
                styles.titleBadge,
                {
                  backgroundColor: isDark
                    ? 'rgba(217, 241, 93, 0.15)'
                    : 'rgba(217, 241, 93, 0.18)',
                  borderColor: isDark ? '#D9F15D' : '#121715',
                },
              ]}
            >
              <Text style={[styles.titleBadgeText, { color: isDark ? '#D9F15D' : '#121715' }]}>
                NOTICE
              </Text>
            </View>
          </View>
          <Text style={[styles.headerSubtitle, { color: isDark ? '#FFFFFF' : '#121715' }]}>
            Never miss a renewal, bill, or critical date
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Signature Brutalist Hero Card */}
        <LinearGradient
          colors={['#1F343B', '#131F23']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.heroNoticeCard,
            { borderColor: isDark ? '#2E4952' : '#121715' },
          ]}
        >
          <View style={styles.heroTopTagRow}>
            <View style={styles.heroNoticeBadge}>
              <View style={[styles.pulseDot, { backgroundColor: activeCategoryObj.color }]} />
              <Text style={styles.heroNoticeText}>
                {activeCategoryObj.label.toUpperCase()} ALERT
              </Text>
            </View>
            <View style={styles.heroCadencePill}>
              <Text style={styles.heroCadenceText}>{selectedDays.length} ALERTS ACTIVE</Text>
            </View>
          </View>

          <View style={styles.heroMainContent}>
            <View style={[styles.heroIconWrap, { backgroundColor: 'rgba(255, 255, 255, 0.12)' }]}>
              <Ionicons name={activeCategoryObj.icon} size={24} color="#D9F15D" />
            </View>
            <View style={styles.heroTextCol}>
              <Text style={styles.heroHeading}>Set Smart Notice.</Text>
              <Text style={styles.heroSubheading}>
                Automatic alerts ahead of expiration and due dates
              </Text>
            </View>
          </View>
        </LinearGradient>

        {/* Main Form Fields Container */}
        <View style={styles.formContainer}>
          {/* Reminder Title Input */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: isDark ? '#D9F15D' : '#121715' }]}>
              WHAT SHOULD WE REMIND YOU ABOUT? <Text style={{ color: '#E96140' }}>*</Text>
            </Text>
            <View
              style={[
                styles.textInputWrap,
                {
                  backgroundColor: theme.surface,
                  borderColor: isDark ? theme.border : '#121715',
                },
              ]}
            >
              <Ionicons name="notifications-outline" size={18} color={isDark ? '#D9F15D' : '#121715'} style={{ marginRight: 10 }} />
              <TextInput
                style={[styles.textInput, { color: isDark ? '#FFFFFF' : '#121715' }]}
                placeholder="e.g. Electric bill payment, Passport renewal"
                placeholderTextColor={isDark ? '#6A7874' : '#94A3B8'}
                value={title}
                onChangeText={setTitle}
              />
            </View>
          </View>

          {/* Category Selection */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: isDark ? '#D9F15D' : '#121715' }]}>
              CATEGORY
            </Text>
            <View style={styles.chipsRow}>
              {CATEGORIES.map((cat) => {
                const isSelected = category === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
                      styles.categoryChip,
                      {
                        backgroundColor: isSelected
                          ? isDark
                            ? '#D9F15D'
                            : '#121715'
                          : theme.surface,
                        borderColor: isSelected
                          ? isDark
                            ? '#D9F15D'
                            : '#121715'
                          : isDark
                          ? theme.border
                          : '#121715',
                      },
                    ]}
                    onPress={() => {
                      setCategory(cat.id);
                      if (cat.id === 'Subscriptions') setFrequency('monthly');
                      else if (cat.id === 'Insurance') setFrequency('yearly');
                      else if (cat.id === 'Bills' || cat.id === 'EMI') setFrequency('monthly');
                      else setFrequency('one_time');
                    }}
                    activeOpacity={0.7}
                  >
                    <Ionicons
                      name={cat.icon}
                      size={14}
                      color={
                        isSelected
                          ? isDark
                            ? '#121715'
                            : '#FFFFFF'
                          : cat.color
                      }
                      style={{ marginRight: 6 }}
                    />
                    <Text
                      style={[
                        styles.chipText,
                        {
                          color: isSelected
                            ? isDark
                              ? '#121715'
                              : '#FFFFFF'
                            : isDark
                            ? '#FFFFFF'
                            : '#121715',
                          fontWeight: '900',
                        },
                      ]}
                    >
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Expected Amount */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: isDark ? '#D9F15D' : '#121715' }]}>
              AMOUNT (OPTIONAL)
            </Text>
            <View
              style={[
                styles.textInputWrap,
                {
                  backgroundColor: theme.surface,
                  borderColor: isDark ? theme.border : '#121715',
                },
              ]}
            >
              <TouchableOpacity
                style={[styles.currencyBox, { backgroundColor: isDark ? 'rgba(217, 241, 93, 0.15)' : 'rgba(18, 23, 21, 0.08)' }]}
                onPress={() => setCurrencyPickerVisible(true)}
                activeOpacity={0.7}
                accessibilityLabel="Select currency"
              >
                <Text style={[styles.currencyPrefix, { color: isDark ? '#D9F15D' : '#121715' }]}>
                  {getCurrencySymbol(selectedCurrency)}
                </Text>
              </TouchableOpacity>
              <TextInput
                style={[styles.textInput, { color: isDark ? '#FFFFFF' : '#121715' }]}
                placeholder="0.00"
                placeholderTextColor={isDark ? '#6A7874' : '#94A3B8'}
                keyboardType="decimal-pad"
                value={amount}
                onChangeText={setAmount}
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

          {/* Recurrence / Frequency */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: isDark ? '#D9F15D' : '#121715' }]}>
              RECURRENCE
            </Text>
            <View style={styles.frequencyChipsRow}>
              {[
                { id: 'one_time', label: 'One-time' },
                { id: 'daily', label: 'Daily' },
                { id: 'weekly', label: 'Weekly' },
                { id: 'monthly', label: 'Monthly' },
                { id: 'yearly', label: 'Yearly' },
              ].map((f) => {
                const isSel = frequency === f.id;
                return (
                  <TouchableOpacity
                    key={f.id}
                    style={[
                      styles.frequencyChip,
                      isSel
                        ? [styles.frequencyChipActive, { backgroundColor: isDark ? '#D9F15D' : '#121715' }]
                        : { backgroundColor: theme.surface, borderColor: isDark ? theme.border : '#121715' },
                    ]}
                    onPress={() => setFrequency(f.id)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.frequencyChipText,
                        { color: isSel ? (isDark ? '#121715' : '#FFFFFF') : (isDark ? '#FFFFFF' : '#121715') },
                      ]}
                    >
                      {f.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Due Date - In-App Custom Calendar Modal */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: isDark ? '#D9F15D' : '#121715' }]}>
              DUE DATE
            </Text>
            <TouchableOpacity
              style={[
                styles.textInputWrap,
                {
                  backgroundColor: theme.surface,
                  borderColor: isDark ? theme.border : '#121715',
                },
              ]}
              onPress={() => setDatePickerVisible(true)}
              activeOpacity={0.7}
            >
              <Ionicons
                name="calendar-outline"
                size={18}
                color={isDark ? '#D9F15D' : '#121715'}
                style={{ marginRight: 8 }}
              />
              <Text style={[styles.pickerValueText, { flex: 1, color: isDark ? '#FFFFFF' : '#121715' }]}>
                {formattedDateText}
              </Text>
              <Ionicons name="chevron-down" size={16} color={isDark ? '#D9F15D' : '#121715'} />
            </TouchableOpacity>

            {/* Quick Date Presets */}
            <View style={styles.datePresetRow}>
              {[
                { label: 'Today', date: todayCivil() },
                { label: 'Tomorrow', date: addDays(todayCivil(), 1) },
                { label: '+7 Days', date: addDays(todayCivil(), 7) },
                { label: '+30 Days', date: addDays(todayCivil(), 30) },
              ].map((p) => {
                const isSelected = dateText === p.date;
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
                    onPress={() => setDateText(p.date)}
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

          {/* Notification Cadence Checkboxes */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: isDark ? '#D9F15D' : '#121715' }]}>
              NOTIFICATION CADENCE
            </Text>
            <View style={[styles.scheduleCard, { backgroundColor: theme.surface, borderColor: isDark ? theme.border : '#121715' }]}>
              {SCHEDULES.map((sch, idx) => {
                const checked = selectedDays.includes(sch.value);
                const isLast = idx === SCHEDULES.length - 1;
                return (
                  <TouchableOpacity
                    key={sch.value}
                    style={[
                      styles.scheduleRow,
                      !isLast && { borderBottomWidth: 1, borderBottomColor: isDark ? '#2E3531' : '#E8ECE9' },
                    ]}
                    onPress={() => toggleSchedule(sch.value)}
                    activeOpacity={0.7}
                  >
                    <View
                      style={[
                        styles.checkBox,
                        {
                          backgroundColor: checked
                            ? '#D9F15D'
                            : 'transparent',
                          borderColor: checked
                            ? isDark
                              ? '#D9F15D'
                              : '#121715'
                            : isDark
                            ? theme.border
                            : '#121715',
                        },
                      ]}
                    >
                      {checked && (
                        <Ionicons
                          name="checkmark"
                          size={14}
                          color="#121715"
                        />
                      )}
                    </View>
                    <Text
                      style={[
                        styles.scheduleLabel,
                        {
                          color: isDark ? '#FFFFFF' : '#121715',
                          fontWeight: checked ? '900' : '700',
                        },
                      ]}
                    >
                      {sch.label}
                    </Text>
                    <Ionicons
                      name="notifications-outline"
                      size={16}
                      color={checked ? (isDark ? '#D9F15D' : '#121715') : (isDark ? '#6A7874' : '#94A3B8')}
                    />
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Notes */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: isDark ? '#D9F15D' : '#121715' }]}>
              NOTES & DETAILS
            </Text>
            <View
              style={[
                styles.textInputWrap,
                styles.notesWrap,
                {
                  backgroundColor: theme.surface,
                  borderColor: isDark ? theme.border : '#121715',
                },
              ]}
            >
              <TextInput
                style={[styles.textInput, styles.notesInput, { color: isDark ? '#FFFFFF' : '#121715' }]}
                placeholder="Important account numbers, reference IDs or tips..."
                placeholderTextColor={isDark ? '#6A7874' : '#94A3B8'}
                multiline
                value={notes}
                onChangeText={setNotes}
              />
            </View>
          </View>

          {/* CTA Save Button - Signature Brutalist CTA */}
          <TouchableOpacity
            style={[
              styles.saveBtn,
              {
                backgroundColor: '#D9F15D',
                borderColor: isDark ? '#D9F15D' : '#121715',
              },
            ]}
            onPress={handleSave}
            activeOpacity={0.85}
            disabled={isSubmitting}
          >
            <Ionicons
              name="checkmark-sharp"
              size={20}
              color="#121715"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.saveBtnText}>
              {isSubmitting ? 'SAVING...' : 'SAVE REMINDER'}
            </Text>
            <Ionicons
              name="arrow-forward"
              size={18}
              color="#121715"
              style={{ marginLeft: 6 }}
            />
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Interactive Custom Date Picker Modal */}
      <CustomDatePickerModal
        visible={datePickerVisible}
        value={dateText}
        onConfirm={(d) => setDateText(d)}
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
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#121715',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  headerTitleWrap: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: -0.6,
  },
  titleBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1.5,
  },
  titleBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1,
  },
  headerSubtitle: {
    fontSize: 13,
    fontWeight: '900',
    marginTop: 2,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  heroNoticeCard: {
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
  heroNoticeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(217, 241, 93, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 6,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  heroNoticeText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
    color: '#D9F15D',
  },
  heroCadencePill: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  heroCadenceText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
    color: '#FFFFFF',
  },
  heroMainContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  heroIconWrap: {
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
  heroHeading: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.5,
    color: '#FFFFFF',
    marginBottom: 2,
  },
  heroSubheading: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.75)',
  },
  formContainer: {
    gap: 16,
  },
  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  textInputWrap: {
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
  currencyPrefix: {
    fontSize: 14,
    fontWeight: '900',
  },
  currencyCode: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
    marginLeft: 6,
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
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1.5,
  },
  chipText: {
    fontSize: 12,
    letterSpacing: 0.2,
  },
  scheduleCard: {
    borderRadius: 16,
    borderWidth: 2,
    overflow: 'hidden',
    shadowColor: '#121715',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  checkBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  scheduleLabel: {
    flex: 1,
    fontSize: 14,
  },
  notesWrap: {
    height: 'auto',
    minHeight: 74,
    alignItems: 'flex-start',
    paddingVertical: 10,
  },
  notesInput: {
    height: 54,
    textAlignVertical: 'top',
  },
  saveBtn: {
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
  saveBtnText: {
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
  pickerValueText: {
    fontSize: 15,
    fontWeight: '800',
  },
  frequencyChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  frequencyChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1.5,
  },
  frequencyChipActive: {
    borderColor: '#121715',
  },
  frequencyChipText: {
    fontSize: 12,
    fontWeight: '800',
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
