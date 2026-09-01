import React, {
  useState,
} from "react";

import {
  ActivityIndicator,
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
  sendPasswordResetEmail,
} from "../../services/authService";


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
    loading,
    setLoading,
  ] = useState(false);

  const [
    sent,
    setSent,
  ] = useState(false);


  const handleReset =
    async () => {

      const cleanEmail =
        email
          .trim()
          .toLowerCase();


      if (!cleanEmail) {

        Alert.alert(
          "Email required",
          "Enter the email associated with your LifeOS account."
        );

        return;
      }


      try {

        setLoading(true);


        await sendPasswordResetEmail(
          cleanEmail
        );


        setSent(true);

      } catch (error) {

        console.error(
          "Password reset error:",
          error
        );


        Alert.alert(
          "Couldn't send reset email",
          error?.message ||
            "Please try again."
        );

      } finally {

        setLoading(false);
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
      >

        <ScrollView
          contentContainerStyle={
            styles.content
          }
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >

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


          <View
            style={
              styles.headingArea
            }
          >

            <Text
              style={styles.heading}
            >
              {sent
                ? "Check your email"
                : "Forgot your password?"}
            </Text>


            <Text
              style={styles.quote}
            >
              {sent
                ? "We've sent recovery instructions to your email."
                : "Let's get you back into your LifeOS."}
            </Text>

          </View>


          {!sent ? (

            <>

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
                    style={styles.input}
                  />

                </View>

              </View>


              <Pressable
                style={[
                  styles.primaryButton,
                  loading &&
                    styles.disabled,
                ]}
                onPress={
                  handleReset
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
                        styles.primaryText
                      }
                    >
                      Send reset email
                    </Text>

                    <Ionicons
                      name="arrow-forward"
                      size={20}
                      color="#FFFFFF"
                    />
                  </>

                )}

              </Pressable>

            </>

          ) : (

            <View
              style={
                styles.successBox
              }
            >

              <View
                style={
                  styles.successIcon
                }
              >

                <Ionicons
                  name="mail-open-outline"
                  size={25}
                  color={PURPLE}
                />

              </View>


              <Text
                style={
                  styles.successTitle
                }
              >
                Recovery email sent
              </Text>


              <Text
                style={
                  styles.successText
                }
              >
                Open the email and follow the
                recovery link to choose your new password.
              </Text>

            </View>

          )}


          <Pressable
            style={
              styles.backLink
            }
            onPress={onBack}
          >

            <Text
              style={
                styles.backText
              }
            >
              Back to
            </Text>


            <Text
              style={
                styles.backAccent
              }
            >
              Sign In
            </Text>

          </Pressable>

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

    content: {
      flexGrow: 1,
      justifyContent: "center",
      paddingHorizontal: 27,
      paddingTop: 24,
      paddingBottom: 35,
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
      marginBottom: 18,
    },

    headingArea: {
      alignItems: "center",
      marginBottom: 20,
    },

    heading: {
      fontSize: 29,
      lineHeight: 35,
      fontWeight: "800",
      color: BLACK,
      letterSpacing: -1,
      textAlign: "center",
    },

    quote: {
      marginTop: 7,
      maxWidth: 300,
      fontSize: 14,
      lineHeight: 20,
      color: MUTED,
      fontStyle: "italic",
      textAlign: "center",
    },

    fieldGroup: {
      marginTop: 12,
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
      fontSize: 14,
      color: BLACK,
    },

    primaryButton: {
      height: 55,
      marginTop: 21,
      borderRadius: 28,
      backgroundColor: "#171720",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      columnGap: 10,
    },

    primaryText: {
      color: "#FFFFFF",
      fontSize: 15,
      fontWeight: "700",
    },

    disabled: {
      opacity: 0.65,
    },

    successBox: {
      marginTop: 10,
      padding: 24,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: BORDER,
      backgroundColor:
        "rgba(255,255,255,0.72)",
      alignItems: "center",
    },

    successIcon: {
      width: 55,
      height: 55,
      borderRadius: 20,
      backgroundColor:
        "rgba(98,66,232,0.10)",
      alignItems: "center",
      justifyContent: "center",
    },

    successTitle: {
      marginTop: 13,
      fontSize: 16,
      fontWeight: "800",
      color: BLACK,
    },

    successText: {
      marginTop: 6,
      fontSize: 11.5,
      lineHeight: 18,
      color: MUTED,
      textAlign: "center",
    },

    backLink: {
      flexDirection: "row",
      justifyContent: "center",
      marginTop: 18,
    },

    backText: {
      fontSize: 11.5,
      color: MUTED,
    },

    backAccent: {
      marginLeft: 5,
      fontSize: 11.5,
      fontWeight: "700",
      color: PURPLE,
    },

  });