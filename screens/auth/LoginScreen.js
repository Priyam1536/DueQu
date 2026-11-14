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
import { Ionicons } from "@expo/vector-icons";
import {
  signInWithEmail,
  signInWithGoogle,
} from "../../services/authService";

const { width } = Dimensions.get("window");

// Modern Non-AI Palette (Unified with Splash and Onboarding)
const PRIMARY = "#5B45FF"; // Electric Royal Indigo
const BACKGROUND = "#FAF9FC"; // Titanium Alabaster
const TEXT_PRIMARY = "#0E0E14"; // Jet Obsidian
const TEXT_SECONDARY = "#5C586B"; // Refined Slate
const TEXT_MUTED = "#8E8A9C";
const BORDER = "#E6E2EE";
const CARD_BG = "#FFFFFF";

export default function LoginScreen({
  onSignUp,
  onForgotPassword,
  onLogin,
  onGuestLogin,
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [focusedField, setFocusedField] = useState(null);

  /* =====================================================
     EMAIL SIGN IN
  ===================================================== */
  const handleSignIn = async () => {
    if (loading) return;

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      Alert.alert("Email required", "Please enter your email.");
      return;
    }

    if (!password) {
      Alert.alert("Password required", "Please enter your password.");
      return;
    }

    try {
      setLoading(true);
      await signInWithEmail({
        email: cleanEmail,
        password,
      });
      onLogin?.();
    } catch (error) {
      console.error("Sign in error:", error);
      Alert.alert("Couldn't sign in", getAuthErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  /* =====================================================
     GOOGLE SIGN IN
  ===================================================== */
  const handleGoogle = async () => {
    if (googleLoading) return;

    try {
      setGoogleLoading(true);
      await signInWithGoogle();
      onLogin?.();
    } catch (error) {
      console.error("Google sign in error:", error);
      Alert.alert(
        "Google sign in failed",
        error?.message || "Please try again."
      );
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <View style={styles.root}>
      {/* Cohesive Ambient Canvas - matches Splash & Onboarding */}
      <View style={styles.topBlob} />
      <View style={styles.bottomBlob} />

      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {/* Header Area */}
          <View style={styles.headingArea}>
            <Text style={styles.heading}>Welcome back 👋</Text>
            <Text style={styles.quote}>
              A quieter way to keep life together.
            </Text>
          </View>

          {/* Mode Switcher */}
          <View style={styles.modeSwitch}>
            <View style={styles.modeActive}>
              <Text style={styles.modeActiveText}>Sign In</Text>
            </View>

            <Pressable
              style={styles.modeInactive}
              onPress={onSignUp}
              hitSlop={8}
            >
              <Text style={styles.modeInactiveText}>Sign Up</Text>
            </Pressable>
          </View>

          {/* Email Input */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Email</Text>
            <View
              style={[
                styles.inputBox,
                focusedField === "email" && styles.inputBoxFocused,
              ]}
            >
              <Ionicons
                name="mail-outline"
                size={19}
                color={focusedField === "email" ? PRIMARY : TEXT_MUTED}
              />
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                placeholderTextColor={TEXT_MUTED}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="next"
                style={styles.input}
                onFocus={() => setFocusedField("email")}
                onBlur={() => setFocusedField(null)}
              />
            </View>
          </View>

          {/* Password Input */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Password</Text>
            <View
              style={[
                styles.inputBox,
                focusedField === "password" && styles.inputBoxFocused,
              ]}
            >
              <Ionicons
                name="lock-closed-outline"
                size={19}
                color={focusedField === "password" ? PRIMARY : TEXT_MUTED}
              />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Enter your password"
                placeholderTextColor={TEXT_MUTED}
                secureTextEntry={!showPassword}
                returnKeyType="done"
                onSubmitEditing={handleSignIn}
                style={styles.input}
                onFocus={() => setFocusedField("password")}
                onBlur={() => setFocusedField(null)}
              />
              <Pressable
                onPress={() => setShowPassword(!showPassword)}
                hitSlop={10}
              >
                <Ionicons
                  name={showPassword ? "eye-outline" : "eye-off-outline"}
                  size={20}
                  color={TEXT_MUTED}
                />
              </Pressable>
            </View>
          </View>

          {/* Options Row */}
          <View style={styles.optionsRow}>
            <Pressable
              style={styles.rememberRow}
              onPress={() => setRememberMe(!rememberMe)}
              hitSlop={8}
            >
              <View
                style={[
                  styles.checkbox,
                  rememberMe && styles.checkboxChecked,
                ]}
              >
                {rememberMe && (
                  <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                )}
              </View>
              <Text style={styles.rememberText}>Keep me signed in</Text>
            </Pressable>

            <Pressable onPress={onForgotPassword} hitSlop={8}>
              <Text style={styles.forgotText}>Forgot password?</Text>
            </Pressable>
          </View>

          {/* Primary Action Button */}
          <Pressable
            style={({ pressed }) => [
              styles.primaryButton,
              loading && styles.disabledButton,
              pressed && styles.primaryButtonPressed,
            ]}
            onPress={handleSignIn}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.primaryButtonText}>Sign In</Text>
                <Ionicons
                  name="arrow-forward"
                  size={19}
                  color="#FFFFFF"
                />
              </>
            )}
          </Pressable>

          {/* Divider */}
          <View style={styles.dividerRow}>
            <View style={styles.divider} />
            <Text style={styles.dividerText}>or continue with</Text>
            <View style={styles.divider} />
          </View>

          {/* Google OAuth Button */}
          <Pressable
            style={({ pressed }) => [
              styles.googleButton,
              googleLoading && styles.googleDisabled,
              pressed && styles.googleButtonPressed,
            ]}
            onPress={handleGoogle}
            disabled={googleLoading}
          >
            {googleLoading ? (
              <ActivityIndicator color={PRIMARY} />
            ) : (
              <>
                <Image
                  source={require("../../assets/google.png")}
                  style={styles.googleLogo}
                />
                <Text style={styles.googleText}>Continue with Google</Text>
              </>
            )}
          </Pressable>

          {/* Create Account Link */}
          <View style={styles.bottomLinkRow}>
            <Text style={styles.bottomLinkText}>New to LifeOS?</Text>
            <Pressable onPress={onSignUp} hitSlop={8}>
              <Text style={styles.bottomLinkAccent}>Create account</Text>
            </Pressable>
          </View>

          {/* Guest Access Bypass */}
          <Pressable
            style={styles.guestButton}
            onPress={() => (onGuestLogin ? onGuestLogin() : onLogin?.())}
            hitSlop={10}
          >
            <Text style={styles.guestText}>Continue as guest →</Text>
          </Pressable>

          {/* Terms & Privacy */}
          <Text style={styles.terms}>
            By continuing, you agree to our{" "}
            <Text style={styles.termsAccent}>Terms</Text> and{" "}
            <Text style={styles.termsAccent}>Privacy Policy</Text>.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

/* =====================================================
   AUTH ERROR FORMATTING
===================================================== */
function getAuthErrorMessage(error) {
  const message = error?.message || "";
  const lower = message.toLowerCase();

  if (lower.includes("invalid login credentials")) {
    return "The email or password is incorrect.";
  }
  if (lower.includes("email not confirmed")) {
    return "Please verify your email before signing in.";
  }
  if (lower.includes("too many requests")) {
    return "Too many attempts. Please wait a little and try again.";
  }
  if (lower.includes("network") || lower.includes("failed to fetch")) {
    return "Unable to connect to the authentication server. You can continue as a guest while offline.";
  }
  return message || "Please try again.";
}

/* =====================================================
   STYLES
===================================================== */
const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: BACKGROUND,
    overflow: "hidden",
  },

  /* Cohesive Ambient Blobs */
  topBlob: {
    position: "absolute",
    width: width * 0.72,
    height: width * 0.50,
    top: -width * 0.22,
    right: -width * 0.20,
    backgroundColor: "rgba(91, 69, 255, 0.20)",
    borderBottomLeftRadius: width,
  },
  bottomBlob: {
    position: "absolute",
    width: width * 0.65,
    height: width * 0.48,
    bottom: -width * 0.24,
    left: -width * 0.22,
    backgroundColor: "rgba(91, 69, 255, 0.16)",
    borderTopRightRadius: width,
  },

  keyboard: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 26,
    paddingTop: 32,
    paddingBottom: 28,
  },

  headingArea: {
    alignItems: "center",
    marginTop: 10,
    marginBottom: 6,
  },
  heading: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: "800",
    color: TEXT_PRIMARY,
    letterSpacing: -1.2,
    textAlign: "center",
  },
  quote: {
    marginTop: 6,
    maxWidth: 290,
    fontSize: 14,
    lineHeight: 20,
    fontStyle: "italic",
    fontWeight: "500",
    color: TEXT_SECONDARY,
    textAlign: "center",
  },

  /* Mode Switcher */
  modeSwitch: {
    flexDirection: "row",
    alignSelf: "center",
    width: 224,
    height: 44,
    padding: 3,
    marginTop: 22,
    borderRadius: 24,
    backgroundColor: "rgba(230, 224, 242, 0.75)",
  },
  modeActive: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 21,
    backgroundColor: TEXT_PRIMARY,
  },
  modeActiveText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: -0.1,
  },
  modeInactive: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 21,
  },
  modeInactiveText: {
    fontSize: 13,
    fontWeight: "600",
    color: TEXT_SECONDARY,
    letterSpacing: -0.1,
  },

  /* Fields */
  fieldGroup: {
    marginTop: 16,
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: "#2C2838",
    marginBottom: 6,
    letterSpacing: -0.1,
  },
  inputBox: {
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: CARD_BG,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    shadowColor: "#251849",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  inputBoxFocused: {
    borderColor: PRIMARY,
    shadowOpacity: 0.08,
    shadowRadius: 12,
  },
  input: {
    flex: 1,
    marginLeft: 10,
    marginRight: 8,
    paddingVertical: 0,
    fontSize: 14,
    color: TEXT_PRIMARY,
    fontWeight: "500",
  },

  /* Options Row */
  optionsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
  },
  rememberRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: "#B8B2C4",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },
  checkboxChecked: {
    backgroundColor: PRIMARY,
    borderColor: PRIMARY,
  },
  rememberText: {
    fontSize: 12,
    color: TEXT_SECONDARY,
    fontWeight: "500",
  },
  forgotText: {
    fontSize: 12,
    fontWeight: "600",
    color: PRIMARY,
  },

  /* CTA Button */
  primaryButton: {
    height: 56,
    borderRadius: 28,
    marginTop: 22,
    backgroundColor: TEXT_PRIMARY,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    columnGap: 10,
    shadowColor: TEXT_PRIMARY,
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  primaryButtonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
  disabledButton: {
    opacity: 0.65,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: -0.2,
  },

  /* Divider */
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 18,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: "#E6E2EE",
  },
  dividerText: {
    marginHorizontal: 10,
    fontSize: 11,
    color: TEXT_MUTED,
    fontWeight: "500",
  },

  /* Google Button */
  googleButton: {
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: CARD_BG,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#251849",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  googleButtonPressed: {
    backgroundColor: "#F7F5FC",
  },
  googleDisabled: {
    opacity: 0.65,
  },
  googleLogo: {
    width: 20,
    height: 20,
    marginRight: 10,
  },
  googleText: {
    fontSize: 13,
    fontWeight: "600",
    color: TEXT_PRIMARY,
  },

  /* Bottom Links */
  bottomLinkRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 16,
  },
  bottomLinkText: {
    fontSize: 12,
    color: TEXT_SECONDARY,
    fontWeight: "500",
  },
  bottomLinkAccent: {
    marginLeft: 6,
    fontSize: 12,
    fontWeight: "700",
    color: PRIMARY,
  },
  guestButton: {
    alignSelf: "center",
    marginTop: 10,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  guestText: {
    fontSize: 12,
    fontWeight: "600",
    color: TEXT_SECONDARY,
  },

  /* Terms */
  terms: {
    marginTop: 10,
    paddingHorizontal: 16,
    fontSize: 10,
    lineHeight: 15,
    textAlign: "center",
    color: TEXT_MUTED,
  },
  termsAccent: {
    color: TEXT_SECONDARY,
    fontWeight: "600",
  },
});
