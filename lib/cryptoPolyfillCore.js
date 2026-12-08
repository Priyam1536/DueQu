function normalizeBufferSource(data) {
  if (data instanceof ArrayBuffer) {
    return new Uint8Array(data);
  }
  if (ArrayBuffer.isView(data)) {
    return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  }
  throw new TypeError(
    "crypto.subtle.digest expects an ArrayBuffer or ArrayBufferView input."
  );
}

function normalizeAlgorithmName(algorithm) {
  if (typeof algorithm === "string") {
    return algorithm.toUpperCase();
  }
  if (algorithm && typeof algorithm === "object" && typeof algorithm.name === "string") {
    return algorithm.name.toUpperCase();
  }
  return "";
}

function encodeUtf8Bytes(input) {
  const str = String(input ?? "");
  let encoded;
  try {
    encoded = encodeURIComponent(str);
  } catch {
    // Replace lone UTF-16 surrogates with U+FFFD before percent-encoding
    const sanitized = str.replace(
      /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF]/g,
      (match) => (match.length === 2 ? `${match[0]}\uFFFD` : "\uFFFD")
    );
    encoded = encodeURIComponent(sanitized);
  }

  const bytes = [];
  for (let i = 0; i < encoded.length; i += 1) {
    if (encoded[i] === "%") {
      bytes.push(parseInt(encoded.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      bytes.push(encoded.charCodeAt(i));
    }
  }
  return new Uint8Array(bytes);
}

export class PolyfillTextEncoder {
  get encoding() {
    return "utf-8";
  }

  encode(input = "") {
    return encodeUtf8Bytes(input);
  }
}

export function installCryptoPolyfill(target, cryptoImpl) {
  if (!target || typeof target !== "object") {
    return target;
  }

  if (typeof target.crypto !== "object" || target.crypto === null) {
    target.crypto = {};
  }

  if (typeof target.crypto.getRandomValues !== "function") {
    target.crypto.getRandomValues = (typedArray) =>
      cryptoImpl.getRandomValues(typedArray);
  }

  if (
    typeof target.crypto.subtle !== "object" ||
    target.crypto.subtle === null
  ) {
    target.crypto.subtle = {};
  }

  if (typeof target.crypto.subtle.digest !== "function") {
    const sha256Algorithm =
      cryptoImpl.CryptoDigestAlgorithm?.SHA256 || "SHA-256";

    target.crypto.subtle.digest = async (algorithm, data) => {
      const algName = normalizeAlgorithmName(algorithm);
      if (algName !== "SHA-256") {
        throw new Error(
          `Unsupported digest algorithm "${algName || String(algorithm)}". Only SHA-256 is supported.`
        );
      }

      const bytes = normalizeBufferSource(data);
      const result = await cryptoImpl.digest(sha256Algorithm, bytes);

      if (result instanceof ArrayBuffer) {
        return result;
      }
      if (ArrayBuffer.isView(result)) {
        return result.buffer.slice(
          result.byteOffset,
          result.byteOffset + result.byteLength
        );
      }
      throw new Error("expo-crypto digest did not return an ArrayBuffer.");
    };
  }

  if (typeof target.TextEncoder !== "function") {
    target.TextEncoder = PolyfillTextEncoder;
  }

  return target;
}
