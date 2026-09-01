import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import * as Linking
  from "expo-linking";

import {
  getSession,
  subscribeToAuthChanges,
} from "../services/authService";


const AuthContext =
  createContext(null);


export function AuthProvider({
  children,
}) {

  const [
    session,
    setSession,
  ] = useState(null);


  const [
    loading,
    setLoading,
  ] = useState(true);


  useEffect(() => {

    let mounted = true;


    async function initialise() {

      try {

        const currentSession =
          await getSession();


        if (mounted) {
          setSession(
            currentSession
          );
        }

      } catch (error) {

        console.error(
          "Failed to restore session:",
          error
        );

      } finally {

        if (mounted) {
          setLoading(false);
        }

      }
    }


    initialise();


    const unsubscribe =
      subscribeToAuthChanges(
        (
          _event,
          nextSession
        ) => {

          if (!mounted) {
            return;
          }


          setSession(
            nextSession
          );

          setLoading(false);
        }
      );


    const subscription =
      Linking.addEventListener(
        "url",
        () => {

          /*
           * Supabase will normally update the
           * session automatically after the
           * callback is processed.
           *
           * We simply refresh the session here.
           */

          getSession()
            .then(
              (nextSession) => {

                if (mounted) {
                  setSession(
                    nextSession
                  );
                }

              }
            )
            .catch(
              (error) => {
                console.error(
                  "Failed to process auth callback:",
                  error
                );
              }
            );

        }
      );


    return () => {

      mounted = false;

      unsubscribe();

      subscription.remove();

    };

  }, []);


  const user =
    session?.user ||
    null;


  const metadata =
    user?.user_metadata ||
    {};


  const value =
    useMemo(
      () => ({

        session,

        user,

        loading,

        isAuthenticated:
          Boolean(session?.user),

        userId:
          user?.id ||
          null,

        userName:
          metadata.name ||
          "",

        userEmail:
          user?.email ||
          "",

        avatarUrl:
          metadata.avatar_url ||
          null,

      }),
      [
        session,
        user,
        loading,
        metadata.name,
        metadata.avatar_url,
      ]
    );


  return (
    <AuthContext.Provider
      value={value}
    >
      {children}
    </AuthContext.Provider>
  );
}


export function useAuth() {

  const context =
    useContext(
      AuthContext
    );


  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }


  return context;
}