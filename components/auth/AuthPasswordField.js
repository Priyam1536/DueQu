import React, { useState } from "react";
import { Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AuthInput from "./AuthInput";
import { authTokens } from "../../theme/authTokens";

export default function AuthPasswordField({
  placeholder = "Password",
  value,
  onChangeText,
  isFocused = false,
  onFocus,
  onBlur,
  style,
}) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <AuthInput
      icon={<Ionicons name="lock-closed-outline" size={21} color="#111820" />}
      placeholder={placeholder}
      value={value}
      onChangeText={onChangeText}
      secureTextEntry={!showPassword}
      autoCapitalize="none"
      autoCorrect={false}
      isFocused={isFocused}
      onFocus={onFocus}
      onBlur={onBlur}
      style={style}
      rightAction={
        <Pressable
          style={styles.eyeBtn}
          onPress={() => setShowPassword((prev) => !prev)}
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
      }
    />
  );
}

const styles = StyleSheet.create({
  eyeBtn: {
    width: 52,
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
});
