import {
  supabase,
} from "../lib/supabase";

import {
  makeRedirectUri,
} from "expo-auth-session";

import * as WebBrowser
  from "expo-web-browser";


WebBrowser.maybeCompleteAuthSession();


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

  const redirectTo = 'lifeos://auth/callback';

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
   GOOGLE
===================================================== */

export async function signInWithGoogle() {

  const redirectTo =
    makeRedirectUri({
      scheme: "lifeos",

      path: "auth/callback",
    });


  const {
    data,
    error,
  } =
    await supabase.auth.signInWithOAuth({

      provider: "google",

      options: {
        redirectTo,

        skipBrowserRedirect: true,
      },
    });


  if (error) {
    throw error;
  }


  if (!data?.url) {
    throw new Error(
      "Supabase did not return a Google login URL."
    );
  }


  const result =
    await WebBrowser.openAuthSessionAsync(
      data.url,
      redirectTo
    );


  if (
    result.type !==
    "success"
  ) {

    if (
      result.type ===
      "cancel"
    ) {
      return null;
    }


    throw new Error(
      "Google sign in was cancelled."
    );
  }


  const callbackUrl =
    result.url;


  const parsed =
    new URL(callbackUrl);


  const code =
    parsed.searchParams.get(
      "code"
    );


  if (!code) {

    const errorDescription =
      parsed.searchParams.get(
        "error_description"
      );


    throw new Error(
      errorDescription ||
      "Google authentication did not return an authorization code."
    );
  }


  const {
    data:
      sessionData,
    error:
      sessionError,
  } =
    await supabase.auth.exchangeCodeForSession(
      code
    );


  if (sessionError) {
    throw sessionError;
  }


  return sessionData;
}


/* =====================================================
   APPLE
===================================================== */

export async function signInWithApple() {
  const redirectTo = makeRedirectUri({
    scheme: "lifeos",
    path: "auth/callback",
  });

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "apple",
    options: {
      redirectTo,
      skipBrowserRedirect: true,
    },
  });

  if (error) {
    throw error;
  }

  if (!data?.url) {
    throw new Error("Supabase did not return an Apple login URL.");
  }

  const result = await WebBrowser.openAuthSessionAsync(
    data.url,
    redirectTo
  );

  if (result.type !== "success") {
    if (result.type === "cancel") {
      return null;
    }
    throw new Error("Apple sign in was cancelled.");
  }

  const callbackUrl = result.url;
  const parsed = new URL(callbackUrl);
  const code = parsed.searchParams.get("code");

  if (!code) {
    const errorDescription = parsed.searchParams.get("error_description");
    throw new Error(
      errorDescription || "Apple authentication did not return an authorization code."
    );
  }

  const { data: sessionData, error: sessionError } =
    await supabase.auth.exchangeCodeForSession(code);

  if (sessionError) {
    throw sessionError;
  }

  return sessionData;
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


  const redirectTo =
    makeRedirectUri({
      scheme: "lifeos",

      path: "auth/reset-password",
    });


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