import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";

const config = [
  ...next,
  ...ts,
  { rules: { "@typescript-eslint/no-unused-vars": ["warn", { varsIgnorePattern: "^_" }] } },
  { ignores: [".next/**", "next-env.d.ts"] },
];
export default config;
