import { defineConfig } from "@playwright/test";
export default defineConfig({
  testIgnore: "**/cognito.spec.ts",
  fullyParallel: true,
  timeout: 45000,
  use: {
    actionTimeout: 10000,
    baseURL: "http://127.0.0.1:5177",
    channel: process.env.BROWSER_CHANNEL || undefined,
  },
  webServer: {
    command:
      "npm run dev -- --host 127.0.0.1 --port 5177 --strictPort --bypass-lock",
    url: "http://127.0.0.1:5177",
    env: { VITE_API_BASE_URL: "/api", VITE_USE_MOCK: "true" },
  },
});
