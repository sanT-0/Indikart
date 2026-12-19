// Flat ESLint config for the Indikartz monorepo (Medusa backend + four Next.js apps).
import js from "@eslint/js"
import tseslint from "typescript-eslint"
import reactHooks from "eslint-plugin-react-hooks"

export default tseslint.config(
  {
    ignores: [
      "**/node_modules/**",
      "**/.next/**",
      "**/.open-next/**",
      "**/.medusa/**",
      "**/.wrangler/**",
      "**/dist/**",
      "**/build/**",
      "**/out/**",
      "**/coverage/**",
      "**/static/**",
      "**/*.d.ts",
    ],
  },
  js.configs.recommended,
  {
    // TypeScript sources: type-aware-free recommended rules plus React hooks.
    files: ["**/*.ts", "**/*.tsx"],
    extends: [...tseslint.configs.recommended],
    plugins: { "react-hooks": reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      // Medusa's dynamic container/workflow objects are inherently untyped here.
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/no-empty-object-type": "off",
      // Data-loading effects set state synchronously in several components;
      // refactoring them to derive state would change runtime behaviour, so the
      // React Compiler rule stays advisory until those screens are revisited.
      "react-hooks/set-state-in-effect": "warn",
    },
  },
  {
    // Plain JavaScript: CommonJS config files (prettier) and ESM scripts.
    files: ["**/*.js", "**/*.cjs"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "commonjs",
      globals: {
        module: "writable",
        require: "readonly",
        process: "readonly",
        console: "readonly",
        __dirname: "readonly",
        __filename: "readonly",
      },
    },
  },
  {
    files: ["**/*.mjs"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
    },
  }
)
