import js from "@eslint/js";

export default [
  js.configs.recommended,
  {
    files: ["js/**/*.js", "tests/**/*.js", "scripts/**/*.mjs"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "script",
      globals: {
        window: "readonly",
        document: "readonly",
        navigator: "readonly",
        crypto: "readonly",
        console: "readonly",
        TextEncoder: "readonly",
        TextDecoder: "readonly",
        Uint8Array: "readonly",
        Uint8ClampedArray: "readonly",
        DataView: "readonly",
        Image: "readonly",
        URL: "readonly",
        atob: "readonly",
        btoa: "readonly",
        Event: "readonly",
        globalThis: "readonly",
        module: "readonly",
        require: "readonly",
        Buffer: "readonly",
        process: "readonly",
        __dirname: "readonly",
      },
    },
    rules: {
      "no-unused-vars": ["error", { argsIgnorePattern: "^_", caughtErrors: "none" }],
    },
  },
  {
    files: ["scripts/**/*.mjs", "tests/e2e.mjs", "eslint.config.mjs"],
    languageOptions: {
      sourceType: "module",
      globals: {
        console: "readonly",
        process: "readonly",
        Buffer: "readonly",
        URL: "readonly",
        fetch: "readonly",
        document: "readonly",
        window: "readonly",
      },
    },
  },
];
