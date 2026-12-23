import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  // The repo root has no package.json, so pin the root to this folder.
  turbopack: { root: import.meta.dirname },
};

export default config;
