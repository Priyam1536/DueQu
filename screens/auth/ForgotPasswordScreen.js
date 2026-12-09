import React, { useState } from "react";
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
import { sendPasswordResetEmail, updatePassword } from "../../services/authService";
import { authTokens } from "../../theme/authTokens";
import { useAuth } from "../../context/AuthContext";

const { width } = Dimensions.get("window");

export default function ForgotPasswordScreen({ onBack, recoveryMode = false, onResetComplete }) {
  const insets = useSafeAreaInsets();
  const { isAuthenticated } = useAuth() || {};
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordUpdated, setPasswordUpdated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [confirmFocused, setConfirmFocused] = useState(false);

  const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const handleReset = async () => {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      Alert.alert(
        "Email required",
        "Enter the email associated with your LifeOS account."
      );
      return;
    }

    try {
      setLoading(true);
      await sendPasswordResetEmail(cleanEmail);
      setSent(true);
    } catch (error) {
      console.error("Password reset error:", error);
      Alert.alert(
        "Couldn't send reset email",
        error?.message || "Please check your email and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async () => {
    if (!isAuthenticated) {
      Alert.alert(
        "Session expired",
        "Your password reset link is invalid or expired. Please request a new reset email."
      );
      return;
    }

    if (!newPassword || newPassword.length < 6) {
      Alert.alert("Password too short", "Password must be at least 6 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert("Passwords do not match", "Please make sure both passwords match.");
      return;
    }

    try {
      setLoading(true);
      await updatePassword(newPassword);
      setPasswordUpdated(true);
    } catch (error) {
      console.error("Update password error:", error);
      Alert.alert(
        "Couldn't update password",
        error?.message || "Please request a new reset link and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleHelp = () => {
    Alert.alert(
      "LifeOS Support",
      "Need assistance with your password reset? Contact support at help@lifeos.app"
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" backgroundColor="transparent" translucent />

      {/* Same Dual-Tone SVG Background with Deep Slate Teal on top and bottom right */}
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
          <SvgLinearGradient id="forgotBase" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#eef5fa" />
            <Stop offset="0.46" stopColor="#ffffff" />
            <Stop offset="0.7" stopColor="#fffbff" />
            <Stop offset="1" stopColor="#f2d9f8" />
          </SvgLinearGradient>

          {/* Upper Deep Slate Teal Treatment extending to subtitle region */}
          <RadialGradient id="forgotTopRight" cx="88%" cy="13%" rx="36%" ry="31%">
            <Stop offset="0" stopColor="#183b43" stopOpacity={0.16} />
            <Stop offset="1" stopColor="#183b43" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="forgotTopLeft" cx="23%" cy="6%" rx="34%" ry="29%">
            <Stop offset="0" stopColor="#234d57" stopOpacity={0.18} />
            <Stop offset="1" stopColor="#234d57" stopOpacity={0} />
          </RadialGradient>

          {/* Bottom Atmosphere: Pure Soft Pastel Pink spanning from Left to Right */}
          <RadialGradient id="forgotBottomLeft" cx="26%" cy="90%" rx="52%" ry="36%">
            <Stop offset="0" stopColor="#f59aef" stopOpacity={0.42} />
            <Stop offset="0.7" stopColor="#f59aef" stopOpacity={0.18} />
            <Stop offset="1" stopColor="#f59aef" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="forgotBottomRight" cx="78%" cy="92%" rx="52%" ry="36%">
            <Stop offset="0" stopColor="#f59aef" stopOpacity={0.40} />
            <Stop offset="0.7" stopColor="#f59aef" stopOpacity={0.18} />
            <Stop offset="1" stopColor="#f59aef" stopOpacity={0} />
          </RadialGradient>
        </Defs>

        <Rect width="100%" height="100%" fill="url(#forgotBase)" />
        <Rect width="100%" height="100%" fill="url(#forgotTopRight)" />
        <Rect width="100%" height="100%" fill="url(#forgotTopLeft)" />
        <Rect width="100%" height="100%" fill="url(#forgotBottomLeft)" />
        <Rect width="100%" height="100%" fill="url(#forgotBottomRight)" />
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
          {/* Top Navigation Bar: Back, Centered Title, Help */}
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

            <Text style={styles.topBarTitle}>Forgot password</Text>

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

          {recoveryMode ? (
            passwordUpdated ? (
              <View style={styles.successBlock}>
                <View style={styles.successIconWrapper}>
                  <Ionicons name="checkmark-circle-outline" size={38} color="#0B1425" />
                </View>
                <Text style={styles.successTitle}>Password updated</Text>
                <Text style={styles.successSubtitle}>
                  Your password has been changed successfully.
                </Text>
                <Pressable
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    { opacity: pressed ? 0.9 : 1, width: "100%", marginTop: 24 },
                  ]}
                  onPress={onResetComplete || onBack}
                >
                  <Text style={styles.primaryBtnText}>Continue</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.mainBlock}>
                <View style={styles.headingSection}>
                  <Text style={styles.titleText}>Set new password</Text>
                  <Text style={styles.subtitleText}>
                    Enter a new password (at least 6 characters) for your account.
                  </Text>
                </View>

                <View style={styles.inputWrapper}>
                  <View
                    style={[
                      styles.inputShell,
                      isFocused ? styles.inputShellFocused : styles.inputShellUnfocused,
                    ]}
                  >
                    {isFocused && (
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
                        isFocused ? styles.inputInnerActive : styles.inputInnerInactive,
                      ]}
                    >
                      <View style={styles.inputIconContainer}>
                        <Ionicons name="lock-closed-outline" size={20} color="#111820" />
                      </View>
                      <TextInput
                        style={styles.textInput}
                        placeholder="New password"
                        placeholderTextColor="#92939A"
                        value={newPassword}
                        onChangeText={setNewPassword}
                        secureTextEntry={!showNewPassword}
                        autoCapitalize="none"
                        autoCorrect={false}
                        onFocus={() => setIsFocused(true)}
                        onBlur={() => setIsFocused(false)}
                      />
                      <Pressable
                        onPress={() => setShowNewPassword((v) => !v)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Ionicons
                          name={showNewPassword ? "eye-off-outline" : "eye-outline"}
                          size={19}
                          color="#64748B"
                        />
                      </Pressable>
                    </View>
                  </View>
                </View>

                <View style={[styles.inputWrapper, { marginTop: 12 }]}>
                  <View
                    style={[
                      styles.inputShell,
                      confirmFocused ? styles.inputShellFocused : styles.inputShellUnfocused,
                    ]}
                  >
                    {confirmFocused && (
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
                        confirmFocused ? styles.inputInnerActive : styles.inputInnerInactive,
                      ]}
                    >
                      <View style={styles.inputIconContainer}>
                        <Ionicons name="lock-closed-outline" size={20} color="#111820" />
                      </View>
                      <TextInput
                        style={styles.textInput}
                        placeholder="Confirm new password"
                        placeholderTextColor="#92939A"
                        value={confirmPassword}
                        onChangeText={setConfirmPassword}
                        secureTextEntry={!showNewPassword}
                        autoCapitalize="none"
                        autoCorrect={false}
                        onFocus={() => setConfirmFocused(true)}
                        onBlur={() => setConfirmFocused(false)}
                      />
                    </View>
                  </View>
                </View>

                <Pressable
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    { opacity: pressed || loading ? 0.9 : 1 },
                  ]}
                  onPress={handleUpdatePassword}
                  disabled={loading}
                  accessibilityRole="button"
                  accessibilityLabel="Update password"
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text style={styles.primaryBtnText}>Update password</Text>
                  )}
                </Pressable>
              </View>
            )
          ) : !sent ? (
            <View style={styles.mainBlock}>
              {/* Heading & Subtitle */}
              <View style={styles.headingSection}>
                <Text style={styles.titleText}>Reset password</Text>
                <Text style={styles.subtitleText}>
                  Enter the email associated with your account and we'll send you
                  reset instructions.
                </Text>
              </View>

              {/* Email Input (Persistent container: opens in one tap without remounting) */}
              <View style={styles.inputWrapper}>
                <View
                  style={[
                    styles.inputShell,
                    isFocused ? styles.inputShellFocused : styles.inputShellUnfocused,
                  ]}
                >
                  {isFocused && (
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
                      isFocused ? styles.inputInnerActive : styles.inputInnerInactive,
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
                      onFocus={() => setIsFocused(true)}
                      onBlur={() => setIsFocused(false)}
                    />
                    {isValidEmail && (
                      <View style={styles.validCheckCircle}>
                        {/* checkmark-circle-outline */}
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

              {/* Reset CTA */}
              <Pressable
                style={({ pressed }) => [
                  styles.primaryBtn,
                  { opacity: pressed || loading ? 0.9 : 1 },
                ]}
                onPress={handleReset}
                disabled={loading}
                accessibilityRole="button"
                accessibilityLabel="Send instructions"
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <View style={styles.primaryBtnContent}>
                    <Text style={styles.primaryBtnText}>Send instructions</Text>
                    <Ionicons
                      name="arrow-forward"
                      size={18}
                      color="#FFFFFF"
                      style={{ marginLeft: 10 }}
                    />
                  </View>
                )}
              </Pressable>

              {/* Back to Login Link with Reference Underline Spacing */}
              <View style={styles.backWrapper}>
                <Text style={styles.backLinkText}>Remembered password? </Text>
                <Pressable
                  onPress={onBack}
                  hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                  style={styles.backLinkWrapper}
                >
                  <Text style={styles.backLinkHighlight}>Log in</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <View style={styles.successBlock}>
              <View style={styles.successIconWrapper}>
                <Ionicons name="mail-unread-outline" size={38} color="#0B1425" />
              </View>
              <Text style={styles.successTitle}>Check your inbox</Text>
              <Text style={styles.successSubtitle}>
                We sent a password reset link to{"\n"}
                <Text style={{ fontWeight: "600", color: "#090C13" }}>{email}</Text>
              </Text>
              <Pressable
                style={({ pressed }) => [
                  styles.primaryBtn,
                  { opacity: pressed ? 0.9 : 1, width: "100%", marginTop: 24 },
                ]}
                onPress={onBack}
              >
                <Text style={styles.primaryBtnText}>Back to Log in</Text>
              </Pressable>
            </View>
          )}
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
  topBar: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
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
  mainBlock: {
    flex: 1,
    paddingTop: 36,
  },
  headingSection: {
    alignItems: "center",
    marginBottom: 28,
    paddingHorizontal: 12,
  },
  titleText: {
    fontFamily: "Outfit_500Medium",
    fontSize: authTokens.typography.headingSize,
    color: authTokens.colors.textHeading,
    letterSpacing: authTokens.typography.headingLetterSpacing,
    textAlign: "center",
  },
  subtitleText: {
    fontFamily: "Outfit_400Regular",
    fontSize: authTokens.typography.subtitleSize,
    color: authTokens.colors.textSubtitle,
    marginTop: 8,
    textAlign: "center",
    lineHeight: authTokens.typography.subtitleLineHeight,
  },
  inputWrapper: {
    marginBottom: 16,
  },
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
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: "#64AAF0",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  primaryBtn: {
    height: authTokens.dimensions.primaryButtonHeight,
    borderRadius: authTokens.dimensions.primaryButtonRadius,
    backgroundColor: authTokens.colors.primaryButtonBg,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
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
  },
  backWrapper: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
  },
  backLinkText: {
    fontFamily: "Outfit_400Regular",
    fontSize: 13.5,
    color: authTokens.colors.textSubtitle,
    lineHeight: 17,
    includeFontPadding: false,
  },
  backLinkWrapper: {
    borderBottomWidth: 1.3,
    borderBottomColor: authTokens.colors.textLink || "#16151D",
    paddingBottom: 0.5,
    justifyContent: "center",
  },
  backLinkHighlight: {
    fontFamily: "Outfit_500Medium",
    color: authTokens.colors.textLink || "#16151D",
    fontSize: 13.5,
    lineHeight: 17,
    includeFontPadding: false,
  },
  successBlock: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingTop: 40,
  },
  successIconWrapper: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: "rgba(255,255,255,0.8)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.9)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
    ...authTokens.shadows.circleNav,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: "600",
    color: "#090C13",
    marginBottom: 10,
    textAlign: "center",
  },
  successSubtitle: {
    fontSize: 15,
    color: authTokens.colors.textSubtitle,
    textAlign: "center",
    lineHeight: 22,
  },
});
