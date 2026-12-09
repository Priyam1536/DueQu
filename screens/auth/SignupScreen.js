import React, { useState, useMemo } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import Svg, {
  Defs,
  LinearGradient as SvgLinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";
import {
  signUpWithEmail,
  signInWithGoogle,
  signInWithApple,
} from "../../services/authService";
import { authTokens } from "../../theme/authTokens";
import { DEFAULT_COUNTRY, searchCountries } from "../../utils/countryData";
import { validateEmail } from "../../utils/emailValidator";
import { useAuth } from "../../context/AuthContext";

const { width } = Dimensions.get("window");
const GOOGLE_ICON = require("../../assets/google.png");

export default function SignupScreen({ onLogin, onSuccess, onBack }) {
  const insets = useSafeAreaInsets();
  const { commitAuthenticatedSession } = useAuth() || {};
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState(DEFAULT_COUNTRY);
  const [countryModalVisible, setCountryModalVisible] = useState(false);
  const [countrySearch, setCountrySearch] = useState("");
  const [agreedToTerms, setAgreedToTerms] = useState(true);
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState(null);
  const [focusedField, setFocusedField] = useState(null);

  // Filtered countries for modal
  const filteredCountries = useMemo(
    () => searchCountries(countrySearch),
    [countrySearch]
  );

  // Standards-compliant RFC 5321/5322 & IANA TLD email format check
  const emailValidation = useMemo(() => validateEmail(email), [email]);
  const isValidEmail = emailValidation.isValid;

  /* =====================================================
     PASSWORD STRENGTH CALCULATION (Dynamic from user input)
     Never defaults to Strong; strictly follows user input.
  ===================================================== */
  const calculateStrength = () => {
    if (!password || password.length === 0) {
      return { score: 0, label: "" };
    }
    let score = 0;
    if (password.length >= 6) score++;
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password) || password.length >= 10) score++;

    let label = "Weak";
    if (score === 2) label = "Fair";
    if (score === 3) label = "Good";
    if (score === 4) label = "Strong";

    return { score, label };
  };

  const { score, label } = calculateStrength();
  const strengthColors = authTokens.colors.strengthSegments;

  /* =====================================================
     EMAIL SIGN UP (Supabase Integration)
  ===================================================== */
  const handleSignUp = async () => {
    if (loading) return;

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName) {
      Alert.alert("Name required", "Please enter your full name.");
      return;
    }

    const emailCheck = validateEmail(cleanEmail);
    if (!emailCheck.isValid) {
      Alert.alert("Invalid Email", emailCheck.reason || "Please enter a valid email address.");
      return;
    }

    if (!password || password.length < 6) {
      Alert.alert(
        "Password too short",
        "Password must be at least 6 characters long."
      );
      return;
    }

    if (!agreedToTerms) {
      Alert.alert(
        "Terms & Privacy Policy",
        "Please agree to the Terms & Privacy Policy to create your account."
      );
      return;
    }

    try {
      setLoading(true);
      const authResult = await signUpWithEmail({
        name: cleanName,
        email: cleanEmail,
        password,
        country: selectedCountry.name,
        countryCode: selectedCountry.code,
        currency: selectedCountry.currency,
      });

      if (authResult?.session && authResult?.user) {
        const committed = commitAuthenticatedSession
          ? await commitAuthenticatedSession(authResult.session)
          : false;
        if (!committed) {
          Alert.alert("Session error", "Could not establish a valid session. Please sign in.");
          onLogin?.();
          return;
        }

        await AsyncStorage.setItem('@lifeos_default_currency', selectedCountry.currency);
        await AsyncStorage.setItem('@lifeos_default_region', selectedCountry.code);

        Alert.alert(
          "Account created!",
          `Welcome to LifeOS! Country set to ${selectedCountry.name} (${selectedCountry.currency} ${selectedCountry.symbol}).`,
          [{ text: "Continue", onPress: () => onSuccess?.() }]
        );
      } else {
        await AsyncStorage.setItem('@lifeos_default_currency', selectedCountry.currency);
        await AsyncStorage.setItem('@lifeos_default_region', selectedCountry.code);

        Alert.alert(
          "Verify your email",
          `We sent a confirmation link to ${cleanEmail}. Please confirm your email, then sign in.`,
          [{ text: "Go to Sign In", onPress: () => onLogin?.() }]
        );
      }
    } catch (error) {
      console.error("Sign up error:", error);
      Alert.alert(
        "Couldn't create account",
        error?.message || "Please check your details and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  /* =====================================================
     GOOGLE SIGN IN
  ===================================================== */
  const handleGoogle = async () => {
    if (socialLoading) return;
    try {
      setSocialLoading("google");
      const sessionData = await signInWithGoogle();
      if (!sessionData?.session) {
        return;
      }
      const committed = commitAuthenticatedSession
        ? await commitAuthenticatedSession(sessionData.session)
        : false;
      if (!committed) {
        Alert.alert("Session error", "Could not establish a valid Google session. Please try again.");
        return;
      }
      onSuccess?.();
    } catch (error) {
      console.error("Google sign in error:", error);
      Alert.alert(
        "Google sign in failed",
        error?.message || "Please check provider configuration and try again."
      );
    } finally {
      setSocialLoading(null);
    }
  };

  /* =====================================================
     APPLE SIGN IN
  ===================================================== */
  const handleApple = async () => {
    if (socialLoading) return;
    try {
      setSocialLoading("apple");
      const sessionData = await signInWithApple();
      if (!sessionData?.session) {
        return;
      }
      const committed = commitAuthenticatedSession
        ? await commitAuthenticatedSession(sessionData.session)
        : false;
      if (!committed) {
        Alert.alert("Session error", "Could not establish a valid Apple session. Please try again.");
        return;
      }
      onSuccess?.();
    } catch (error) {
      console.error("Apple sign in error:", error);
      Alert.alert(
        "Apple sign in failed",
        error?.message || "Please check provider configuration and try again."
      );
    } finally {
      setSocialLoading(null);
    }
  };

  const handleHelp = () => {
    Alert.alert(
      "LifeOS Support",
      "Need assistance creating your account? Contact support at help@lifeos.app"
    );
  };

  return (
    <View style={styles.container}>
      {/* High-contrast dark status bar icons */}
      <StatusBar style="dark" backgroundColor="transparent" translucent />

      {/* Atmospheric Dual-Tone SVG Background matching Figma reference */}
      <Svg
        pointerEvents="none"
        width="100%"
        height="100%"
        style={StyleSheet.absoluteFill}
        viewBox="0 0 390 844"
        preserveAspectRatio="xMidYMid slice"
      >
        <Defs>
          {/* Base Surface Gradient ending at soft lilac-pink #f2d9f8 for seamless color blending */}
          <SvgLinearGradient id="signupBase" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#eef5fa" />
            <Stop offset="0.46" stopColor="#ffffff" />
            <Stop offset="0.7" stopColor="#fffbff" />
            <Stop offset="1" stopColor="#f2d9f8" />
          </SvgLinearGradient>

          {/* Upper Deep Slate Teal Treatment extending to subtitle region */}
          <RadialGradient id="signupTopRight" cx="88%" cy="13%" rx="36%" ry="31%">
            <Stop offset="0" stopColor="#183b43" stopOpacity={0.16} />
            <Stop offset="1" stopColor="#183b43" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="signupTopLeft" cx="23%" cy="6%" rx="34%" ry="29%">
            <Stop offset="0" stopColor="#234d57" stopOpacity={0.18} />
            <Stop offset="1" stopColor="#234d57" stopOpacity={0} />
          </RadialGradient>

          {/* Bottom Atmosphere: Pure Soft Pastel Pink spanning from Left to Right */}
          <RadialGradient id="signupBottomLeft" cx="26%" cy="90%" rx="52%" ry="36%">
            <Stop offset="0" stopColor="#f59aef" stopOpacity={0.42} />
            <Stop offset="0.7" stopColor="#f59aef" stopOpacity={0.18} />
            <Stop offset="1" stopColor="#f59aef" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="signupBottomRight" cx="78%" cy="92%" rx="52%" ry="36%">
            <Stop offset="0" stopColor="#f59aef" stopOpacity={0.40} />
            <Stop offset="0.7" stopColor="#f59aef" stopOpacity={0.18} />
            <Stop offset="1" stopColor="#f59aef" stopOpacity={0} />
          </RadialGradient>
        </Defs>

        <Rect width="100%" height="100%" fill="url(#signupBase)" />
        <Rect width="100%" height="100%" fill="url(#signupTopRight)" />
        <Rect width="100%" height="100%" fill="url(#signupTopLeft)" />
        <Rect width="100%" height="100%" fill="url(#signupBottomLeft)" />
        <Rect width="100%" height="100%" fill="url(#signupBottomRight)" />
      </Svg>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: Math.max(insets.top, 20) + 4,
              paddingBottom: Math.max(insets.bottom, 28) + 24,
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Top Header: Circular Back, Centered Title, Circular Help */}
          <View style={styles.topBar}>
            <Pressable
              style={({ pressed }) => [
                styles.navCircleBtn,
                { opacity: pressed ? 0.75 : 1 },
              ]}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              onPress={onBack || onLogin}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Ionicons name="arrow-back" size={20} color="#0B1425" />
            </Pressable>

            <Text style={styles.topBarTitle}>Sign up</Text>

            <Pressable
              style={({ pressed }) => [
                styles.navCircleBtn,
                { opacity: pressed ? 0.75 : 1 },
              ]}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              onPress={handleHelp}
              accessibilityRole="button"
              accessibilityLabel="Help and support"
            >
              <Text style={styles.helpText}>?</Text>
            </Pressable>
          </View>

          {/* Heading & Approved LifeOS Copy with Custom Capsule 'o' (Create account) */}
          <View style={styles.signupIntro}>
            <View style={styles.styledHeadingRow} accessibilityLabel="Create account">
              <Text style={styles.headingTitle}>Create acc</Text>
              <View style={styles.capsulePillO} />
              <Text style={styles.headingTitle}>unt</Text>
            </View>
            <Text style={styles.headingSubtitle}>
              Everything important, finally organised. Your everyday life, all in one place.
            </Text>
          </View>

          {/* Form Fields Stack */}
          <View style={styles.formContainer}>
            {/* Input 1: Full Name (Persistent container: opens in one tap without remounting) */}
            <View style={styles.inputWrapper}>
              <View
                style={[
                  styles.inputShell,
                  focusedField === "name"
                    ? styles.inputShellFocused
                    : styles.inputShellUnfocused,
                ]}
              >
                {focusedField === "name" && (
                  <LinearGradient
                    colors={authTokens.colors.inputFocusRing}
                    locations={authTokens.colors.inputFocusRingLocations}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={StyleSheet.absoluteFill}
                    pointerEvents="none"
                  />
                )}
                <View
                  style={[
                    styles.inputInner,
                    focusedField === "name"
                      ? styles.inputInnerActive
                      : styles.inputInnerInactive,
                  ]}
                >
                  <View style={styles.inputIconContainer}>
                    <Ionicons name="person-outline" size={21} color="#111820" />
                  </View>
                  <TextInput
                    style={styles.textInput}
                    placeholder="Full name"
                    placeholderTextColor="#92939A"
                    value={name}
                    onChangeText={setName}
                    autoCapitalize="words"
                    onFocus={() => setFocusedField("name")}
                    onBlur={() => setFocusedField(null)}
                  />
                </View>
              </View>
            </View>

            {/* Input 2: Email Address (Persistent container: opens in one tap) */}
            <View style={styles.inputWrapper}>
              <View
                style={[
                  styles.inputShell,
                  focusedField === "email"
                    ? styles.inputShellFocused
                    : styles.inputShellUnfocused,
                ]}
              >
                {focusedField === "email" && (
                  <LinearGradient
                    colors={authTokens.colors.inputFocusRing}
                    locations={authTokens.colors.inputFocusRingLocations}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={StyleSheet.absoluteFill}
                    pointerEvents="none"
                  />
                )}
                <View
                  style={[
                    styles.inputInner,
                    focusedField === "email"
                      ? styles.inputInnerActive
                      : styles.inputInnerInactive,
                  ]}
                >
                  <View style={styles.inputIconContainer}>
                    <Ionicons name="mail-outline" size={21} color="#111820" />
                  </View>
                  <TextInput
                    style={styles.textInput}
                    placeholder="Email address"
                    placeholderTextColor="#92939A"
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    onFocus={() => setFocusedField("email")}
                    onBlur={() => setFocusedField(null)}
                  />
                  {isValidEmail && (
                    <View style={styles.validCheckCircle}>
                      {/* checkmark-circle-outline indicator */}
                      <Ionicons
                        name="checkmark"
                        size={13}
                        color="#64AAF0"
                      />
                    </View>
                  )}
                </View>
              </View>
            </View>

            {/* Input 3: Password with Visibility Toggle (Persistent container: opens in one tap) */}
            <View style={styles.inputWrapper}>
              <View
                style={[
                  styles.inputShell,
                  focusedField === "password"
                    ? styles.inputShellFocused
                    : styles.inputShellUnfocused,
                ]}
              >
                {focusedField === "password" && (
                  <LinearGradient
                    colors={authTokens.colors.inputFocusRing}
                    locations={authTokens.colors.inputFocusRingLocations}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={StyleSheet.absoluteFill}
                    pointerEvents="none"
                  />
                )}
                <View
                  style={[
                    styles.inputInner,
                    focusedField === "password"
                      ? styles.inputInnerActive
                      : styles.inputInnerInactive,
                  ]}
                >
                  <View style={styles.inputIconContainer}>
                    <Ionicons name="lock-closed-outline" size={21} color="#111820" />
                  </View>
                  <TextInput
                    style={styles.textInput}
                    placeholder="Password"
                    placeholderTextColor="#92939A"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    onFocus={() => setFocusedField("password")}
                    onBlur={() => setFocusedField(null)}
                  />
                  <Pressable
                    style={styles.inputActionBtn}
                    onPress={() => setShowPassword(!showPassword)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    accessibilityRole="button"
                    accessibilityLabel={showPassword ? "Hide password" : "Show password"}
                  >
                    <Ionicons
                      name={showPassword ? "eye-off-outline" : "eye-outline"}
                      size={21}
                      color="#10161D"
                    />
                  </Pressable>
                </View>
              </View>
            </View>

            {/* 4-Segment Password Strength Indicator (Determined strictly by user input) */}
            <View style={styles.strengthRow}>
              <View style={styles.strengthBars}>
                {[0, 1, 2, 3].map((idx) => {
                  const isActive = score > 0 && idx < score;
                  return (
                    <View
                      key={`strength-seg-${idx}`}
                      style={[
                        styles.strengthSegment,
                        {
                          backgroundColor: isActive
                            ? strengthColors[idx]
                            : authTokens.colors.strengthInactive,
                        },
                      ]}
                    />
                  );
                })}
              </View>
              <Text style={styles.strengthLabel}>{score > 0 ? label : ""}</Text>
            </View>

            {/* Input 4: Country / Region (Searchable Modal Selector) */}
            <View style={styles.inputWrapper}>
              <Text style={styles.fieldSectionLabel}>Country / Region</Text>
              <Pressable
                style={[styles.inputShell, styles.inputShellUnfocused]}
                onPress={() => setCountryModalVisible(true)}
                accessibilityRole="button"
                accessibilityLabel="Select country and currency"
              >
                <View style={[styles.inputInner, styles.inputInnerInactive]}>
                  <View style={styles.inputIconContainer}>
                    <Text style={{ fontSize: 20 }}>{selectedCountry.flag}</Text>
                  </View>
                  <View style={{ flex: 1, justifyContent: "center" }}>
                    <Text style={styles.countrySelectionName} numberOfLines={1}>
                      {selectedCountry.name}
                    </Text>
                    <Text style={styles.countrySelectionMeta} numberOfLines={1}>
                      {selectedCountry.currencyName} ({selectedCountry.currency} {selectedCountry.symbol})
                    </Text>
                  </View>
                  <Ionicons name="chevron-down" size={18} color="#64748B" style={{ marginRight: 6 }} />
                </View>
              </Pressable>
            </View>

            {/* Terms & Privacy Policy Checkbox (23×23, borderRadius: 7) */}
            <View style={styles.termsRow}>
              <Pressable
                style={[
                  styles.checkbox,
                  agreedToTerms && styles.checkboxActive,
                ]}
                onPress={() => setAgreedToTerms(!agreedToTerms)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 6 }}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: agreedToTerms }}
                accessibilityLabel="I agree to the Terms and Privacy Policy"
              >
                {agreedToTerms && (
                  <Ionicons name="checkmark" size={15} color="#FFFFFF" />
                )}
              </Pressable>

              <View style={styles.termsContent}>
                <Pressable
                  onPress={() => setAgreedToTerms(!agreedToTerms)}
                  hitSlop={{ top: 8, bottom: 8, left: 4, right: 2 }}
                >
                  <Text style={styles.termsPrefix}>I agree to the </Text>
                </Pressable>
                <Pressable
                  onPress={() =>
                    Alert.alert(
                      "Terms & Privacy Policy",
                      "By using LifeOS, your personal data remains private, encrypted, and entirely in your control."
                    )
                  }
                  hitSlop={{ top: 8, bottom: 8, left: 2, right: 8 }}
                  style={styles.termsLinkWrapper}
                >
                  <Text style={styles.termsLink}>Terms & Privacy Policy</Text>
                </Pressable>
              </View>
            </View>

            {/* Full-Width 55px Midnight Navy CTA Button */}
            <Pressable
              style={({ pressed }) => [
                styles.primaryBtn,
                { opacity: pressed || loading ? 0.9 : 1 },
              ]}
              onPress={handleSignUp}
              disabled={loading}
              accessibilityRole="button"
              accessibilityLabel="Create account"
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <View style={styles.primaryBtnContent}>
                  <Text style={styles.primaryBtnText}>Create account</Text>
                  <Ionicons
                    name="arrow-forward"
                    size={18}
                    color="#FFFFFF"
                    style={{ marginLeft: 10 }}
                  />
                </View>
              )}
            </Pressable>

            {/* Horizontal Divider with visible partition lines */}
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or continue with</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Equal 50/50 52px Pill Social Buttons: Google & Apple */}
            <View style={styles.socialRow}>
              {/* Google Button */}
              <Pressable
                style={({ pressed }) => [
                  styles.socialBtn,
                  { opacity: pressed || socialLoading === "google" ? 0.75 : 1 },
                ]}
                onPress={handleGoogle}
                disabled={Boolean(socialLoading)}
                accessibilityRole="button"
                accessibilityLabel="Continue with Google"
              >
                {socialLoading === "google" ? (
                  <ActivityIndicator size="small" color="#0B1425" />
                ) : (
                  <View style={styles.socialBtnContent}>
                    <Image
                      source={GOOGLE_ICON}
                      style={styles.googleIcon}
                      resizeMode="contain"
                    />
                    <Text style={styles.socialBtnText}>Google</Text>
                  </View>
                )}
              </Pressable>

              {/* Apple Button */}
              <Pressable
                style={({ pressed }) => [
                  styles.socialBtn,
                  { opacity: pressed || socialLoading === "apple" ? 0.75 : 1 },
                ]}
                onPress={handleApple}
                disabled={Boolean(socialLoading)}
                accessibilityRole="button"
                accessibilityLabel="Continue with Apple"
              >
                {socialLoading === "apple" ? (
                  <ActivityIndicator size="small" color="#0B1425" />
                ) : (
                  <View style={styles.socialBtnContent}>
                    <Ionicons name="logo-apple" size={20} color="#000000" />
                    <Text style={styles.socialBtnText}>Apple</Text>
                  </View>
                )}
              </Pressable>
            </View>
          </View>

          {/* Bottom Switch Link to Log in (Underline spacing matching reference exactly) */}
          <View style={styles.switchSection}>
            <Text style={styles.switchCopy}>
              Already have an account?{" "}
            </Text>
            <Pressable
              onPress={onLogin}
              hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
              style={styles.switchLinkWrapper}
            >
              <Text style={styles.switchLink}>Log in</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Country / Region Selection Modal */}
      <Modal
        visible={countryModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setCountryModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.modalOverlay}
        >
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setCountryModalVisible(false)}
          />
          <View style={styles.modalContent}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Country / Region</Text>
                <Text style={styles.modalSubtitle}>Sets default account currency</Text>
              </View>
              <Pressable
                style={styles.modalCloseBtn}
                onPress={() => setCountryModalVisible(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={20} color="#0B1425" />
              </Pressable>
            </View>

            {/* Search Box */}
            <View style={styles.modalSearchBox}>
              <Ionicons name="search" size={18} color="#64748B" style={{ marginRight: 8 }} />
              <TextInput
                style={styles.modalSearchInput}
                placeholder="Search country or currency..."
                placeholderTextColor="#94A3B8"
                value={countrySearch}
                onChangeText={setCountrySearch}
                autoCorrect={false}
              />
              {countrySearch.length > 0 && (
                <Pressable onPress={() => setCountrySearch("")}>
                  <Ionicons name="close-circle" size={18} color="#94A3B8" />
                </Pressable>
              )}
            </View>

            {/* Vertically Scrollable Country List */}
            <FlatList
              data={filteredCountries}
              keyExtractor={(item) => item.code}
              showsVerticalScrollIndicator={true}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.countryListContent}
              renderItem={({ item }) => {
                const isSelected = selectedCountry.code === item.code;
                return (
                  <Pressable
                    style={[
                      styles.countryRow,
                      isSelected && styles.countryRowSelected,
                    ]}
                    onPress={() => {
                      setSelectedCountry(item);
                      setCountryModalVisible(false);
                      setCountrySearch("");
                    }}
                  >
                    <Text style={styles.countryRowFlag}>{item.flag}</Text>
                    <View style={styles.countryRowTextCol}>
                      <Text style={[styles.countryRowName, isSelected && styles.countryRowTextBold]}>
                        {item.name}
                      </Text>
                      <Text style={styles.countryRowMeta}>
                        {item.currencyName} · {item.currency} · {item.symbol}
                      </Text>
                    </View>
                    {isSelected && (
                      <Ionicons name="checkmark-circle" size={20} color="#1658F4" />
                    )}
                  </Pressable>
                );
              }}
            />
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: authTokens.colors.canvasBase,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    justifyContent: "space-between",
  },

  /* Header Navigation */
  topBar: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  navCircleBtn: {
    width: authTokens.dimensions.circleNavSize,
    height: authTokens.dimensions.circleNavSize,
    borderRadius: authTokens.dimensions.circleNavRadius,
    backgroundColor: authTokens.colors.circleNavBg,
    borderWidth: 1,
    borderColor: authTokens.colors.circleNavBorder,
    alignItems: "center",
    justifyContent: "center",
    ...authTokens.shadows.circleNav,
  },
  topBarTitle: {
    fontFamily: "Outfit_400Regular",
    fontSize: authTokens.typography.topBarTitleSize,
    color: authTokens.colors.circleNavIcon,
    letterSpacing: -0.3,
  },
  helpText: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 16,
    color: authTokens.colors.circleNavIcon,
  },

  /* Intro Section (Clean airy composition matching Figma reference) */
  signupIntro: {
    alignItems: "center",
    marginTop: 36,
    marginBottom: 16,
    paddingHorizontal: 8,
  },
  styledHeadingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  headingTitle: {
    fontFamily: "Outfit_500Medium",
    fontSize: 28,
    color: "#090C13",
    letterSpacing: -0.7,
    lineHeight: 34,
  },
  capsulePillO: {
    width: 38,
    height: 13.5,
    borderRadius: 6.75,
    borderWidth: 2.1,
    borderColor: "#090C13",
    marginHorizontal: 1.5,
    marginTop: Platform.OS === "android" ? 8.5 : 7.5,
  },
  headingSubtitle: {
    fontFamily: "Outfit_400Regular",
    fontSize: authTokens.typography.subtitleSize,
    color: authTokens.colors.textSubtitle,
    marginTop: 6,
    textAlign: "center",
    lineHeight: authTokens.typography.subtitleLineHeight,
    letterSpacing: authTokens.typography.subtitleLetterSpacing,
  },

  /* Form Container */
  formContainer: {
    width: "100%",
  },
  inputWrapper: {
    marginBottom: 8,
  },

  /* Stable Input Shell: Never unmounts TextInput on focus/blur */
  inputShell: {
    height: authTokens.dimensions.inputHeight,
    borderRadius: authTokens.dimensions.inputRadius,
    overflow: "hidden",
    position: "relative",
  },
  inputShellFocused: {
    ...authTokens.shadows.inputFocused,
  },
  inputShellUnfocused: {
    borderWidth: 1,
    borderColor: authTokens.colors.inputBorderUnfocused,
    backgroundColor: authTokens.colors.inputBgUnfocused,
    ...authTokens.shadows.inputUnfocused,
  },
  inputInner: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  inputInnerActive: {
    margin: 2,
    borderRadius: authTokens.dimensions.inputInnerRadius,
    backgroundColor: authTokens.colors.inputInnerBg,
  },
  inputInnerInactive: {
    margin: 0,
    borderRadius: authTokens.dimensions.inputRadius,
    backgroundColor: "transparent",
  },
  inputIconContainer: {
    width: 52,
    alignItems: "center",
    justifyContent: "center",
  },
  textInput: {
    flex: 1,
    height: "100%",
    fontFamily: "Outfit_400Regular",
    fontSize: authTokens.typography.inputTextSize,
    color: authTokens.colors.textInput,
  },
  validCheckCircle: {
    width: 21,
    height: 21,
    borderRadius: 10.5,
    borderWidth: 1.5,
    borderColor: "#64AAF0",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  inputActionBtn: {
    width: 52,
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },

  /* Password Strength (4 segments, dynamic from user input) */
  strengthRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 2,
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  strengthBars: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 7,
    marginRight: 14,
  },
  strengthSegment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  strengthLabel: {
    fontFamily: "Outfit_500Medium",
    fontSize: 13,
    color: "#6B85FF",
  },

  /* Terms Checkbox */
  termsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  checkbox: {
    width: 23,
    height: 23,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: "#B0B3BC",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
    backgroundColor: "transparent",
  },
  checkboxActive: {
    backgroundColor: "#0B1425",
    borderColor: "#0B1425",
  },
  termsContent: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  termsPrefix: {
    fontFamily: "Outfit_400Regular",
    fontSize: 13,
    color: "#4B4D57",
    lineHeight: 18,
    includeFontPadding: false,
  },
  termsLinkWrapper: {
    borderBottomWidth: 1.3,
    borderBottomColor: "#0B1425",
    paddingBottom: 0.5,
    justifyContent: "center",
  },
  termsLink: {
    fontFamily: "Outfit_500Medium",
    color: "#0B1425",
    fontSize: 13,
    lineHeight: 17,
    includeFontPadding: false,
  },

  /* Primary CTA Button */
  primaryBtn: {
    height: 55,
    borderRadius: authTokens.dimensions.primaryButtonRadius,
    backgroundColor: authTokens.colors.primaryButtonBg,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
    ...authTokens.shadows.primaryButton,
  },
  primaryBtnContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: {
    fontFamily: "Outfit_400Regular",
    fontSize: authTokens.typography.primaryButtonTextSize,
    color: authTokens.colors.primaryButtonText,
    letterSpacing: -0.2,
  },

  /* Divider */
  dividerRow: {
    height: 38,
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 4,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: authTokens.colors.dividerLine || "rgba(130, 129, 140, 0.25)",
  },
  dividerText: {
    marginHorizontal: 14,
    fontFamily: "Outfit_400Regular",
    fontSize: 13,
    color: authTokens.colors.dividerText || "#74747C",
  },

  /* Social Auth Row */
  socialRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 8,
  },
  socialBtn: {
    flex: 1,
    height: 52,
    borderRadius: authTokens.dimensions.socialButtonRadius,
    backgroundColor: authTokens.colors.socialButtonBg,
    borderWidth: 1,
    borderColor: authTokens.colors.socialButtonBorder,
    alignItems: "center",
    justifyContent: "center",
    ...authTokens.shadows.socialButton,
  },
  socialBtnContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  googleIcon: {
    width: 20,
    height: 20,
    marginRight: 8,
  },
  socialBtnText: {
    fontFamily: "Outfit_400Regular",
    fontSize: authTokens.typography.socialButtonTextSize,
    color: authTokens.colors.socialButtonText,
  },

  /* Bottom Switch Section with Reference-Accurate Underline Spacing */
  switchSection: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
    paddingVertical: 6,
  },
  switchCopy: {
    fontFamily: "Outfit_400Regular",
    fontSize: authTokens.typography.switchTextSize || 13.5,
    color: authTokens.colors.textSwitch || "#686874",
    lineHeight: 17,
    includeFontPadding: false,
  },
  switchLinkWrapper: {
    borderBottomWidth: 1.3,
    borderBottomColor: authTokens.colors.textLink || "#16151D",
    paddingBottom: 0.5,
    justifyContent: "center",
  },
  switchLink: {
    fontFamily: "Outfit_500Medium",
    color: authTokens.colors.textLink || "#16151D",
    fontSize: authTokens.typography.switchTextSize || 13.5,
    lineHeight: 17,
    includeFontPadding: false,
  },

  /* Country / Region Selection Input & Modal */
  fieldSectionLabel: {
    fontFamily: "Outfit_500Medium",
    fontSize: 13,
    color: "#6B7280",
    marginBottom: 6,
    marginLeft: 2,
  },
  countrySelectionName: {
    fontFamily: "Outfit_500Medium",
    fontSize: 15,
    color: "#0F172A",
  },
  countrySelectionMeta: {
    fontFamily: "Outfit_400Regular",
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "82%",
    paddingTop: 16,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === "ios" ? 34 : 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 20,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  modalTitle: {
    fontFamily: "Outfit_600SemiBold",
    fontSize: 18,
    color: "#0F172A",
  },
  modalSubtitle: {
    fontFamily: "Outfit_400Regular",
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  modalSearchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    marginBottom: 12,
  },
  modalSearchInput: {
    flex: 1,
    marginLeft: 8,
    fontFamily: "Outfit_400Regular",
    fontSize: 14,
    color: "#0F172A",
    paddingVertical: 0,
  },
  countryListContent: {
    paddingBottom: 20,
  },
  countryRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 4,
  },
  countryRowSelected: {
    backgroundColor: "rgba(22, 88, 244, 0.08)",
  },
  countryRowFlag: {
    fontSize: 26,
    marginRight: 12,
  },
  countryRowTextCol: {
    flex: 1,
  },
  countryRowName: {
    fontFamily: "Outfit_500Medium",
    fontSize: 15,
    color: "#0F172A",
  },
  countryRowTextBold: {
    fontFamily: "Outfit_600SemiBold",
    color: "#1658F4",
  },
  countryRowMeta: {
    fontFamily: "Outfit_400Regular",
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
});
