import React, {
  useState,
} from "react";

import {
  Alert,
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
  getAccount,
  saveAccount,
} from "../../utils/authStorage";


const PURPLE = "#6242E8";
const BG = "#F8F7FF";
const BLACK = "#111118";
const MUTED = "#777281";
const BORDER = "#DED9E8";


export default function ForgotPasswordScreen({
  onBack,
}) {

  const [
    email,
    setEmail,
  ] = useState("");

  const [
    newPassword,
    setNewPassword,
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


  /* =====================================================
     RESET PASSWORD
  ===================================================== */

  const handleResetPassword = async () => {

    const cleanEmail =
      email.trim().toLowerCase();


    if (!cleanEmail) {
      Alert.alert(
        "Email required",
        "Enter the email you used to create your LifeOS account."
      );

      return;
    }


    if (!newPassword) {
      Alert.alert(
        "Password required",
        "Create a new password."
      );

      return;
    }


    if (newPassword.length < 8) {
      Alert.alert(
        "Password too short",
        "Your password must contain at least 8 characters."
      );

      return;
    }


    if (!/\d/.test(newPassword)) {
      Alert.alert(
        "Password needs a number",
        "Add at least one number to your new password."
      );

      return;
    }


    if (newPassword !== confirmPassword) {
      Alert.alert(
        "Passwords don't match",
        "Make sure both password fields are the same."
      );

      return;
    }


    try {

      setLoading(true);


      const account =
        await getAccount();


      if (!account) {

        Alert.alert(
          "No account found",
          "Create a LifeOS account before resetting your password."
        );

        return;
      }


      const savedEmail =
        account.email
          ?.trim()
          .toLowerCase();


      if (
        cleanEmail !==
        savedEmail
      ) {

        Alert.alert(
          "Account not found",
          "That email doesn't match the LifeOS account stored on this device."
        );

        return;
      }


      const updatedAccount = {
        ...account,

        password:
          newPassword,
      };


      const saved =
        await saveAccount(
          updatedAccount
        );


      if (!saved) {

        Alert.alert(
          "Couldn't update password",
          "Something went wrong while saving your new password."
        );

        return;
      }


      Alert.alert(
        "Password updated",
        "Your LifeOS password has been changed successfully.",
        [
          {
            text: "Back to Sign In",
            onPress: () => {
              onBack?.();
            },
          },
        ]
      );

    } catch (error) {

      console.error(
        "Password reset error:",
        error
      );

      Alert.alert(
        "Something went wrong",
        "LifeOS couldn't update your password right now."
      );

    } finally {

      setLoading(false);

    }
  };


  return (
    <View
      style={styles.root}
    >

      {/* =================================================
          BACKGROUND
      ================================================= */}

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
      >

        <ScrollView
          contentContainerStyle={
            styles.content
          }
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >

          {/* =================================================
              BACK
          ================================================= */}

          <Pressable
            style={styles.backButton}
            onPress={onBack}
            hitSlop={10}
          >

            <Ionicons
              name="arrow-back"
              size={20}
              color={BLACK}
            />

          </Pressable>


          {/* =================================================
              HEADING
          ================================================= */}

          <View
            style={styles.headingArea}
          >

            <Text
              style={styles.heading}
            >
              Reset your password
            </Text>


            <Text
              style={styles.quote}
            >
              A fresh start for your LifeOS account.
            </Text>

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
                onChangeText={
                  setEmail
                }
                placeholder="you@example.com"
                placeholderTextColor="#A19BAB"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                style={
                  styles.input
                }
              />

            </View>

          </View>


          {/* =================================================
              NEW PASSWORD
          ================================================= */}

          <View
            style={styles.fieldGroup}
          >

            <Text
              style={styles.label}
            >
              New password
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
                value={
                  newPassword
                }
                onChangeText={
                  setNewPassword
                }
                placeholder="Create a new password"
                placeholderTextColor="#A19BAB"
                secureTextEntry={
                  !showPassword
                }
                style={
                  styles.input
                }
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


            <Text
              style={
                styles.helper
              }
            >
              At least 8 characters and one number.
            </Text>

          </View>


          {/* =================================================
              CONFIRM PASSWORD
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
              style={styles.inputBox}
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
                placeholder="Repeat your new password"
                placeholderTextColor="#A19BAB"
                secureTextEntry={
                  !showConfirmPassword
                }
                style={
                  styles.input
                }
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
              RESET
          ================================================= */}

          <Pressable
            style={[
              styles.primaryButton,
              loading &&
                styles.disabledButton,
            ]}
            onPress={
              handleResetPassword
            }
            disabled={loading}
          >

            <Text
              style={
                styles.primaryButtonText
              }
            >
              {loading
                ? "Updating..."
                : "Update password"}
            </Text>


            {!loading && (
              <Ionicons
                name="arrow-forward"
                size={21}
                color="#FFFFFF"
              />
            )}

          </Pressable>


          <Pressable
            style={
              styles.backLink
            }
            onPress={onBack}
          >

            <Text
              style={
                styles.backLinkText
              }
            >
              Remember your password?
            </Text>


            <Text
              style={
                styles.backLinkAccent
              }
            >
              Sign in
            </Text>

          </Pressable>


          <Text
            style={styles.note}
          >
            For now, password recovery works locally on
            this device. Online account recovery will be
            added with backend authentication.
          </Text>

        </ScrollView>

      </KeyboardAvoidingView>

    </View>
  );
}


const styles =
  StyleSheet.create({

    root: {
      flex: 1,
      backgroundColor: BG,
      overflow: "hidden",
    },


    topBlob: {
      position: "absolute",

      width: 310,
      height: 210,

      top: -120,
      right: -110,

      backgroundColor:
        "rgba(183,157,255,0.48)",

      borderBottomLeftRadius: 200,
    },


    bottomBlob: {
      position: "absolute",

      width: 270,
      height: 200,

      bottom: -130,
      left: -130,

      backgroundColor:
        "rgba(190,169,255,0.25)",

      borderTopRightRadius: 200,
    },


    keyboard: {
      flex: 1,
    },


    content: {
      flexGrow: 1,

      paddingHorizontal: 27,

      paddingTop: 25,

      paddingBottom: 35,

      justifyContent:
        "center",
    },


    backButton: {
      width: 43,
      height: 43,

      borderRadius: 22,

      backgroundColor:
        "rgba(255,255,255,0.70)",

      borderWidth: 1,

      borderColor:
        "rgba(255,255,255,0.90)",

      alignItems: "center",
      justifyContent: "center",

      marginBottom: 12,
    },


    headingArea: {
      alignItems: "center",

      marginBottom: 20,
    },


    heading: {
      color: BLACK,

      fontSize: 30,

      lineHeight: 36,

      fontWeight: "800",

      letterSpacing: -1.1,

      textAlign: "center",
    },


    quote: {
      marginTop: 7,

      maxWidth: 300,

      fontSize: 14,

      lineHeight: 20,

      fontStyle: "italic",

      fontWeight: "500",

      color: MUTED,

      textAlign: "center",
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
      height: 52,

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


    helper: {
      marginTop: 5,

      fontSize: 10,

      color: MUTED,
    },


    primaryButton: {
      height: 55,

      borderRadius: 28,

      marginTop: 22,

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
      opacity: 0.55,
    },


    primaryButtonText: {
      fontSize: 15,

      fontWeight: "700",

      color: "#FFFFFF",
    },


    backLink: {
      flexDirection: "row",

      justifyContent:
        "center",

      alignItems: "center",

      marginTop: 16,
    },


    backLinkText: {
      fontSize: 11.5,

      color: MUTED,
    },


    backLinkAccent: {
      marginLeft: 5,

      fontSize: 11.5,

      fontWeight: "700",

      color: PURPLE,
    },


    note: {
      marginTop: 20,

      paddingHorizontal: 14,

      fontSize: 9.5,

      lineHeight: 14,

      textAlign: "center",

      color: "#97919F",
    },

  });