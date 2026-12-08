const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ["dist-*/**", ".expo/**", "node_modules/**"],
  },
  {
    rules: {
      // Reanimated shared values are intentionally mutated through `.value`
      // inside worklets and gesture callbacks; the React Compiler rule cannot
      // model that API and reports false positives.
      "react-hooks/immutability": "off",
      // Mount/unmount overlays and the catalogue subscription need to mirror
      // external animation and network state, which this rule cannot express.
      "react-hooks/set-state-in-effect": "off",
      // Metro resolves bundled image assets; ESLint's Node resolver does not.
      "import/no-unresolved": ["error", { ignore: ["\\.webp$", "\\.png$", "\\.jpg$"] }],
    },
  },
]);
