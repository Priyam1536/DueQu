import React, { useState } from "react";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";

import SplashScreen from "./screens/SplashScreen";
import OnboardingScreen from "./screens/onboarding/OnboardingScreen";
import LoginScreen from "./screens/auth/LoginScreen";

export default function App() {
  const [currentScreen, setCurrentScreen] = useState("splash");

  if (currentScreen === "splash") {
    return (
      <>
        <StatusBar
          style="dark"
          backgroundColor="#F8F7FF"
          translucent
        />

        <SplashScreen
          onFinish={() => {
            setCurrentScreen("onboarding");
          }}
        />
      </>
    );
  }

  if (currentScreen === "onboarding") {
    return (
      <>
        <StatusBar
          style="dark"
          backgroundColor="#F8F7FF"
          translucent
        />

        <OnboardingScreen
          onFinish={() => {
            setCurrentScreen("login");
          }}
        />
      </>
    );
  }

  return (
    <>
      <StatusBar
        style="dark"
        backgroundColor="#F8F7FF"
        translucent
      />

      <View style={{ flex: 1 }}>
        <LoginScreen />
      </View>
    </>
  );
}