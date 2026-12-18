import { defineConfig } from "@playwright/test";
export default defineConfig({
  testMatch: "**/cognito.spec.ts",
  outputDir: "test-results/cognito",
  use: {
    baseURL: "http://127.0.0.1:5181",
    channel: process.env.BROWSER_CHANNEL || undefined,
    actionTimeout: 8000,
  },
  webServer: {
    command:
      "npm run dev -- --host 127.0.0.1 --port 5181 --strictPort --bypass-lock",
    url: "http://127.0.0.1:5181",
    env: {
      VITE_API_BASE_URL: "/api",
      VITE_USE_MOCK: "false",
      VITE_AWS_REGION: "ap-south-1",
      VITE_COGNITO_USER_POOL_ID: "ap-south-1_TestPool",
      VITE_COGNITO_CLIENT_ID: "testclient123",
    },
  },
});
