import React, { useState, useMemo } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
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
  signInWithEmail,
  signInWithGoogle,
  signInWithApple,
} from "../../services/authService";
import { authTokens } from "../../theme/authTokens";
import { validateEmail } from "../../utils/emailValidator";
import { useAuth } from "../../context/AuthContext";

const { width } = Dimensions.get("window");

// Official LIFO Mascot Asset from Figma Export (Preserved transparent PNG)
const LIFO_MASCOT = require("../../assets/auth/lifo-mascot.png");
const GOOGLE_ICON = require("../../assets/google.png");

export default function LoginScreen({
  onSignUp,
  onForgotPassword,
  onLogin,
  onGuestLogin,
  onBack,
}) {
  const insets = useSafeAreaInsets();
  const { commitAuthenticatedSession } = useAuth() || {};
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState(null);
  const [focusedField, setFocusedField] = useState(null);

  // Standards-compliant RFC 5321/5322 & IANA TLD email format validation
  const emailValidation = useMemo(() => validateEmail(email), [email]);
  const isValidEmail = emailValidation.isValid;

  /* =====================================================
     EMAIL SIGN IN (Supabase Integration)
  ===================================================== */
  const handleSignIn = async () => {
    if (loading) return;

    const cleanEmail = email.trim().toLowerCase();
    const emailCheck = validateEmail(cleanEmail);
    if (!emailCheck.isValid) {
      Alert.alert("Invalid Email", emailCheck.reason || "Please enter a valid email address.");
      return;
    }

    if (!password) {
      Alert.alert("Password required", "Please enter your password.");
      return;
    }

    try {
      setLoading(true);
      const authResult = await signInWithEmail({
        email: cleanEmail,
        password,
      });

      if (!authResult?.session || !authResult?.user) {
        Alert.alert(
          "Verification required",
          "Please confirm your email address before signing in."
        );
        return;
      }

      const committed = commitAuthenticatedSession
        ? await commitAuthenticatedSession(authResult.session)
        : false;
      if (!committed) {
        Alert.alert("Session error", "Could not establish a valid session. Please try again.");
        return;
      }
      onLogin?.();
    } catch (error) {
      console.error("Sign in error:", error);
      Alert.alert(
        "Couldn't sign in",
        error?.message || "Please check your credentials and try again."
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
      onLogin?.();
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
      onLogin?.();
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
      "Need assistance logging into your account? Contact support at help@lifeos.app"
    );
  };

  return (
    <View style={styles.container}>
      {/* High-contrast dark status bar icons */}
      <StatusBar style="dark" backgroundColor="transparent" translucent />

      {/* Atmospheric Dual-Tone SVG Background blending pink & deep slate teal exactly like Figma reference */}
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
          <SvgLinearGradient id="loginBase" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#eef5fa" />
            <Stop offset="0.46" stopColor="#ffffff" />
            <Stop offset="0.7" stopColor="#fffbff" />
            <Stop offset="1" stopColor="#f2d9f8" />
          </SvgLinearGradient>

          {/* Upper Deep Slate Teal Treatment extending to subtitle region */}
          <RadialGradient id="loginTopRight" cx="88%" cy="13%" rx="36%" ry="31%">
            <Stop offset="0" stopColor="#183b43" stopOpacity={0.16} />
            <Stop offset="1" stopColor="#183b43" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="loginTopLeft" cx="23%" cy="6%" rx="34%" ry="29%">
            <Stop offset="0" stopColor="#234d57" stopOpacity={0.18} />
            <Stop offset="1" stopColor="#234d57" stopOpacity={0} />
          </RadialGradient>

          {/* Bottom Atmosphere: Pure Soft Pastel Pink spanning from Left to Right */}
          <RadialGradient id="loginBottomLeft" cx="26%" cy="90%" rx="52%" ry="36%">
            <Stop offset="0" stopColor="#f59aef" stopOpacity={0.42} />
            <Stop offset="0.7" stopColor="#f59aef" stopOpacity={0.18} />
            <Stop offset="1" stopColor="#f59aef" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="loginBottomRight" cx="78%" cy="92%" rx="52%" ry="36%">
            <Stop offset="0" stopColor="#f59aef" stopOpacity={0.40} />
            <Stop offset="0.7" stopColor="#f59aef" stopOpacity={0.18} />
            <Stop offset="1" stopColor="#f59aef" stopOpacity={0} />
          </RadialGradient>
        </Defs>

        <Rect width="100%" height="100%" fill="url(#loginBase)" />
        <Rect width="100%" height="100%" fill="url(#loginTopRight)" />
        <Rect width="100%" height="100%" fill="url(#loginTopLeft)" />
        <Rect width="100%" height="100%" fill="url(#loginBottomLeft)" />
        <Rect width="100%" height="100%" fill="url(#loginBottomRight)" />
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
              onPress={onBack}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Ionicons name="arrow-back" size={20} color="#0B1425" />
            </Pressable>

            <Text style={styles.topBarTitle}>Log in</Text>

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

          {/* LIFO Mascot with Soft Aura (Scale matched to reference) */}
          <View style={styles.mascotWrap}>
            <View style={styles.mascotGlow} />
            <Image
              source={LIFO_MASCOT}
              style={styles.mascotImage}
              resizeMode="contain"
              accessibilityLabel="Official Lifo mascot waving"
            />
          </View>

          {/* Intro Heading & Approved LifeOS Copy with Custom Capsule 'o' (Welcome back!) */}
          <View style={styles.introSection}>
            <View style={styles.styledHeadingRow} accessibilityLabel="Welcome back!">
              <Text style={styles.headingTitle}>Welc</Text>
              <View style={styles.capsulePillO} />
              <Text style={styles.headingTitle}>me back!</Text>
            </View>
            <Text style={styles.headingSubtitle}>
              Your life, right where you left it.
            </Text>
          </View>

          {/* Form Fields Stack */}
          <View style={styles.formContainer}>
            {/* Input 1: Email Address (Persistent container: opens in one tap without remounting) */}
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

            {/* Input 2: Password with Visibility Toggle (Persistent container: opens in one tap) */}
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

            {/* Forgot Password Link */}
            <View style={styles.forgotWrapper}>
              <Pressable
                onPress={onForgotPassword}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
              >
                <Text style={styles.forgotText}>Forgot password?</Text>
              </Pressable>
            </View>

            {/* Full-Width 55px Midnight Navy CTA Button */}
            <Pressable
              style={({ pressed }) => [
                styles.primaryBtn,
                { opacity: pressed || loading ? 0.9 : 1 },
              ]}
              onPress={handleSignIn}
              disabled={loading}
              accessibilityRole="button"
              accessibilityLabel="Log in"
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <View style={styles.primaryBtnContent}>
                  <Text style={styles.primaryBtnText}>Log in</Text>
                  <Ionicons
                    name="arrow-forward"
                    size={18}
                    color="#FFFFFF"
                    style={{ marginLeft: 10 }}
                  />
                </View>
              )}
            </Pressable>

            {/* Horizontal Divider with "or continue with" */}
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

          {/* Bottom Switch Link to Sign up (Underline spacing matching reference exactly) */}
          <View style={styles.switchSection}>
            <Text style={styles.switchCopy}>
              Don't have an account?{" "}
            </Text>
            <Pressable
              onPress={onSignUp}
              hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
              style={styles.switchLinkWrapper}
            >
              <Text style={styles.switchLink}>Sign up</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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

  /* Top Bar */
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

  /* Mascot Section with Deep Slate Teal Soft Aura (Scale matched to reference) */
  mascotWrap: {
    alignItems: "center",
    justifyContent: "center",
    height: 125,
    marginTop: 0,
    marginBottom: 2,
    position: "relative",
  },
  mascotGlow: {
    position: "absolute",
    width: 125,
    height: 105,
    borderRadius: 52,
    backgroundColor: authTokens.colors.mascotGlow,
  },
  mascotImage: {
    width: 115,
    height: 120,
  },

  /* Intro Heading & Subtitle */
  introSection: {
    alignItems: "center",
    marginTop: 4,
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
    borderColor: authTokens.colors.validCheckCircle,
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

  /* Forgot Password */
  forgotWrapper: {
    alignItems: "flex-end",
    marginTop: 2,
    marginBottom: 10,
    paddingRight: 6,
  },
  forgotText: {
    fontFamily: "Outfit_400Regular",
    color: authTokens.colors.textForgot,
    fontSize: authTokens.typography.forgotTextSize,
  },

  /* Primary Button */
  primaryBtn: {
    width: "100%",
    height: 55,
    borderRadius: authTokens.dimensions.primaryButtonRadius,
    backgroundColor: authTokens.colors.primaryButtonBg,
    alignItems: "center",
    justifyContent: "center",
    ...authTokens.shadows.primaryBtn,
  },
  primaryBtnContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: {
    fontFamily: "Outfit_400Regular",
    color: authTokens.colors.primaryButtonText,
    fontSize: authTokens.typography.primaryBtnTextSize,
    letterSpacing: 0.2,
  },

  /* Divider */
  dividerRow: {
    height: 38,
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 2,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: authTokens.colors.dividerLine,
  },
  dividerText: {
    paddingHorizontal: 12,
    fontFamily: "Outfit_400Regular",
    fontSize: authTokens.typography.dividerTextSize,
    color: authTokens.colors.textMuted,
  },

  /* Social Buttons */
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
    ...authTokens.shadows.socialBtn,
  },
  socialBtnContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  googleIcon: {
    width: 20,
    height: 20,
  },
  socialBtnText: {
    fontFamily: "Outfit_400Regular",
    fontSize: authTokens.typography.socialBtnTextSize,
    color: authTokens.colors.socialButtonText,
    marginLeft: 10,
  },

  /* Bottom Switch Section with Reference-Accurate Underline Spacing */
  switchSection: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 14,
    marginBottom: 6,
  },
  switchCopy: {
    fontFamily: "Outfit_400Regular",
    fontSize: authTokens.typography.switchTextSize,
    color: authTokens.colors.textSwitch,
    lineHeight: 17,
    includeFontPadding: false,
  },
  switchLinkWrapper: {
    borderBottomWidth: 1.3,
    borderBottomColor: authTokens.colors.textLink,
    paddingBottom: 0.5,
    justifyContent: "center",
  },
  switchLink: {
    fontFamily: "Outfit_500Medium",
    color: authTokens.colors.textLink,
    fontSize: authTokens.typography.switchTextSize,
    lineHeight: 17,
    includeFontPadding: false,
  },
});
