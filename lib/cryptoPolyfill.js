import * as ExpoCrypto from "expo-crypto";
import {
  installCryptoPolyfill,
  PolyfillTextEncoder,
} from "./cryptoPolyfillCore";

export { installCryptoPolyfill, PolyfillTextEncoder };

installCryptoPolyfill(globalThis, ExpoCrypto);
