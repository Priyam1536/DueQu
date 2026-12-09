import {
  supabase,
} from "../lib/supabase";

import {
  makeRedirectUri,
} from "expo-auth-session";

import * as WebBrowser
  from "expo-web-browser";

import {
  createAuthCallbackCoordinator,
  parseAuthCallbackParams,
} from "./authCallbackCoordinator";


WebBrowser.maybeCompleteAuthSession();

/* =====================================================
   EXPO GO / STANDALONE REDIRECT URI & CALLBACK PARSER
===================================================== */

export function getAuthRedirectUri(path = "auth/callback") {
  return makeRedirectUri({ path });
}

export { parseAuthCallbackParams };

const callbackCoordinator = createAuthCallbackCoordinator({
  exchangeCodeForSession: (code) => supabase.auth.exchangeCodeForSession(code),
  setSession: (tokens) => supabase.auth.setSession(tokens),
});

export function handleAuthCallbackUrl(url) {
  return callbackCoordinator.handleAuthCallbackUrl(url);
}

export function isOAuthFlowActive() {
  return callbackCoordinator.isOAuthFlowActive();
}

export function clearAuthCallbackCache() {
  callbackCoordinator.clearCache();
}


/* =====================================================
   EMAIL SIGN UP
===================================================== */

export async function signUpWithEmail({
  name,
  email,
  password,
  country = 'India',
  countryCode = 'IN',
  currency = 'INR',
}) {
  const cleanName = name?.trim();
  const cleanEmail = email?.trim().toLowerCase();

  if (!cleanName) {
    throw new Error('Please enter your name.');
  }

  if (!cleanEmail) {
    throw new Error('Please enter your email.');
  }

  if (!password) {
    throw new Error('Please enter a password.');
  }

  const redirectTo = getAuthRedirectUri("auth/callback");

  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password,
    options: {
      data: {
        name: cleanName,
        full_name: cleanName,
        country: country || 'India',
        country_code: countryCode || 'IN',
        default_currency: currency || 'INR',
        currency: currency || 'INR',
        created_at: new Date().toISOString(),
      },
      emailRedirectTo: redirectTo,
    },
  });

  if (error) {
    throw error;
  }

  return data;
}

export async function updateUserProfile(updates = {}) {
  const { data, error } = await supabase.auth.updateUser({
    data: updates,
  });
  if (error) {
    throw error;
  }
  return data;
}


/* =====================================================
   EMAIL SIGN IN
===================================================== */

export async function signInWithEmail({
  email,
  password,
}) {

  const cleanEmail =
    email
      ?.trim()
      .toLowerCase();


  if (!cleanEmail) {
    throw new Error(
      "Please enter your email."
    );
  }


  if (!password) {
    throw new Error(
      "Please enter your password."
    );
  }


  const {
    data,
    error,
  } =
    await supabase.auth.signInWithPassword({
      email: cleanEmail,

      password,
    });


  if (error) {
    throw error;
  }


  return data;
}


/* =====================================================
   GOOGLE & APPLE OAUTH (SINGLE-FLIGHT PKCE)
===================================================== */

async function signInWithOAuthProvider(provider, providerLabel) {
  const redirectTo = getAuthRedirectUri("auth/callback");

  return callbackCoordinator.runOAuthBrowserFlow({
    providerLabel,
    redirectTo,
    startOAuth: () =>
      supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo,
          skipBrowserRedirect: true,
        },
      }),
    openAuthSession: (authUrl, returnUrl) =>
      WebBrowser.openAuthSessionAsync(authUrl, returnUrl),
  });
}

export function signInWithGoogle() {
  return signInWithOAuthProvider("google", "Google");
}

export function signInWithApple() {
  return signInWithOAuthProvider("apple", "Apple");
}


/* =====================================================
   SIGN OUT
===================================================== */

export async function signOut() {

  const {
    error,
  } =
    await supabase.auth.signOut();


  if (error) {
    throw error;
  }
}


/* =====================================================
   CURRENT SESSION
===================================================== */

export async function getSession() {

  const {
    data,
    error,
  } =
    await supabase.auth.getSession();


  if (error) {
    throw error;
  }


  return data.session;
}


/* =====================================================
   CURRENT USER
===================================================== */

export async function getCurrentUser() {

  const {
    data,
    error,
  } =
    await supabase.auth.getUser();


  if (error) {
    return null;
  }


  return data.user;
}


/* =====================================================
   PASSWORD RESET EMAIL
===================================================== */

export async function sendPasswordResetEmail(
  email
) {

  const cleanEmail =
    email
      ?.trim()
      .toLowerCase();


  if (!cleanEmail) {
    throw new Error(
      "Please enter your email."
    );
  }


  const redirectTo = getAuthRedirectUri("auth/reset-password");


  const {
    error,
  } =
    await supabase.auth.resetPasswordForEmail(
      cleanEmail,
      {
        redirectTo,
      }
    );


  if (error) {
    throw error;
  }
}


/* =====================================================
   UPDATE PASSWORD
===================================================== */

export async function updatePassword(
  password
) {
  if (!password || password.length < 6) {
    throw new Error("Password must be at least 6 characters long.");
  }

  const currentSession = await getSession();
  if (!currentSession?.access_token || !currentSession?.user) {
    throw new Error("A valid password recovery session is required. Please open the reset link again.");
  }

  const {
    data,
    error,
  } =
    await supabase.auth.updateUser({
      password,
    });


  if (error) {
    throw error;
  }


  return data;
}


/* =====================================================
   AUTH LISTENER
===================================================== */

export function subscribeToAuthChanges(
  callback
) {

  const {
    data,
  } =
    supabase.auth.onAuthStateChange(
      (
        event,
        session
      ) => {

        callback(
          event,
          session
        );

      }
    );


  return () => {
    data.subscription.unsubscribe();
  };
}