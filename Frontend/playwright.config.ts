import { defineConfig } from "@playwright/test"

const flask = process.env.TEST_FLASK === "1"
export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  use: { launchOptions: { executablePath: process.env.CHROMIUM_PATH }, baseURL: "http://127.0.0.1:3210" },
  webServer: [
    {
      timeout: 180000,
      command: "npm run build && npm run start -- --hostname 127.0.0.1 --port 3210",
      url: "http://127.0.0.1:3210",
      env: { NEXT_PUBLIC_PVP_URL: "http://127.0.0.1:3211", FLASK_URL: flask ? "http://127.0.0.1:5210" : "" },
    },
    {
      command: "node ../Chess-PvP/server.js",
      port: 3211,
      env: { PORT: "3211", HOST: "127.0.0.1", PERSIST_GAMES: "false" },
    },
    ...(flask
      ? [
          {
            command: "cd ../Chess-AI && python -m flask --app main run --host 127.0.0.1 --port 5210",
            port: 5210,
          },
        ]
      : []),
  ],
})
