import React, {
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
  AuthProvider,
  useAuth,
} from "./context/AuthContext";

import {
  ReminderProvider,
} from "./context/ReminderContext";


import {
  lightTheme,
  darkTheme,
} from "./theme/theme";


export default function App() {

  return (
    <SafeAreaProvider>

      <AuthProvider>

        <ReminderProvider>

          <AppContent />

        </ReminderProvider>

      </AuthProvider>

    </SafeAreaProvider>
  );
}


function AppContent() {

  const {
    loading:
      authLoading,

    isAuthenticated,

    user,
  } = useAuth();


  const [
    screen,
    setScreen,
  ] = useState("splash");


  const [
    mainScreen,
    setMainScreen,
  ] = useState("home");


  const [
    darkMode,
    setDarkMode,
  ] = useState(false);


  const theme =
    darkMode
      ? darkTheme
      : lightTheme;


  /*
   * Don't show login while Supabase is still
   * restoring an existing session.
   */

  if (
    authLoading &&
    screen === "login"
  ) {

    return (
      <View
        style={[
          styles.loadingScreen,
          {
            backgroundColor:
              theme.background,
          },
        ]}
      />
    );
  }


  /* =====================================================
     SPLASH
  ===================================================== */

  if (
    screen === "splash"
  ) {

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
            setScreen(
              "onboarding"
            )
          }
        />

      </>
    );
  }


  /* =====================================================
     ONBOARDING
  ===================================================== */

  if (
    screen === "onboarding"
  ) {

    return (
      <>
        <StatusBar
          style="dark"
          backgroundColor="#F8F7FF"
          translucent={false}
          animated
        />

        <OnboardingScreen

          onFinish={() => {

            if (
              isAuthenticated
            ) {

              setMainScreen(
                "home"
              );

              setScreen(
                "main"
              );

            } else {

              setScreen(
                "login"
              );

            }

          }}

        />

      </>
    );
  }


  /* =====================================================
     LOGIN
  ===================================================== */

  if (
    screen === "login"
  ) {

    return (
      <>
        <StatusBar
          style="dark"
          backgroundColor="#F8F7FF"
          translucent={false}
          animated
        />

        <LoginScreen

          onSignUp={() =>
            setScreen(
              "signup"
            )
          }

          onForgotPassword={() =>
            setScreen(
              "forgot"
            )
          }

          onLogin={() => {

            setMainScreen(
              "home"
            );

            setScreen(
              "main"
            );

          }}

        />

      </>
    );
  }


  /* =====================================================
     SIGN UP
  ===================================================== */

  if (
    screen === "signup"
  ) {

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
            setScreen(
              "login"
            )
          }

        />

      </>
    );
  }


  /* =====================================================
     FORGOT PASSWORD
  ===================================================== */

  if (
    screen === "forgot"
  ) {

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
            setScreen(
              "login"
            )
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
            setMainScreen(
              "home"
            )
          }

          onDone={() =>
            setMainScreen(
              "home"
            )
          }

        />

      </MainShell>
    );
  }


  /* =====================================================
     MAIN APP
  ===================================================== */

  if (
    screen === "main"
  ) {

    return (
      <MainShell
        theme={theme}
      >

        {mainScreen === "home" && (

          <HomeScreen
            theme={theme}

            savedAccount={{
              name:
                user
                  ?.user_metadata
                  ?.name ||
                user
                  ?.email
                  ?.split("@")[0] ||
                "there",

              email:
                user?.email ||
                "",
            }}

            onAdd={() =>
              setMainScreen(
                "add"
              )
            }

            onProfile={() =>
              setMainScreen(
                "profile"
              )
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

            darkMode={
              darkMode
            }

            setDarkMode={
              setDarkMode
            }

            savedAccount={{
              name:
                user
                  ?.user_metadata
                  ?.name ||
                user
                  ?.email
                  ?.split("@")[0] ||
                "User",

              email:
                user?.email ||
                "",
            }}

            onLogout={() => {

              setMainScreen(
                "home"
              );

              setScreen(
                "login"
              );

            }}

          />

        )}


        <BottomNavigation

          active={
            mainScreen
          }

          setScreen={
            setMainScreen
          }

          theme={
            theme
          }

        />

      </MainShell>
    );
  }


  return null;
}


/* =====================================================
   MAIN SHELL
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

      {/* TOP */}

      <View
        pointerEvents="none"
        style={[
          styles.topBlob,
          {
            backgroundColor:
              theme.blobOne,
          },
        ]}
      />


      <View
        pointerEvents="none"
        style={[
          styles.topBlobSoft,
          {
            backgroundColor:
              theme.blobTwo,
          },
        ]}
      />


      {/* BOTTOM */}

      <View
        pointerEvents="none"
        style={[
          styles.bottomBlob,
          {
            backgroundColor:
              theme.blobTwo,
          },
        ]}
      />


      <View
        pointerEvents="none"
        style={[
          styles.bottomBlobSoft,
          {
            backgroundColor:
              theme.blobOne,
          },
        ]}
      />


      {/* STATUS BAR */}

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
        style={
          styles.safeArea
        }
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

    loadingScreen: {
      flex: 1,
    },


    shell: {
      flex: 1,
      overflow: "hidden",
    },


    safeArea: {
      flex: 1,
      backgroundColor:
        "transparent",
    },


    topBlob: {
      position: "absolute",

      width: 450,
      height: 350,

      top: -235,
      left: -165,

      borderBottomRightRadius:
        450,
    },


    topBlobSoft: {
      position: "absolute",

      width: 320,
      height: 260,

      top: -160,
      left: -95,

      borderBottomRightRadius:
        320,

      opacity: 0.48,
    },


    bottomBlob: {
      position: "absolute",

      width: 480,
      height: 390,

      right: -190,
      bottom: -285,

      borderTopLeftRadius:
        480,
    },


    bottomBlobSoft: {
      position: "absolute",

      width: 330,
      height: 280,

      right: -125,
      bottom: -190,

      borderTopLeftRadius:
        330,

      opacity: 0.48,
    },

  });