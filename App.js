import React, { useState } from "react";

import {
  StatusBar,
} from "react-native";
import {
  SafeAreaProvider,
  SafeAreaView,
} from "react-native-safe-area-context";

import SplashScreen from "./screens/SplashScreen";
import LoginScreen from "./screens/LoginScreen";
import HomeScreen from "./screens/HomeScreen";
import AddReminderScreen from "./screens/AddReminderScreen";
import TimelineScreen from "./screens/TimelineScreen";
import ProfileScreen from "./screens/ProfileScreen";

import BottomNavigation from "./components/BottomNavigation";

import {
  lightTheme,
  darkTheme,
} from "./theme/theme";

import { styles } from "./theme/styles";

export default function App() {
  const [screen, setScreen] = useState("splash");
  const [darkMode, setDarkMode] = useState(false);
  

  const theme = darkMode
    ? darkTheme
    : lightTheme;

    if (screen === "splash") {
  return (
    <SplashScreen
      onFinish={() => setScreen("login")}
    />
  );
}

  if (screen === "login") {
    return (
      <SafeAreaProvider>
        <StatusBar
          barStyle={
            darkMode
              ? "light-content"
              : "dark-content"
          }
        />

        <SafeAreaView
          style={styles.safeArea}
          edges={["top", "left", "right"]}
        >
          <LoginScreen
            theme={theme}
            onLogin={() => setScreen("home")}
          />
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar
        barStyle={
          darkMode
            ? "light-content"
            : "dark-content"
        }
      />

      <SafeAreaView
        style={[
          styles.safeArea,
          {
            backgroundColor:
              theme.background,
          },
        ]}
        edges={["top", "left", "right"]}
      >
        {screen === "home" && (
          <HomeScreen
            theme={theme}
            onAdd={() => setScreen("add")}
          />
        )}

        {screen === "timeline" && (
          <TimelineScreen
            theme={theme}
          />
        )}

        {screen === "add" && (
          <AddReminderScreen
            theme={theme}
          />
        )}

        {screen === "profile" && (
          <ProfileScreen
            theme={theme}
            darkMode={darkMode}
            setDarkMode={setDarkMode}
          />
        )}

        <BottomNavigation
          active={screen}
          setScreen={setScreen}
          theme={theme}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
  
} 