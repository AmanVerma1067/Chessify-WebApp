import { defineConfig } from "@playwright/test"

const flask = process.env.TEST_FLASK === "1"
export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  use: { baseURL: "http://127.0.0.1:3210" },
  webServer: [{
    command: "npm run start -- --hostname 127.0.0.1 --port 3210",
    url: "http://127.0.0.1:3210",
    env: { FLASK_URL: flask ? "http://127.0.0.1:5210" : "" },
  }, ...(flask ? [{
    command: "cd ../Chess-AI && python -m flask --app main run --host 127.0.0.1 --port 5210",
    port: 5210,
  }] : [])],
})
