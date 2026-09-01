import React, {
  useState,
} from "react";

import {
  ActivityIndicator,
  Alert,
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
  signUpWithEmail,
  signInWithGoogle,
} from "../../services/authService";


const PURPLE = "#6242E8";
const BG = "#F8F7FF";
const BLACK = "#111118";
const MUTED = "#777281";
const BORDER = "#DED9E8";
const GREEN = "#2AA876";


export default function SignupScreen({
  onLogin,
}) {

  const [
    name,
    setName,
  ] = useState("");

  const [
    email,
    setEmail,
  ] = useState("");

  const [
    password,
    setPassword,
  ] = useState("");

  const [
    confirmPassword,
    setConfirmPassword,
  ] = useState("");

  const [
    showPassword,
    setShowPassword,
  ] = useState(false);

  const [
    showConfirmPassword,
    setShowConfirmPassword,
  ] = useState(false);

  const [
    loading,
    setLoading,
  ] = useState(false);

  const [
    googleLoading,
    setGoogleLoading,
  ] = useState(false);


  const passwordHasLength =
    password.length >= 8;

  const passwordHasNumber =
    /\d/.test(password);

  const passwordsMatch =
    confirmPassword.length > 0 &&
    password === confirmPassword;


  const validAccount =
    name.trim().length >= 2 &&
    email.trim().length > 0 &&
    passwordHasLength &&
    passwordHasNumber &&
    passwordsMatch;


  /* =====================================================
     CREATE ACCOUNT
  ===================================================== */

  const handleCreateAccount =
    async () => {

      if (!validAccount) {

        Alert.alert(
          "Complete your details",
          "Please fill in all fields correctly."
        );

        return;
      }


      if (loading) {
        return;
      }


      try {

        setLoading(true);


        const result =
          await signUpWithEmail({
            name,
            email,
            password,
          });


        /*
         * When email confirmation is enabled,
         * Supabase returns a user but no active session.
         */

        if (!result?.session) {

          Alert.alert(
            "Check your email",
            "Your LifeOS account has been created. Verify your email, then sign in.",
            [
              {
                text: "Go to Sign In",
                onPress: onLogin,
              },
            ]
          );

          return;
        }


        /*
         * If email confirmation is disabled,
         * a session may be created immediately.
         */

        onLogin?.();

      } catch (error) {

        console.error(
          "Signup error:",
          error
        );


        Alert.alert(
          "Couldn't create account",
          getSignupErrorMessage(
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
          "Google signup error:",
          error
        );


        Alert.alert(
          "Google sign up failed",
          error?.message ||
            "Please try again."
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

          {/* =================================================
              HEADING
          ================================================= */}

          <View
            style={styles.headingArea}
          >

            <Text
              style={styles.heading}
            >
              Create your account 🌱
            </Text>


            <Text
              style={styles.quote}
            >
              Set things once. Let LifeOS remember.
            </Text>

          </View>


          {/* =================================================
              MODE SWITCH
          ================================================= */}

          <View
            style={styles.modeSwitch}
          >

            <Pressable
              style={
                styles.modeInactive
              }
              onPress={onLogin}
            >

              <Text
                style={
                  styles.modeInactiveText
                }
              >
                Sign In
              </Text>

            </Pressable>


            <View
              style={styles.modeActive}
            >

              <Text
                style={
                  styles.modeActiveText
                }
              >
                Sign Up
              </Text>

            </View>

          </View>


          {/* =================================================
              NAME
          ================================================= */}

          <View
            style={styles.fieldGroup}
          >

            <Text
              style={styles.label}
            >
              Full name
            </Text>


            <View
              style={styles.inputBox}
            >

              <Ionicons
                name="person-outline"
                size={19}
                color={MUTED}
              />


              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Your name"
                placeholderTextColor="#A19BAB"
                autoCapitalize="words"
                returnKeyType="next"
                style={styles.input}
              />

            </View>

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
                onChangeText={setPassword}
                placeholder="Create a password"
                placeholderTextColor="#A19BAB"
                secureTextEntry={
                  !showPassword
                }
                returnKeyType="next"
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


            <View
              style={
                styles.requirements
              }
            >

              <Requirement
                valid={
                  passwordHasLength
                }
                text="At least 8 characters"
              />

              <Requirement
                valid={
                  passwordHasNumber
                }
                text="At least one number"
              />

            </View>

          </View>


          {/* =================================================
              CONFIRM
          ================================================= */}

          <View
            style={styles.fieldGroup}
          >

            <Text
              style={styles.label}
            >
              Confirm password
            </Text>


            <View
              style={[
                styles.inputBox,
                confirmPassword.length > 0 &&
                  !passwordsMatch &&
                  styles.inputError,
              ]}
            >

              <Ionicons
                name="shield-checkmark-outline"
                size={19}
                color={MUTED}
              />


              <TextInput
                value={
                  confirmPassword
                }
                onChangeText={
                  setConfirmPassword
                }
                placeholder="Repeat your password"
                placeholderTextColor="#A19BAB"
                secureTextEntry={
                  !showConfirmPassword
                }
                returnKeyType="done"
                style={styles.input}
              />


              <Pressable
                onPress={() =>
                  setShowConfirmPassword(
                    !showConfirmPassword
                  )
                }
                hitSlop={10}
              >

                <Ionicons
                  name={
                    showConfirmPassword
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
              CREATE
          ================================================= */}

          <Pressable
            style={[
              styles.primaryButton,
              !validAccount &&
                styles.primaryButtonDisabled,
            ]}
            disabled={
              !validAccount ||
              loading
            }
            onPress={
              handleCreateAccount
            }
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
                  Create Account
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
              GOOGLE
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
              LOGIN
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
              Already have an account?
            </Text>


            <Pressable
              onPress={onLogin}
            >

              <Text
                style={
                  styles.bottomLinkAccent
                }
              >
                Sign In
              </Text>

            </Pressable>

          </View>


          <Text
            style={styles.terms}
          >
            By creating an account, you agree to our{" "}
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
   PASSWORD REQUIREMENT
===================================================== */

function Requirement({
  valid,
  text,
}) {

  return (
    <View
      style={
        styles.requirementRow
      }
    >

      <Ionicons
        name={
          valid
            ? "checkmark-circle"
            : "ellipse-outline"
        }
        size={14}
        color={
          valid
            ? GREEN
            : "#AAA3B5"
        }
      />


      <Text
        style={
          styles.requirementText
        }
      >
        {text}
      </Text>

    </View>
  );
}


/* =====================================================
   ERROR MESSAGE
===================================================== */

function getSignupErrorMessage(
  error
) {

  const message =
    error?.message ||
    "";


  if (
    message
      .toLowerCase()
      .includes(
        "already registered"
      )
  ) {
    return (
      "An account with this email already exists."
    );
  }


  if (
    message
      .toLowerCase()
      .includes(
        "user already registered"
      )
  ) {
    return (
      "An account with this email already exists."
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
      paddingTop: 10,
      paddingBottom: 8,
    },

    headingArea: {
      alignItems: "center",
      marginTop: 65,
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
      color: "#FFFFFF",
      fontSize: 13,
      fontWeight: "700",
    },

    modeInactive: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 21,
    },

    modeInactiveText: {
      color: "#666072",
      fontSize: 13,
      fontWeight: "600",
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

    inputError: {
      borderColor: "#E69393",
    },

    input: {
      flex: 1,
      marginLeft: 9,
      marginRight: 7,
      paddingVertical: 0,
      fontSize: 14,
      color: BLACK,
    },

    requirements: {
      marginTop: 6,
      paddingLeft: 1,
    },

    requirementRow: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 3,
    },

    requirementText: {
      marginLeft: 6,
      fontSize: 10.5,
      color: "#817B8A",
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

    primaryButtonDisabled: {
      opacity: 0.42,
    },

    primaryButtonText: {
      fontSize: 16,
      fontWeight: "700",
      color: "#FFFFFF",
    },

    dividerRow: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 17,
      marginBottom: 15,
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

    bottomLinkRow: {
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      marginTop: 13,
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
      marginTop: 9,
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