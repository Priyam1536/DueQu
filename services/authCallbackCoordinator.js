/* =====================================================
   AUTH CALLBACK & SINGLE-FLIGHT PKCE COORDINATOR
   Ensures each PKCE authorization code is exchanged
   at most once across WebBrowser.openAuthSessionAsync
   and React Native Linking events.
===================================================== */

export function parseAuthCallbackParams(url) {
  if (!url || typeof url !== "string") {
    return {};
  }

  try {
    const parsed = new URL(url);
    const params = {};

    parsed.searchParams.forEach((value, key) => {
      params[key] = value;
    });

    if (parsed.hash && parsed.hash.length > 1) {
      const hashParams = new URLSearchParams(parsed.hash.slice(1));
      hashParams.forEach((value, key) => {
        if (params[key] === undefined) {
          params[key] = value;
        }
      });
    }

    params._pathname = `${parsed.pathname || ""}${parsed.hash || ""}`.toLowerCase();
    return params;
  } catch {
    return {};
  }
}

export function createAuthCallbackCoordinator({
  exchangeCodeForSession,
  setSession,
}) {
  const inFlightCodeExchanges = new Map();
  const completedCodeExchanges = new Map();
  const inFlightUrlResults = new Map();
  let activeOAuthCount = 0;

  function cacheCompletedCode(code, result) {
    if (completedCodeExchanges.size >= 20) {
      const oldestKey = completedCodeExchanges.keys().next().value;
      if (oldestKey !== undefined) {
        completedCodeExchanges.delete(oldestKey);
      }
    }
    completedCodeExchanges.set(code, result);
  }

  async function exchangePkceCodeOnce(code, isRecovery) {
    if (completedCodeExchanges.has(code)) {
      return {
        ...completedCodeExchanges.get(code),
        deduplicated: true,
      };
    }

    if (inFlightCodeExchanges.has(code)) {
      const existingResult = await inFlightCodeExchanges.get(code);
      return {
        ...existingResult,
        deduplicated: true,
      };
    }

    const exchangePromise = (async () => {
      try {
        const { data, error } = await exchangeCodeForSession(code);
        if (error) {
          return {
            status: "error",
            error: error.message || "Authentication link is invalid or expired.",
          };
        }
        if (!data?.session?.access_token || !data?.session?.user) {
          return {
            status: "error",
            error: "Could not establish a valid session from link.",
          };
        }

        const successResult = {
          status: isRecovery ? "recovery" : "authenticated",
          session: data.session,
          user: data.user || data.session.user,
          deduplicated: false,
        };
        cacheCompletedCode(code, successResult);
        return successResult;
      } catch (err) {
        return {
          status: "error",
          error: err?.message || "Authentication link is invalid or expired.",
        };
      } finally {
        inFlightCodeExchanges.delete(code);
      }
    })();

    inFlightCodeExchanges.set(code, exchangePromise);
    return exchangePromise;
  }

  async function handleAuthCallbackUrl(url) {
    if (!url || typeof url !== "string") {
      return { status: "ignored" };
    }

    if (inFlightUrlResults.has(url)) {
      const existing = await inFlightUrlResults.get(url);
      return existing.status === "authenticated" || existing.status === "recovery"
        ? { ...existing, deduplicated: true }
        : existing;
    }

    const processPromise = (async () => {
      const params = parseAuthCallbackParams(url);
      if (!params || Object.keys(params).length === 0) {
        return { status: "ignored" };
      }

      const errorMsg = params.error_description || params.error;
      if (errorMsg) {
        return {
          status: "error",
          error: decodeURIComponent(String(errorMsg).replace(/\+/g, " ")),
        };
      }

      const isRecovery =
        params.type === "recovery" ||
        (params._pathname && params._pathname.includes("reset-password"));

      if (params.code) {
        return exchangePkceCodeOnce(params.code, isRecovery);
      }

      if (params.access_token && params.refresh_token) {
        const { data, error } = await setSession({
          access_token: params.access_token,
          refresh_token: params.refresh_token,
        });
        if (error) {
          return {
            status: "error",
            error: error.message || "Authentication link is invalid or expired.",
          };
        }
        if (!data?.session?.access_token || !data?.session?.user) {
          return {
            status: "error",
            error: "Could not establish a valid session from link.",
          };
        }
        return {
          status: isRecovery ? "recovery" : "authenticated",
          session: data.session,
          user: data.user || data.session.user,
          deduplicated: false,
        };
      }

      return { status: "ignored" };
    })();

    inFlightUrlResults.set(url, processPromise);
    try {
      return await processPromise;
    } finally {
      inFlightUrlResults.delete(url);
    }
  }

  async function runOAuthBrowserFlow({
    providerLabel,
    startOAuth,
    openAuthSession,
    redirectTo,
  }) {
    activeOAuthCount += 1;
    try {
      const { data, error } = await startOAuth();
      if (error) {
        throw error;
      }
      if (!data?.url) {
        throw new Error(`Supabase did not return a ${providerLabel} login URL.`);
      }

      const result = await openAuthSession(data.url, redirectTo);
      if (!result || result.type !== "success") {
        if (result?.type === "cancel") {
          return null;
        }
        throw new Error(`${providerLabel} sign in was cancelled.`);
      }

      const callbackResult = await handleAuthCallbackUrl(result.url);
      if (callbackResult.status === "error") {
        throw new Error(callbackResult.error);
      }
      if (
        (callbackResult.status !== "authenticated" && callbackResult.status !== "recovery") ||
        !callbackResult.session?.access_token ||
        !callbackResult.session?.user
      ) {
        throw new Error(
          `${providerLabel} authentication did not return an authorization code.`
        );
      }

      return {
        session: callbackResult.session,
        user: callbackResult.user,
      };
    } finally {
      activeOAuthCount = Math.max(0, activeOAuthCount - 1);
    }
  }

  function isOAuthFlowActive() {
    return activeOAuthCount > 0;
  }

  function clearCache() {
    inFlightCodeExchanges.clear();
    completedCodeExchanges.clear();
    inFlightUrlResults.clear();
  }

  return {
    handleAuthCallbackUrl,
    runOAuthBrowserFlow,
    isOAuthFlowActive,
    clearCache,
  };
}
