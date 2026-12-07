/**
 * Browser-preview stand-in for native-only libraries (react-native-pdf,
 * react-native-blob-util, @react-native-firebase/*). Loaded by metro.config.js
 * only when EXPO_WEB_PREVIEW=1 and the platform is web — never in app builds.
 *
 * Any property read or call returns the same stand-in, so module-level setup
 * code (messaging().onMessage(...), etc.) runs without doing anything.
 */
const target = function stub() {
  return proxy;
};

const proxy = new Proxy(target, {
  get(_t, key) {
    if (key === "__esModule") return true;
    if (key === "then") return undefined; // not a promise: `await stub` gives the stub
    if (typeof key === "symbol") return undefined;
    return proxy;
  },
  apply() {
    return proxy;
  },
  construct() {
    return proxy;
  },
});

module.exports = proxy;
