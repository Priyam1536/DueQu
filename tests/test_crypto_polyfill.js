import assert from "node:assert/strict";
import { createHash, webcrypto } from "node:crypto";
import { createRequire } from "node:module";
import {
  installCryptoPolyfill,
  PolyfillTextEncoder,
} from "../lib/cryptoPolyfillCore.js";

const require = createRequire(import.meta.url);
const authHelpers = require("../node_modules/@supabase/auth-js/dist/main/lib/helpers.js");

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

function toHex(arrayBuffer) {
  return Array.from(new Uint8Array(arrayBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

const mockExpoCrypto = {
  CryptoDigestAlgorithm: { SHA256: "SHA-256" },
  getRandomValues: (typedArray) => webcrypto.getRandomValues(typedArray),
  digest: async (algorithm, bytes) => {
    assert.equal(algorithm, "SHA-256");
    const hash = createHash("sha256").update(bytes).digest();
    return hash.buffer.slice(hash.byteOffset, hash.byteOffset + hash.byteLength);
  },
};

console.log("===========================================================");
console.log("TEST SUITE: WebCrypto Compatibility & PKCE S256 Verification");
console.log("===========================================================");

await runTest("getRandomValues fills TypedArray with non-zero random bytes", async () => {
  const target = {};
  installCryptoPolyfill(target, mockExpoCrypto);

  const bytes = new Uint8Array(32);
  const returned = target.crypto.getRandomValues(bytes);

  assert.equal(returned, bytes);
  assert.equal(bytes.length, 32);
  assert.ok(bytes.some((b) => b !== 0), "Expected non-zero random bytes");
});

await runTest("SHA-256 digest matches NIST test vector for 'abc' and ''", async () => {
  const target = {};
  installCryptoPolyfill(target, mockExpoCrypto);

  const abcBytes = new target.TextEncoder().encode("abc");
  const abcDigest = await target.crypto.subtle.digest("SHA-256", abcBytes);
  assert.ok(abcDigest instanceof ArrayBuffer, "digest must return ArrayBuffer");
  assert.equal(
    toHex(abcDigest),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
  );

  const emptyDigest = await target.crypto.subtle.digest(
    { name: "sha-256" },
    new Uint8Array(0)
  );
  assert.equal(
    toHex(emptyDigest),
    "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
  );
});

await runTest("subtle.digest handles ArrayBuffer, Uint8Array, and sliced Uint8Array views", async () => {
  const target = {};
  installCryptoPolyfill(target, mockExpoCrypto);

  const raw = new target.TextEncoder().encode("xxabcyy");
  const slicedView = raw.subarray(2, 5); // "abc" with byteOffset=2
  const viewDigest = await target.crypto.subtle.digest("SHA-256", slicedView);
  assert.equal(
    toHex(viewDigest),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
  );

  const buf = new target.TextEncoder().encode("abc").buffer;
  const bufDigest = await target.crypto.subtle.digest("SHA-256", buf);
  assert.equal(
    toHex(bufDigest),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
  );
});

await runTest("PolyfillTextEncoder matches native UTF-8 encoding for ASCII and non-ASCII", async () => {
  const poly = new PolyfillTextEncoder();
  const native = new globalThis.TextEncoder();

  for (const sample of ["", "hello-pkce_123", "€", "🚀", "नमस्ते", "café naïve"]) {
    assert.deepEqual(
      Array.from(poly.encode(sample)),
      Array.from(native.encode(sample)),
      `UTF-8 mismatch for ${sample}`
    );
  }
});

await runTest("Unsupported digest algorithm rejects explicitly", async () => {
  const target = {};
  installCryptoPolyfill(target, mockExpoCrypto);

  await assert.rejects(
    () => target.crypto.subtle.digest("SHA-1", new Uint8Array([1, 2, 3])),
    /Unsupported digest algorithm/
  );
});

await runTest("Preserves existing native crypto properties and never overwrites them", async () => {
  const existingRandom = (arr) => arr;
  const existingDigest = async () => new ArrayBuffer(32);
  const existingEncoder = class CustomEncoder {};

  const target = {
    crypto: {
      randomUUID: () => "existing-uuid",
      getRandomValues: existingRandom,
      subtle: {
        digest: existingDigest,
        verify: () => true,
      },
    },
    TextEncoder: existingEncoder,
  };

  installCryptoPolyfill(target, mockExpoCrypto);

  assert.equal(target.crypto.getRandomValues, existingRandom);
  assert.equal(target.crypto.subtle.digest, existingDigest);
  assert.equal(target.crypto.subtle.verify(), true);
  assert.equal(target.crypto.randomUUID(), "existing-uuid");
  assert.equal(target.TextEncoder, existingEncoder);
});

await runTest("Supabase Auth generatePKCEChallenge uses S256 without WebCrypto warning", async () => {
  const originalWarn = console.warn;
  const warnings = [];
  console.warn = (...args) => warnings.push(args.join(" "));

  try {
    const verifier = authHelpers.generatePKCEVerifier();
    const challenge = await authHelpers.generatePKCEChallenge(verifier);

    assert.equal(warnings.length, 0, `Unexpected warnings: ${warnings.join("; ")}`);
    assert.notEqual(challenge, verifier, "Challenge must not fall back to plain verifier");
    assert.equal(challenge.length, 43, "Base64url SHA-256 PKCE challenge must be 43 chars");

    const expected = createHash("sha256")
      .update(verifier)
      .digest("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
    assert.equal(challenge, expected);
  } finally {
    console.warn = originalWarn;
  }
});

console.log("===========================================================");
console.log(`Passed: ${passed}, Failed: ${failed}`);
if (failed > 0) {
  process.exit(1);
}
