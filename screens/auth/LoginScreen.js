import React, {
  useState,
} from "react";

import {
  Alert,
  ActivityIndicator,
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

import {
  Ionicons,
} from "@expo/vector-icons";

import {
  signInWithEmail,
  signInWithGoogle,
} from "../../services/authService";


const PURPLE = "#6242E8";
const BG = "#F8F7FF";
const BLACK = "#111118";
const MUTED = "#777281";
const BORDER = "#DED9E8";


export default function LoginScreen({
  onSignUp,
  onForgotPassword,
  onLogin,
}) {

  const [
    email,
    setEmail,
  ] = useState("");

  const [
    password,
    setPassword,
  ] = useState("");

  const [
    showPassword,
    setShowPassword,
  ] = useState(false);

  const [
    rememberMe,
    setRememberMe,
  ] = useState(true);

  const [
    loading,
    setLoading,
  ] = useState(false);

  const [
    googleLoading,
    setGoogleLoading,
  ] = useState(false);


  /* =====================================================
     EMAIL LOGIN
  ===================================================== */

  const handleSignIn =
    async () => {

      if (loading) {
        return;
      }


      const cleanEmail =
        email.trim().toLowerCase();


      if (!cleanEmail) {
        Alert.alert(
          "Email required",
          "Please enter your email."
        );

        return;
      }


      if (!password) {
        Alert.alert(
          "Password required",
          "Please enter your password."
        );

        return;
      }


      try {

        setLoading(true);


        await signInWithEmail({
          email:
            cleanEmail,

          password,
        });


        onLogin?.();

      } catch (error) {

        console.error(
          "Sign in error:",
          error
        );


        Alert.alert(
          "Couldn't sign in",
          getAuthErrorMessage(
            error
          )
        );

      } finally {

        setLoading(false);

      }
    };


  /* =====================================================
     GOOGLE
  ===================================================== */

  const handleGoogle =
    async () => {

      if (googleLoading) {
        return;
      }


      try {

        setGoogleLoading(
          true
        );


        await signInWithGoogle();


        onLogin?.();

      } catch (error) {

        console.error(
          "Google sign in error:",
          error
        );


        Alert.alert(
          "Google sign in failed",
          getAuthErrorMessage(
            error
          )
        );

      } finally {

        setGoogleLoading(
          false
        );

      }
    };


  return (
    <View
      style={styles.root}
    >

      <View
        style={styles.topBlob}
      />

      <View
        style={styles.bottomBlob}
      />


      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={
          Platform.OS === "ios"
            ? "padding"
            : "height"
        }
        keyboardVerticalOffset={
          Platform.OS === "ios"
            ? 0
            : 20
        }
      >

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={
            styles.scrollContent
          }
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >

          <View
            style={styles.headingArea}
          >

            <Text
              style={styles.heading}
            >
              Welcome back 👋
            </Text>


            <Text
              style={styles.quote}
            >
              A quieter way to keep life together.
            </Text>

          </View>


          {/* =================================================
              MODE
          ================================================= */}

          <View
            style={styles.modeSwitch}
          >

            <View
              style={styles.modeActive}
            >

              <Text
                style={
                  styles.modeActiveText
                }
              >
                Sign In
              </Text>

            </View>


            <Pressable
              style={
                styles.modeInactive
              }
              onPress={onSignUp}
            >

              <Text
                style={
                  styles.modeInactiveText
                }
              >
                Sign Up
              </Text>

            </Pressable>

          </View>


          {/* =================================================
              EMAIL
          ================================================= */}

          <View
            style={styles.fieldGroup}
          >

            <Text
              style={styles.label}
            >
              Email
            </Text>


            <View
              style={styles.inputBox}
            >

              <Ionicons
                name="mail-outline"
                size={19}
                color={MUTED}
              />


              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                placeholderTextColor="#A19BAB"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="next"
                style={styles.input}
              />

            </View>

          </View>


          {/* =================================================
              PASSWORD
          ================================================= */}

          <View
            style={styles.fieldGroup}
          >

            <Text
              style={styles.label}
            >
              Password
            </Text>


            <View
              style={styles.inputBox}
            >

              <Ionicons
                name="lock-closed-outline"
                size={19}
                color={MUTED}
              />


              <TextInput
                value={password}
                onChangeText={
                  setPassword
                }
                placeholder="Enter your password"
                placeholderTextColor="#A19BAB"
                secureTextEntry={
                  !showPassword
                }
                returnKeyType="done"
                onSubmitEditing={
                  handleSignIn
                }
                style={styles.input}
              />


              <Pressable
                onPress={() =>
                  setShowPassword(
                    !showPassword
                  )
                }
                hitSlop={10}
              >

                <Ionicons
                  name={
                    showPassword
                      ? "eye-outline"
                      : "eye-off-outline"
                  }
                  size={20}
                  color={MUTED}
                />

              </Pressable>

            </View>

          </View>


          {/* =================================================
              OPTIONS
          ================================================= */}

          <View
            style={styles.optionsRow}
          >

            <Pressable
              style={
                styles.rememberRow
              }
              onPress={() =>
                setRememberMe(
                  !rememberMe
                )
              }
            >

              <View
                style={[
                  styles.checkbox,
                  rememberMe &&
                    styles.checkboxChecked,
                ]}
              >

                {rememberMe && (
                  <Ionicons
                    name="checkmark"
                    size={12}
                    color="#FFFFFF"
                  />
                )}

              </View>


              <Text
                style={
                  styles.rememberText
                }
              >
                Keep me signed in
              </Text>

            </Pressable>


            <Pressable
              onPress={
                onForgotPassword
              }
            >

              <Text
                style={
                  styles.forgotText
                }
              >
                Forgot password?
              </Text>

            </Pressable>

          </View>


          {/* =================================================
              SIGN IN
          ================================================= */}

          <Pressable
            style={[
              styles.primaryButton,
              loading &&
                styles.disabledButton,
            ]}
            onPress={
              handleSignIn
            }
            disabled={loading}
          >

            {loading ? (

              <ActivityIndicator
                color="#FFFFFF"
              />

            ) : (

              <>
                <Text
                  style={
                    styles.primaryButtonText
                  }
                >
                  Sign In
                </Text>

                <Ionicons
                  name="arrow-forward"
                  size={21}
                  color="#FFFFFF"
                />
              </>

            )}

          </Pressable>


          {/* =================================================
              DIVIDER
          ================================================= */}

          <View
            style={styles.dividerRow}
          >

            <View
              style={styles.divider}
            />

            <Text
              style={
                styles.dividerText
              }
            >
              or continue with
            </Text>

            <View
              style={styles.divider}
            />

          </View>


          {/* =================================================
              GOOGLE
          ================================================= */}

          <Pressable
            style={[
              styles.googleButton,
              googleLoading &&
                styles.googleDisabled,
            ]}
            onPress={
              handleGoogle
            }
            disabled={
              googleLoading
            }
          >

            {googleLoading ? (

              <ActivityIndicator
                color={PURPLE}
              />

            ) : (

              <>
                <Image
                  source={
                    require(
                      "../../assets/google.png"
                    )
                  }
                  style={
                    styles.googleLogo
                  }
                />

                <Text
                  style={
                    styles.googleText
                  }
                >
                  Continue with Google
                </Text>
              </>

            )}

          </Pressable>


          {/* =================================================
              CREATE ACCOUNT
          ================================================= */}

          <View
            style={
              styles.bottomLinkRow
            }
          >

            <Text
              style={
                styles.bottomLinkText
              }
            >
              New to LifeOS?
            </Text>


            <Pressable
              onPress={onSignUp}
            >

              <Text
                style={
                  styles.bottomLinkAccent
                }
              >
                Create account
              </Text>

            </Pressable>

          </View>


          <Text
            style={styles.terms}
          >
            By continuing, you agree to our{" "}
            <Text
              style={
                styles.termsAccent
              }
            >
              Terms
            </Text>
            {" "}and{" "}
            <Text
              style={
                styles.termsAccent
              }
            >
              Privacy Policy
            </Text>
            .
          </Text>

        </ScrollView>

      </KeyboardAvoidingView>

    </View>
  );
}


/* =====================================================
   ERROR MESSAGES
===================================================== */

function getAuthErrorMessage(
  error
) {

  const message =
    error?.message ||
    "";


  if (
    message
      .toLowerCase()
      .includes(
        "invalid login credentials"
      )
  ) {
    return (
      "The email or password is incorrect."
    );
  }


  if (
    message
      .toLowerCase()
      .includes(
        "email not confirmed"
      )
  ) {
    return (
      "Please verify your email before signing in."
    );
  }


  if (
    message
      .toLowerCase()
      .includes(
        "too many requests"
      )
  ) {
    return (
      "Too many attempts. Please wait a little and try again."
    );
  }


  return (
    message ||
    "Please try again."
  );
}


/* =====================================================
   STYLES
===================================================== */

const styles =
  StyleSheet.create({

    root: {
      flex: 1,
      backgroundColor: BG,
      overflow: "hidden",
    },

    topBlob: {
      position: "absolute",
      width: 290,
      height: 190,
      top: -115,
      right: -105,
      backgroundColor:
        "rgba(183,157,255,0.55)",
      borderBottomLeftRadius: 180,
    },

    bottomBlob: {
      position: "absolute",
      width: 250,
      height: 185,
      bottom: -120,
      left: -120,
      backgroundColor:
        "rgba(190,169,255,0.25)",
      borderTopRightRadius: 180,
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
      paddingHorizontal: 27,
      paddingTop: 22,
      paddingBottom: 22,
    },

    headingArea: {
      alignItems: "center",
      marginTop: 20,
      marginBottom: 2,
    },

    heading: {
      fontSize: 30,
      lineHeight: 36,
      fontWeight: "800",
      color: BLACK,
      letterSpacing: -1.1,
      textAlign: "center",
    },

    quote: {
      marginTop: 7,
      maxWidth: 290,
      fontSize: 14,
      lineHeight: 20,
      fontStyle: "italic",
      fontWeight: "500",
      color: "#716B7D",
      textAlign: "center",
    },

    modeSwitch: {
      flexDirection: "row",
      alignSelf: "center",
      width: 220,
      height: 43,
      padding: 3,
      marginTop: 19,
      borderRadius: 24,
      backgroundColor:
        "rgba(230,224,242,0.75)",
    },

    modeActive: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 21,
      backgroundColor: "#171720",
    },

    modeActiveText: {
      fontSize: 13,
      fontWeight: "700",
      color: "#FFFFFF",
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
      color: "#666072",
    },

    fieldGroup: {
      marginTop: 14,
    },

    label: {
      fontSize: 12,
      fontWeight: "700",
      color: "#3B3745",
      marginBottom: 6,
    },

    inputBox: {
      height: 51,
      borderRadius: 15,
      borderWidth: 1,
      borderColor: BORDER,
      backgroundColor:
        "rgba(255,255,255,0.68)",
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 14,
    },

    input: {
      flex: 1,
      marginLeft: 9,
      marginRight: 7,
      paddingVertical: 0,
      fontSize: 14,
      color: BLACK,
    },

    optionsRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent:
        "space-between",
      marginTop: 11,
    },

    rememberRow: {
      flexDirection: "row",
      alignItems: "center",
    },

    checkbox: {
      width: 17,
      height: 17,
      borderRadius: 5,
      borderWidth: 1.5,
      borderColor: "#B7B0C3",
      alignItems: "center",
      justifyContent: "center",
      marginRight: 7,
    },

    checkboxChecked: {
      backgroundColor: PURPLE,
      borderColor: PURPLE,
    },

    rememberText: {
      fontSize: 11,
      color: "#666171",
    },

    forgotText: {
      fontSize: 11,
      fontWeight: "600",
      color: PURPLE,
    },

    primaryButton: {
      height: 55,
      borderRadius: 28,
      marginTop: 20,
      backgroundColor: "#171720",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      columnGap: 11,
      shadowColor: "#171720",
      shadowOpacity: 0.15,
      shadowRadius: 12,
      shadowOffset: {
        width: 0,
        height: 6,
      },
      elevation: 5,
    },

    disabledButton: {
      opacity: 0.65,
    },

    dividerRow: {
      flexDirection: "row",
      alignItems: "center",
      marginVertical: 17,
    },

    divider: {
      flex: 1,
      height: 1,
      backgroundColor: "#E2DDE9",
    },

    dividerText: {
      marginHorizontal: 9,
      fontSize: 10,
      color: "#948E9E",
    },

    googleButton: {
      height: 51,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: "#DDD8E7",
      backgroundColor:
        "rgba(255,255,255,0.73)",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
    },

    googleDisabled: {
      opacity: 0.65,
    },

    googleLogo: {
      width: 21,
      height: 21,
      marginRight: 9,
    },

    googleText: {
      fontSize: 13,
      fontWeight: "600",
      color: "#292632",
    },

    primaryButtonText: {
      fontSize: 16,
      fontWeight: "700",
      color: "#FFFFFF",
    },

    bottomLinkRow: {
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      marginTop: 14,
    },

    bottomLinkText: {
      fontSize: 11.5,
      color: MUTED,
    },

    bottomLinkAccent: {
      marginLeft: 5,
      fontSize: 11.5,
      fontWeight: "700",
      color: PURPLE,
    },

    terms: {
      marginTop: 10,
      paddingHorizontal: 20,
      fontSize: 9.5,
      lineHeight: 15,
      textAlign: "center",
      color: "#97919F",
    },

    termsAccent: {
      color: "#625B70",
      fontWeight: "600",
    },

  });