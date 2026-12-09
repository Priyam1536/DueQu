import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
} from "react";
import { Alert } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Linking from "expo-linking";
import {
  getSession,
  subscribeToAuthChanges,
  signOut as supabaseSignOut,
  handleAuthCallbackUrl,
  isOAuthFlowActive,
  clearAuthCallbackCache,
} from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [activeUser, setActiveUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cachedName, setCachedName] = useState(null);
  const [cachedEmail, setCachedEmail] = useState(null);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const handledUrlsRef = useRef(new Set());
  const committedAccessTokenRef = useRef(null);

  // Helper to load user-specific cached profile
  const loadUserProfile = useCallback(async (uid) => {
    if (!uid) {
      setCachedName(null);
      setCachedEmail(null);
      return;
    }
    try {
      const raw = await AsyncStorage.getItem(`@lifeos_profile_${uid}`);
      if (raw) {
        const p = JSON.parse(raw);
        if (p.fullName) setCachedName(p.fullName);
        if (p.email) setCachedEmail(p.email);
        return;
      }
      // Check legacy user-specific key
      const legacyName = await AsyncStorage.getItem(`@lifeos_user_full_name_${uid}`);
      const legacyEmail = await AsyncStorage.getItem(`@lifeos_user_email_${uid}`);
      if (legacyName) setCachedName(legacyName);
      if (legacyEmail) setCachedEmail(legacyEmail);
    } catch (e) {
      console.warn('[AuthContext] Error loading user profile:', e);
    }
  }, []);

  // Set active user profile immediately on signup, login, or profile update
  const setActiveUserProfile = useCallback(async (userObj) => {
    if (!userObj || !userObj.id) return;
    setActiveUser(userObj);

    const name =
      userObj.user_metadata?.full_name ||
      userObj.user_metadata?.name ||
      userObj.name ||
      null;
    const email = userObj.email || null;

    if (name) setCachedName(name);
    if (email) setCachedEmail(email);

    try {
      await AsyncStorage.setItem('@lifeos_active_user_id', userObj.id);
      await AsyncStorage.setItem(
        `@lifeos_profile_${userObj.id}`,
        JSON.stringify({
          id: userObj.id,
          fullName: name,
          email,
          country: userObj.user_metadata?.country,
          currency: userObj.user_metadata?.currency,
          updatedAt: new Date().toISOString(),
        })
      );
    } catch (e) {
      console.warn('[AuthContext] Error caching active user profile:', e);
    }
  }, []);

  // Initial session restoration
  useEffect(() => {
    let mounted = true;

    async function initialise() {
      try {
        const currentSession = await getSession();
        if (!mounted) return;
        setSession(currentSession);

        if (currentSession?.user && currentSession?.access_token) {
          committedAccessTokenRef.current = currentSession.access_token;
          const u = currentSession.user;
          setActiveUser(u);
          const metaName = u.user_metadata?.full_name || u.user_metadata?.name;
          if (metaName) setCachedName(metaName);
          if (u.email) setCachedEmail(u.email);
          await loadUserProfile(u.id);
        } else {
          // If no active session, clear any stale state
          setSession(null);
          setActiveUser(null);
          setCachedName(null);
          setCachedEmail(null);
        }
      } catch (error) {
        console.error("Failed to restore session:", error);
        if (mounted) {
          setSession(null);
          setActiveUser(null);
          setCachedName(null);
          setCachedEmail(null);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    initialise();

    const unsubscribe = subscribeToAuthChanges(async (event, nextSession) => {
      if (!mounted) return;

      if (event === "PASSWORD_RECOVERY") {
        setRecoveryMode(true);
      }

      if (nextSession?.user && nextSession?.access_token) {
        committedAccessTokenRef.current = nextSession.access_token;
        setSession(nextSession);
        const u = nextSession.user;
        setActiveUser(u);
        const metaName = u.user_metadata?.full_name || u.user_metadata?.name;
        if (metaName) setCachedName(metaName);
        if (u.email) setCachedEmail(u.email);
        await loadUserProfile(u.id);
      } else {
        // Explicit sign out, expired token, or incomplete session
        committedAccessTokenRef.current = null;
        setSession(null);
        setActiveUser(null);
        setCachedName(null);
        setCachedEmail(null);
        setRecoveryMode(false);
      }
      setLoading(false);
    });

    const processIncomingAuthUrl = async (incomingUrl) => {
      if (!incomingUrl || handledUrlsRef.current.has(incomingUrl)) return;
      handledUrlsRef.current.add(incomingUrl);

      try {
        const result = await handleAuthCallbackUrl(incomingUrl);
        if (!mounted) return;

        if (result.status === "recovery" && result.session) {
          await commitAuthenticatedSession(result.session);
          setRecoveryMode(true);
        } else if (result.status === "authenticated" && result.session) {
          await commitAuthenticatedSession(result.session);
        } else if (result.status === "error" && !isOAuthFlowActive()) {
          Alert.alert(
            "Authentication Link Error",
            result.error || "This link is invalid or has expired. Please request a new one."
          );
        }
      } catch (error) {
        console.error("Failed to process auth callback:", error);
      }
    };

    Linking.getInitialURL()
      .then((initialUrl) => {
        if (initialUrl) {
          return processIncomingAuthUrl(initialUrl);
        }
      })
      .catch((error) => {
        console.error("Failed to inspect initial URL:", error);
      });

    const subscription = Linking.addEventListener("url", ({ url: eventUrl }) => {
      processIncomingAuthUrl(eventUrl);
    });

    return () => {
      mounted = false;
      unsubscribe();
      subscription.remove();
    };
  }, [loadUserProfile, setActiveUserProfile]);

  const setCachedProfile = useCallback(async (name, email, userId = null) => {
    const targetId = userId || activeUser?.id || session?.user?.id;
    if (name) setCachedName(name);
    if (email) setCachedEmail(email);

    if (targetId) {
      try {
        await AsyncStorage.setItem(
          `@lifeos_profile_${targetId}`,
          JSON.stringify({
            id: targetId,
            fullName: name,
            email,
            updatedAt: new Date().toISOString(),
          })
        );
      } catch (e) {
        console.warn('[AuthContext] Error setting cached profile:', e);
      }
    }
  }, [activeUser?.id, session?.user?.id]);

  // Centralize validated session + active user commitment before protected navigation
  const commitAuthenticatedSession = useCallback(
    async (nextSession) => {
      if (!nextSession?.user?.id || !nextSession?.access_token) {
        return false;
      }
      if (committedAccessTokenRef.current === nextSession.access_token) {
        return true;
      }
      committedAccessTokenRef.current = nextSession.access_token;
      setSession(nextSession);
      await setActiveUserProfile(nextSession.user);
      return true;
    },
    [setActiveUserProfile]
  );

  // Combined authenticated user (strictly tied to an active Supabase session)
  const isAuthenticated = Boolean(session?.user && session?.access_token);
  const user = isAuthenticated ? (session?.user || activeUser || null) : null;
  const metadata = user?.user_metadata || {};

  // Clean, complete Sign Out
  const signOut = useCallback(async () => {
    const signingOutUid = session?.user?.id || activeUser?.id || null;
    try {
      await supabaseSignOut();
    } catch (error) {
      console.warn("Failed to sign out from Supabase:", error);
    } finally {
      // Immediately clear in-memory state
      committedAccessTokenRef.current = null;
      clearAuthCallbackCache();
      setSession(null);
      setActiveUser(null);
      setCachedName(null);
      setCachedEmail(null);

      // Clean storage keys to prevent cross-account pollution
      try {
        await AsyncStorage.removeItem('@lifeos_active_user_id');
        await AsyncStorage.removeItem('@lifeos_user_full_name');
        await AsyncStorage.removeItem('@lifeos_user_email');
        if (signingOutUid) {
          await AsyncStorage.removeItem(`@lifeos_profile_${signingOutUid}`);
        }
      } catch (e) {
        console.warn('[AuthContext] Error clearing user keys on sign out:', e);
      }
    }
  }, [session?.user?.id, activeUser?.id]);

  // Compute unified user profile
  const userProfile = useMemo(() => {
    if (!user) {
      return {
        fullName: '',
        firstName: '',
        email: '',
        initials: '',
        memberYear: new Date().getFullYear(),
        createdAt: null,
      };
    }

    const rawFullName =
      metadata.full_name?.trim() ||
      metadata.name?.trim() ||
      cachedName?.trim() ||
      (user?.email ? user.email.split('@')[0] : '') ||
      '';

    const cleanFullName = rawFullName || 'LifeOS Member';
    const firstName = rawFullName ? rawFullName.split(' ')[0] : 'there';
    const email = user?.email || cachedEmail || '';
    const initials = (rawFullName || 'LO')
      .split(' ')
      .filter(Boolean)
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'LO';

    const createdAt = user?.created_at || metadata.created_at || null;
    const memberYear = createdAt ? new Date(createdAt).getFullYear() : new Date().getFullYear();

    return {
      fullName: cleanFullName,
      firstName,
      email,
      initials,
      memberYear,
      createdAt,
    };
  }, [user, metadata.full_name, metadata.name, cachedName, cachedEmail, metadata.created_at]);

  const clearRecoveryMode = useCallback(() => {
    setRecoveryMode(false);
  }, []);

  const value = useMemo(
    () => ({
      session,
      setSession,
      user,
      activeUser,
      setActiveUserProfile,
      commitAuthenticatedSession,
      recoveryMode,
      clearRecoveryMode,
      loading,
      isAuthenticated,
      userId: user?.id || null,
      userName: userProfile.fullName,
      userEmail: userProfile.email,
      userProfile,
      setCachedProfile,
      avatarUrl: metadata.avatar_url || null,
      signOut,
    }),
    [session, user, activeUser, setActiveUserProfile, commitAuthenticatedSession, recoveryMode, clearRecoveryMode, loading, isAuthenticated, userProfile, setCachedProfile, metadata.avatar_url, signOut]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}
