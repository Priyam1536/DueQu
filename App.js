import React, {
  useEffect,
  useState,
} from "react";

import {
  View,
  StyleSheet,
} from "react-native";

import {
  StatusBar,
} from "expo-status-bar";

import {
  SafeAreaProvider,
  SafeAreaView,
} from "react-native-safe-area-context";


import SplashScreen
  from "./screens/SplashScreen";

import OnboardingScreen
  from "./screens/onboarding/OnboardingScreen";

import LoginScreen
  from "./screens/auth/LoginScreen";

import SignupScreen
  from "./screens/auth/SignupScreen";

import ForgotPasswordScreen
  from "./screens/auth/ForgotPasswordScreen";

import HomeScreen
  from "./screens/HomeScreen";

import AddReminderScreen
  from "./screens/AddReminderScreen";

import TimelineScreen
  from "./screens/TimelineScreen";

import ProfileScreen
  from "./screens/ProfileScreen";

import BottomNavigation
  from "./components/BottomNavigation";


import {
  ReminderProvider,
} from "./context/ReminderContext";

import {
  saveAccount,
  getAccount,
} from "./utils/authStorage";

import {
  lightTheme,
  darkTheme,
} from "./theme/theme";


export default function App() {
  return (
    <SafeAreaProvider>
      <ReminderProvider>
        <AppContent />
      </ReminderProvider>
    </SafeAreaProvider>
  );
}


function AppContent() {

  const [screen, setScreen] =
    useState("splash");

  const [mainScreen, setMainScreen] =
    useState("home");

  const [savedAccount, setSavedAccount] =
    useState(null);

  const [darkMode, setDarkMode] =
    useState(false);


  const theme =
    darkMode
      ? darkTheme
      : lightTheme;


  useEffect(() => {

    async function loadAccount() {

      const account =
        await getAccount();

      setSavedAccount(account);
    }

    loadAccount();

  }, []);


  /* =====================================================
     SPLASH
  ===================================================== */

  if (screen === "splash") {

    return (
      <>
        <StatusBar
          style="dark"
          backgroundColor="#F8F7FF"
          translucent={false}
          animated
        />

        <SplashScreen
          onFinish={() =>
            setScreen("onboarding")
          }
        />
      </>
    );
  }


  /* =====================================================
     ONBOARDING
  ===================================================== */

  if (screen === "onboarding") {

    return (
      <>
        <StatusBar
          style="dark"
          backgroundColor="#F8F7FF"
          translucent={false}
          animated
        />

        <OnboardingScreen
          onFinish={() =>
            setScreen("login")
          }
        />
      </>
    );
  }


  /* =====================================================
     LOGIN
  ===================================================== */

  if (screen === "login") {

    return (
      <>
        <StatusBar
          style="dark"
          backgroundColor="#F8F7FF"
          translucent={false}
          animated
        />

        <LoginScreen
          savedAccount={savedAccount}

          onSignUp={() =>
            setScreen("signup")
          }

          onForgotPassword={() =>
            setScreen("forgot")
          }

          onLogin={() => {
            setMainScreen("home");
            setScreen("main");
          }}
        />
      </>
    );
  }


  /* =====================================================
     SIGN UP
  ===================================================== */

  if (screen === "signup") {

    return (
      <>
        <StatusBar
          style="dark"
          backgroundColor="#F8F7FF"
          translucent={false}
          animated
        />

        <SignupScreen
          onLogin={() =>
            setScreen("login")
          }

          onCreateAccount={
            async (account) => {

              const saved =
                await saveAccount(
                  account
                );

              if (saved) {

                setSavedAccount(
                  account
                );

                setScreen(
                  "login"
                );

              }
            }
          }
        />
      </>
    );
  }


  /* =====================================================
     FORGOT PASSWORD
  ===================================================== */

  if (screen === "forgot") {

    return (
      <>
        <StatusBar
          style="dark"
          backgroundColor="#F8F7FF"
          translucent={false}
          animated
        />

        <ForgotPasswordScreen
          onBack={() =>
            setScreen("login")
          }
        />
      </>
    );
  }


  /* =====================================================
     ADD REMINDER
  ===================================================== */

  if (
    screen === "main" &&
    mainScreen === "add"
  ) {

    return (
      <MainShell
        theme={theme}
      >

        <AddReminderScreen
          theme={theme}

          onBack={() =>
            setMainScreen("home")
          }

          onDone={() =>
            setMainScreen("home")
          }
        />

      </MainShell>
    );
  }


  /* =====================================================
     MAIN APP
  ===================================================== */

  if (screen === "main") {

    return (
      <MainShell
        theme={theme}
      >

        {mainScreen === "home" && (
          <HomeScreen
            theme={theme}
            savedAccount={savedAccount}

            onAdd={() =>
              setMainScreen("add")
            }

            onProfile={() =>
              setMainScreen("profile")
            }
          />
        )}


        {mainScreen === "timeline" && (
          <TimelineScreen
            theme={theme}
          />
        )}


        {mainScreen === "profile" && (
          <ProfileScreen
            theme={theme}

            darkMode={darkMode}

            setDarkMode={
              setDarkMode
            }

            savedAccount={
              savedAccount
            }

            onLogout={() => {
              setScreen("login");
              setMainScreen("home");
            }}
          />
        )}


        <BottomNavigation
          active={mainScreen}
          setScreen={setMainScreen}
          theme={theme}
        />

      </MainShell>
    );
  }


  return null;
}


/* =====================================================
   MAIN APP SHELL
===================================================== */

function MainShell({
  children,
  theme,
}) {

  const isDark =
    theme.mode === "dark";


  return (
    <View
      style={[
        styles.shell,
        {
          backgroundColor:
            theme.background,
        },
      ]}
    >

      {/* -------------------------------------------------
          SHARED ATMOSPHERE
      ------------------------------------------------- */}

      <View
        pointerEvents="none"
        style={[
          styles.shellBlobTop,
          {
            backgroundColor:
              theme.blobOne,
          },
        ]}
      />

      <View
        pointerEvents="none"
        style={[
          styles.shellBlobBottom,
          {
            backgroundColor:
              theme.blobTwo,
          },
        ]}
      />

      <View
        pointerEvents="none"
        style={[
          styles.shellBlobSmall,
          {
            backgroundColor:
              theme.blobOne,
          },
        ]}
      />


      {/* -------------------------------------------------
          STATUS BAR
          Transparent so the background continues into it.
      ------------------------------------------------- */}

      <StatusBar
        style={
          isDark
            ? "light"
            : "dark"
        }

        backgroundColor="transparent"

        translucent

        animated
      />


      <SafeAreaView
        style={[
          styles.safeArea,
          {
            backgroundColor:
              "transparent",
          },
        ]}

        edges={[
          "top",
          "left",
          "right",
        ]}
      >

        {children}

      </SafeAreaView>

    </View>
  );
}


const styles =
  StyleSheet.create({

    shell: {
      flex: 1,
      overflow: "hidden",
    },

    safeArea: {
      flex: 1,
    },

    shellBlobTop: {
      position: "absolute",

      width: 360,
      height: 290,

      top: -205,
      right: -125,

      borderBottomLeftRadius: 300,
    },

    shellBlobBottom: {
      position: "absolute",

      width: 390,
      height: 320,

      bottom: -235,
      left: -170,

      borderTopRightRadius: 330,
    },

    shellBlobSmall: {
      position: "absolute",

      width: 180,
      height: 160,

      top: 270,
      left: -125,

      borderTopRightRadius: 180,
      borderBottomRightRadius: 180,

      opacity: 0.55,
    },

  });