import assert from "node:assert/strict";
import { createAuthCallbackCoordinator } from "../services/authCallbackCoordinator.js";

let passed = 0;
let failed = 0;

async function runTest(name, fn) {
  try {
    await fn();
    console.log(`[PASS] ${name}`);
    passed += 1;
  } catch (err) {
    console.error(`[FAIL] ${name}: ${err?.message || err}`);
    failed += 1;
  }
}

console.log("===========================================================");
console.log("TEST SUITE: OAuth PKCE Single-Flight & Callback Deduplication");
console.log("===========================================================");

await runTest("Simultaneous Linking + openAuthSessionAsync exchanges PKCE code only once", async () => {
  let exchangeCalls = 0;
  let commitCount = 0;
  let committedToken = null;

  const coordinator = createAuthCallbackCoordinator({
    exchangeCodeForSession: async (code) => {
      exchangeCalls += 1;
      await new Promise((resolve) => setTimeout(resolve, 25));
      return {
        data: {
          session: { access_token: `tok-${code}`, user: { id: "user-1", email: "a@b.com" } },
          user: { id: "user-1", email: "a@b.com" },
        },
        error: null,
      };
    },
    setSession: async () => ({ data: {}, error: null }),
  });

  const commitSessionOnce = (session) => {
    if (!session?.user?.id || !session?.access_token) return false;
    if (committedToken === session.access_token) return true;
    committedToken = session.access_token;
    commitCount += 1;
    return true;
  };

  const callbackUrl = "duequ://auth/callback?code=pkce-abc-123";

  const [linkingResult, oauthResult] = await Promise.all([
    coordinator.handleAuthCallbackUrl(callbackUrl),
    coordinator.runOAuthBrowserFlow({
      providerLabel: "Google",
      redirectTo: "duequ://auth/callback",
      startOAuth: async () => ({ data: { url: "https://accounts.google.com/o/oauth2/auth" }, error: null }),
      openAuthSession: async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
        return { type: "success", url: callbackUrl };
      },
    }),
  ]);

  if (linkingResult.session) commitSessionOnce(linkingResult.session);
  if (oauthResult?.session) commitSessionOnce(oauthResult.session);

  assert.equal(exchangeCalls, 1, "exchangeCodeForSession should be called exactly once");
  assert.equal(commitCount, 1, "session should be committed exactly once");
  assert.equal(oauthResult.session.access_token, "tok-pkce-abc-123");
  assert.equal(coordinator.isOAuthFlowActive(), false);
});

await runTest("Sequential duplicate callback returns cached session without re-exchanging", async () => {
  let exchangeCalls = 0;
  const coordinator = createAuthCallbackCoordinator({
    exchangeCodeForSession: async (code) => {
      exchangeCalls += 1;
      return {
        data: {
          session: { access_token: `tok-${code}`, user: { id: "user-2" } },
          user: { id: "user-2" },
        },
        error: null,
      };
    },
    setSession: async () => ({ data: {}, error: null }),
  });

  const first = await coordinator.handleAuthCallbackUrl("duequ://auth/callback?code=seq-1");
  const second = await coordinator.handleAuthCallbackUrl("duequ://auth/callback?code=seq-1");

  assert.equal(exchangeCalls, 1);
  assert.equal(first.status, "authenticated");
  assert.equal(second.status, "authenticated");
  assert.equal(second.deduplicated, true);
  assert.equal(second.session.access_token, first.session.access_token);
});

await runTest("OAuth browser cancel returns null and does not exchange code", async () => {
  let exchangeCalls = 0;
  const coordinator = createAuthCallbackCoordinator({
    exchangeCodeForSession: async () => {
      exchangeCalls += 1;
      return { data: {}, error: null };
    },
    setSession: async () => ({ data: {}, error: null }),
  });

  const res = await coordinator.runOAuthBrowserFlow({
    providerLabel: "Apple",
    redirectTo: "duequ://auth/callback",
    startOAuth: async () => ({ data: { url: "https://appleid.apple.com/auth" }, error: null }),
    openAuthSession: async () => ({ type: "cancel" }),
  });

  assert.equal(res, null);
  assert.equal(exchangeCalls, 0);
  assert.equal(coordinator.isOAuthFlowActive(), false);
});

await runTest("OAuth callback error surfaces error message without exchanging code", async () => {
  let exchangeCalls = 0;
  const coordinator = createAuthCallbackCoordinator({
    exchangeCodeForSession: async () => {
      exchangeCalls += 1;
      return { data: {}, error: null };
    },
    setSession: async () => ({ data: {}, error: null }),
  });

  await assert.rejects(
    () =>
      coordinator.runOAuthBrowserFlow({
        providerLabel: "Google",
        redirectTo: "duequ://auth/callback",
        startOAuth: async () => ({ data: { url: "https://accounts.google.com/o/oauth2/auth" }, error: null }),
        openAuthSession: async () => ({
          type: "success",
          url: "duequ://auth/callback?error=access_denied&error_description=User+denied+access",
        }),
      }),
    /User denied access/
  );
  assert.equal(exchangeCalls, 0);
  assert.equal(coordinator.isOAuthFlowActive(), false);
});

await runTest("Password recovery URL enters recovery mode via PKCE exchange", async () => {
  let exchangeCalls = 0;
  const coordinator = createAuthCallbackCoordinator({
    exchangeCodeForSession: async (code) => {
      exchangeCalls += 1;
      return {
        data: {
          session: { access_token: `rec-${code}`, user: { id: "user-3" } },
          user: { id: "user-3" },
        },
        error: null,
      };
    },
    setSession: async () => ({ data: {}, error: null }),
  });

  const res = await coordinator.handleAuthCallbackUrl("duequ://auth/reset-password?code=rec-999");
  assert.equal(exchangeCalls, 1);
  assert.equal(res.status, "recovery");
  assert.equal(res.session.access_token, "rec-rec-999");
});

await runTest("clearCache resets completed PKCE code cache", async () => {
  let exchangeCalls = 0;
  const coordinator = createAuthCallbackCoordinator({
    exchangeCodeForSession: async (code) => {
      exchangeCalls += 1;
      return {
        data: {
          session: { access_token: `tok-${exchangeCalls}`, user: { id: "user-4" } },
          user: { id: "user-4" },
        },
        error: null,
      };
    },
    setSession: async () => ({ data: {}, error: null }),
  });

  await coordinator.handleAuthCallbackUrl("duequ://auth/callback?code=reuse-1");
  coordinator.clearCache();
  await coordinator.handleAuthCallbackUrl("duequ://auth/callback?code=reuse-1");

  assert.equal(exchangeCalls, 2);
});

console.log("===========================================================");
console.log(`Passed: ${passed}, Failed: ${failed}`);
if (failed > 0) {
  process.exit(1);
}
