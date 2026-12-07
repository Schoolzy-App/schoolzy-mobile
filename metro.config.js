const { getDefaultConfig } = require("expo/metro-config");

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

const { transformer, resolver } = config;

config.transformer = {
  ...transformer,
  babelTransformerPath: require.resolve("react-native-svg-transformer"),
};

config.resolver = {
  ...resolver,
  // SVGs go through the SVG transformer (treated as source); .pdf is a binary
  // asset that should be served by Metro just like any image.
  assetExts: [
    ...resolver.assetExts.filter((ext) => ext !== "svg"),
    "pdf",
  ],
  sourceExts: [...resolver.sourceExts, "svg"],
};

// Local browser preview only (EXPO_WEB_PREVIEW=1): native-only libraries
// can't bundle for web, so they resolve to an inert stand-in there. App
// builds never set the variable and are unaffected.
if (process.env.EXPO_WEB_PREVIEW === "1") {
  const path = require("path");
  const stub = path.resolve(__dirname, "scripts/web-preview-stub.js");
  const nativeOnly = [
    /^react-native-pdf($|\/)/,
    /^react-native-blob-util($|\/)/,
    /^@react-native-firebase\//,
  ];
  const upstream = config.resolver.resolveRequest;
  config.resolver.resolveRequest = (context, moduleName, platform) => {
    if (platform === "web" && nativeOnly.some((re) => re.test(moduleName))) {
      return { type: "sourceFile", filePath: stub };
    }
    return (upstream ?? context.resolveRequest)(context, moduleName, platform);
  };
}

module.exports = config;
