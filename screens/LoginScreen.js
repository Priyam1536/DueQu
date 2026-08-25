import React, { useState } from "react";

import {
  View,
  Text,
  ScrollView,
  TextInput,
  Pressable,
} from "react-native";
import {
  SafeAreaView,
} from "react-native-safe-area-context";

import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";

import { styles } from "../theme/styles";

export default function LoginScreen({
  theme,
  onLogin,
}) {
  const [showPassword, setShowPassword] =
    useState(false);

  return (
    <LinearGradient
      colors={[
        "#F8F6FF",
        "#F0EDFF",
        "#FFFFFF",
      ]}
      style={styles.loginContainer}
    >

      {/* Decorative blobs */}

      <View style={styles.loginBlobTop} />
      <View style={styles.loginBlobBottom} />

      <SafeAreaView style={styles.loginSafe}>
        <ScrollView
          contentContainerStyle={styles.loginContent}
          showsVerticalScrollIndicator={false}
        >

          {/* Back */}

          <View style={styles.loginBack}>
            <Ionicons
              name="arrow-back"
              size={22}
              color="#202124"
            />
          </View>


          {/* Header */}

          <View style={styles.loginHeader}>
            <Text style={styles.loginTitle}>
              Welcome back 👋
            </Text>

            <Text style={styles.loginSubtitle}>
              Glad to see you again
            </Text>
          </View>


          {/* Sign In / Sign Up */}

          <View style={styles.authSwitcher}>

            <View style={styles.authActive}>
              <Text style={styles.authActiveText}>
                Sign In
              </Text>
            </View>

            <Pressable>
              <Text style={styles.authInactiveText}>
                Sign Up
              </Text>
            </Pressable>

          </View>


          {/* Email */}

          <View style={styles.inputContainer}>
            <Ionicons
              name="person-outline"
              size={20}
              color="#77738A"
            />

            <TextInput
              placeholder="Email or phone"
              placeholderTextColor="#8A879A"
              style={styles.input}
              keyboardType="email-address"
            />
          </View>


          {/* Password */}

          <View style={styles.inputContainer}>
            <Ionicons
              name="lock-closed-outline"
              size={20}
              color="#77738A"
            />

            <TextInput
              placeholder="Password"
              placeholderTextColor="#8A879A"
              secureTextEntry={!showPassword}
              style={styles.input}
            />

            <Pressable
              onPress={() =>
                setShowPassword(!showPassword)
              }
            >
              <Ionicons
                name={
                  showPassword
                    ? "eye-outline"
                    : "eye-off-outline"
                }
                size={20}
                color="#77738A"
              />
            </Pressable>
          </View>


          {/* Options */}

          <View style={styles.loginOptions}>

            <View style={styles.keepSigned}>
              <View style={styles.checkCircle}>
                <Ionicons
                  name="checkmark"
                  size={12}
                  color="#FFFFFF"
                />
              </View>

              <Text style={styles.smallText}>
                Keep me signed in
              </Text>
            </View>

            <Pressable>
              <Text style={styles.forgotText}>
                Forgot?
              </Text>
            </Pressable>

          </View>


          {/* Login button */}

          <Pressable onPress={onLogin}>
            <LinearGradient
              colors={[
                "#6355FF",
                "#8D4DFF",
              ]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.loginButton}
            >
              <Text style={styles.loginButtonText}>
                Sign In
              </Text>

              <Ionicons
                name="arrow-forward"
                size={19}
                color="white"
              />
            </LinearGradient>
          </Pressable>


          {/* Divider */}

          <View style={styles.dividerRow}>
            <View style={styles.divider} />

            <Text style={styles.orText}>
              or continue with
            </Text>

            <View style={styles.divider} />
          </View>


          {/* Google */}

          <Pressable style={styles.googleButton}>
            <Text style={styles.googleG}>
              G
            </Text>

            <Text style={styles.googleText}>
              Continue with Google
            </Text>
          </Pressable>


          {/* Terms */}

          <Text style={styles.terms}>
            By continuing you agree to our{"\n"}

            <Text style={styles.termsBold}>
              Terms
            </Text>

            {" · "}

            <Text style={styles.termsBold}>
              Privacy Policy
            </Text>
          </Text>

        </ScrollView>
      </SafeAreaView>

    </LinearGradient>
  );
}