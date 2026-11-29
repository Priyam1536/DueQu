import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import SplashScreen from './screens/SplashScreen';
import OnboardingScreen from './screens/onboarding/OnboardingScreen';
import LoginScreen from './screens/auth/LoginScreen';
import SignupScreen from './screens/auth/SignupScreen';
import ForgotPasswordScreen from './screens/auth/ForgotPasswordScreen';

import HomeScreen from './screens/HomeScreen';
import ItemsScreen from './screens/ItemsScreen';
import CalendarScreen from './screens/CalendarScreen';
import InsightsScreen from './screens/InsightsScreen';
import ProfileScreen from './screens/ProfileScreen';
import AddReminderScreen from './screens/AddReminderScreen';
import AddItemModal from './screens/AddItemModal';
import BottomNavigation from './components/BottomNavigation';

import { ThemeProvider, useTheme } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ItemProvider } from './context/ItemContext';
import { ReminderProvider } from './context/ReminderContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFonts } from 'expo-font';

export default function App() {
  useFonts({
    'Syne-ExtraBold': require('./assets/fonts/Syne-ExtraBold.ttf'),
    'ArchivoBlack-Regular': require('./assets/fonts/ArchivoBlack-Regular.ttf'),
    'Outfit_400Regular': require('./assets/fonts/Outfit_400Regular.ttf'),
    'Outfit_500Medium': require('./assets/fonts/Outfit_500Medium.ttf'),
    'Outfit_600SemiBold': require('./assets/fonts/Outfit_600SemiBold.ttf'),
    'Outfit_700Bold': require('./assets/fonts/Outfit_700Bold.ttf'),
    'Outfit-Regular': require('./assets/fonts/Outfit_400Regular.ttf'),
    'Outfit-Medium': require('./assets/fonts/Outfit_500Medium.ttf'),
    'Outfit-SemiBold': require('./assets/fonts/Outfit_600SemiBold.ttf'),
    'Outfit-Bold': require('./assets/fonts/Outfit_700Bold.ttf'),
  });

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <ItemProvider>
            <ReminderProvider>
              <AppContent />
            </ReminderProvider>
          </ItemProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function AppContent() {
  const { theme, isDark } = useTheme();
  const { loading: authLoading, isAuthenticated } = useAuth();

  const [screen, setScreen] = useState('splash');
  const [mainScreen, setMainScreen] = useState('home');
  const [addModalVisible, setAddModalVisible] = useState(false);

  /* Loading State */
  if (authLoading && screen === 'login') {
    return <View style={[styles.loadingScreen, { backgroundColor: theme.background }]} />;
  }

  /* SPLASH */
  if (screen === 'splash') {
    return (
      <View style={styles.appContainer}>
        <StatusBar style="light" backgroundColor="#06172d" translucent />
        <SplashScreen onFinish={() => setScreen('onboarding')} />
      </View>
    );
  }

  /* ONBOARDING */
  if (screen === 'onboarding') {
    return (
      <View style={styles.appContainer}>
        <OnboardingScreen
          onFinish={() => {
            if (isAuthenticated) {
              setMainScreen('home');
              setScreen('main');
            } else {
              setScreen('login');
            }
          }}
        />
      </View>
    );
  }

  /* LOGIN */
  if (screen === 'login') {
    return (
      <LoginScreen
        onBack={() => {
          setMainScreen('home');
          setScreen('main');
        }}
        onSignUp={() => setScreen('signup')}
        onForgotPassword={() => setScreen('forgot')}
        onLogin={() => {
          setMainScreen('home');
          setScreen('main');
        }}
        onGuestLogin={() => {
          setMainScreen('home');
          setScreen('main');
        }}
      />
    );
  }

  /* SIGN UP */
  if (screen === 'signup') {
    return (
      <SignupScreen
        onBack={() => setScreen('login')}
        onLogin={() => setScreen('login')}
        onSuccess={() => {
          setMainScreen('home');
          setScreen('main');
        }}
      />
    );
  }

  /* FORGOT PASSWORD */
  if (screen === 'forgot') {
    return (
      <ForgotPasswordScreen onBack={() => setScreen('login')} />
    );
  }

  /* MAIN APP */
  if (screen === 'main') {
    return (
      <MainShell theme={theme} isDark={isDark}>
        {/* Active Screen */}
        {mainScreen === 'home' && (
          <HomeScreen
            go={setMainScreen}
            onAdd={() => setAddModalVisible(true)}
          />
        )}

        {(mainScreen === 'items' || mainScreen === 'search') && (
          <ItemsScreen go={setMainScreen} onAdd={() => setAddModalVisible(true)} />
        )}

        {(mainScreen === 'calendar' || mainScreen === 'timeline') && (
          <CalendarScreen go={setMainScreen} />
        )}

        {mainScreen === 'insights' && (
          <InsightsScreen go={setMainScreen} />
        )}

        {(mainScreen === 'space' || mainScreen === 'profile') && (
          <ProfileScreen
            go={setMainScreen}
            onReplayOnboarding={() => setScreen('onboarding')}
            onSignOut={() => setScreen('login')}
          />
        )}

        {(mainScreen === 'add_reminder' || mainScreen === 'addReminder') && (
          <AddReminderScreen
            onBack={() => setMainScreen('space')}
            onDone={() => setMainScreen('calendar')}
          />
        )}

        {/* Floating Bottom Navigation */}
        <BottomNavigation
          active={mainScreen}
          setScreen={setMainScreen}
          onAdd={() => setAddModalVisible(true)}
          theme={theme}
        />

        {/* Global Add Item Modal */}
        <AddItemModal
          visible={addModalVisible}
          onClose={() => setAddModalVisible(false)}
          onSaved={() => {
            setAddModalVisible(false);
            setMainScreen('items');
          }}
        />
      </MainShell>
    );
  }

  return null;
}

function MainShell({ children, theme, isDark }) {
  return (
    <View style={[styles.shell, { backgroundColor: theme.background }]}>
      {/* DueQu Signature Top-Right Warm Atmospheric Glow */}
      <Svg style={StyleSheet.absoluteFill} pointerEvents="none" width="100%" height="100%">
        <Defs>
          <RadialGradient id="duequGlow" cx="92%" cy="4%" rx="68%" ry="34%">
            <Stop
              offset="0%"
              stopColor={isDark ? '#A64622' : '#FF9A6C'}
              stopOpacity={isDark ? '0.46' : '0.26'}
            />
            <Stop
              offset="45%"
              stopColor={isDark ? '#4F2212' : '#FFD6C2'}
              stopOpacity={isDark ? '0.22' : '0.12'}
            />
            <Stop offset="100%" stopColor={theme.background} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#duequGlow)" />
      </Svg>

      <StatusBar
        style={isDark ? 'light' : 'dark'}
        backgroundColor="transparent"
        translucent
      />

      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        {children}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  appContainer: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#06172d',
  },
  loadingScreen: {
    flex: 1,
  },
  shell: {
    flex: 1,
    overflow: 'hidden',
  },
  safeArea: {
    flex: 1,
    backgroundColor: 'transparent',
  },
});
