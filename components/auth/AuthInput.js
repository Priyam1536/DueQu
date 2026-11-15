import React from "react";
import { View, TextInput, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { authTokens } from "../../theme/authTokens";

export default function AuthInput({
  icon,
  placeholder,
  value,
  onChangeText,
  isFocused = false,
  onFocus,
  onBlur,
  isValid = false,
  rightAction,
  secureTextEntry = false,
  autoCapitalize = "none",
  autoCorrect = false,
  keyboardType = "default",
  style,
}) {
  const content = (
    <View style={styles.inputInner}>
      {icon && <View style={styles.inputIconContainer}>{icon}</View>}
      <TextInput
        style={styles.textInput}
        placeholder={placeholder}
        placeholderTextColor={authTokens.colors.textPlaceholder}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        autoCapitalize={autoCapitalize}
        autoCorrect={autoCorrect}
        keyboardType={keyboardType}
        onFocus={onFocus}
        onBlur={onBlur}
      />
      {isValid && (
        <View style={styles.validCheckCircle}>
          <Ionicons
            name="checkmark-circle-outline"
            size={15}
            color={authTokens.colors.validCheckCircle}
          />
        </View>
      )}
      {rightAction}
    </View>
  );

  return (
    <View style={[styles.inputWrapper, style]}>
      {isFocused ? (
        <LinearGradient
          colors={authTokens.colors.inputFocusRing}
          locations={authTokens.colors.inputFocusRingLocations}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.inputSelectedRing}
        >
          {content}
        </LinearGradient>
      ) : (
        <View style={styles.inputUnfocused}>
          {content}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  inputWrapper: {
    marginBottom: 10,
  },
  inputSelectedRing: {
    height: authTokens.dimensions.inputHeight,
    borderRadius: authTokens.dimensions.inputRadius,
    padding: 2,
    ...authTokens.shadows.inputFocused,
  },
  inputUnfocused: {
    height: authTokens.dimensions.inputHeight,
    borderRadius: authTokens.dimensions.inputRadius,
    backgroundColor: authTokens.colors.inputBgUnfocused,
    borderWidth: 1,
    borderColor: authTokens.colors.inputBorderUnfocused,
    ...authTokens.shadows.inputUnfocused,
  },
  inputInner: {
    flex: 1,
    backgroundColor: authTokens.colors.inputInnerBg,
    borderRadius: authTokens.dimensions.inputInnerRadius,
    flexDirection: "row",
    alignItems: "center",
  },
  inputIconContainer: {
    width: 52,
    alignItems: "center",
    justifyContent: "center",
  },
  textInput: {
    flex: 1,
    height: "100%",
    fontSize: authTokens.typography.inputTextSize,
    color: authTokens.colors.textInput,
    fontWeight: "400",
  },
  validCheckCircle: {
    width: 21,
    height: 21,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: authTokens.colors.validCheckCircle,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
});
